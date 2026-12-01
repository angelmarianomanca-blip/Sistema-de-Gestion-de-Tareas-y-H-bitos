import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/db';
import {
  fechasImportantes,
  habitos,
  registrosAnimo,
  registrosHabitos,
  tareas,
} from '@/db/schema';
import {
  addDaysIso,
  diffDaysIso,
  getDaysInMonth,
  getMondayOfWeek,
  getTodayArgentina,
} from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import { ANIMO_SCORE } from './animo.service';
import { obtenerCitaDelDia } from './citas.service';
import { generarNotificacionesAnticipadas } from './notificaciones.service';

/**
 * Implementa RF-IN1 a RF-IN4: Devuelve todos los datos del Tablero en una sola llamada optimizada.
 */
export async function obtenerDatosTablero(usuarioActual: SessionUser) {
  const hoy = getTodayArgentina();
  const [anio, mes] = hoy.split('-').map(Number);
  const monthStr = String(mes).padStart(2, '0');
  const diasEnMes = getDaysInMonth(anio, mes);
  const inicioMes = `${anio}-${monthStr}-01`;
  const finMes = `${anio}-${monthStr}-${String(diasEnMes).padStart(2, '0')}`;
  const hace29Dias = addDaysIso(hoy, -29);
  const lunesSemana = getMondayOfWeek(hoy);
  const domingoSemana = addDaysIso(lunesSemana, 6);

  await generarNotificacionesAnticipadas(usuarioActual.id);

  const [
    citaInfo,
    tareasRecientes,
    habitosUsuario,
    registrosHabitos30,
    animosRecientes,
    fechasUsuario,
  ] = await Promise.all([
    obtenerCitaDelDia(usuarioActual, hoy),
    db
      .select()
      .from(tareas)
      .where(
        and(
          eq(tareas.usuarioId, usuarioActual.id),
          eq(tareas.activo, true),
          gte(tareas.fecha, hace29Dias),
          lte(tareas.fecha, addDaysIso(hoy, 7))
        )
      )
      .orderBy(asc(tareas.fecha), asc(tareas.horaInicio)),
    db
      .select()
      .from(habitos)
      .where(and(eq(habitos.usuarioId, usuarioActual.id), eq(habitos.activo, true))),
    db
      .select()
      .from(registrosHabitos)
      .where(
        and(
          eq(registrosHabitos.usuarioId, usuarioActual.id),
          gte(registrosHabitos.fecha, hace29Dias)
        )
      ),
    db
      .select()
      .from(registrosAnimo)
      .where(
        and(
          eq(registrosAnimo.usuarioId, usuarioActual.id),
          gte(registrosAnimo.fecha, hace29Dias)
        )
      )
      .orderBy(asc(registrosAnimo.fecha)),
    db
      .select()
      .from(fechasImportantes)
      .where(
        and(
          eq(fechasImportantes.usuarioId, usuarioActual.id),
          eq(fechasImportantes.activo, true)
        )
      )
      .orderBy(asc(fechasImportantes.fecha)),
  ]);

  // Agenda de hoy
  const tareasHoy = tareasRecientes.filter((t) => t.fecha === hoy);
  const completadasHoy = tareasHoy.filter((t) => t.estado === 'completada').length;
  const tareasSemana = tareasRecientes.filter(
    (t) => t.fecha >= lunesSemana && t.fecha <= domingoSemana
  );
  const scoreSemana = tareasSemana.reduce(
    (acc, t) => acc + (t.estado === 'completada' ? 1 : t.estado === 'a_medias' ? 0.5 : 0),
    0
  );
  const cumplimientoSemanaPct =
    tareasSemana.length > 0 ? Math.round((scoreSemana / tareasSemana.length) * 100) : 0;

  // Hábitos KPIs
  const habitosActivos = habitosUsuario.filter((h) => h.estado === 'activo');
  const habitosLogrados = habitosUsuario.filter((h) => h.estado === 'logrado');
  const regsMes = registrosHabitos30.filter(
    (r) => r.fecha >= inicioMes && r.fecha <= finMes
  );
  const scoreHabitosMes = regsMes.reduce(
    (acc, r) => acc + (r.estado === 'completada' ? 1 : r.estado === 'a_medias' ? 0.5 : 0),
    0
  );
  const cumplimientoHabitosMesPct =
    regsMes.length > 0 ? Math.round((scoreHabitosMes / regsMes.length) * 100) : 0;

  // Alertas próximas 30 días
  const alertasProximas30Dias = fechasUsuario
    .map((f) => {
      let fechaRef = f.fecha;
      if (f.recurrenteAnual) {
        const cand = `${anio}-${f.fecha.slice(5, 10)}`;
        fechaRef = cand >= hoy ? cand : `${anio + 1}-${f.fecha.slice(5, 10)}`;
      }
      const diasRestantes = diffDaysIso(hoy, fechaRef);
      return {
        id: f.id,
        titulo: f.titulo,
        descripcion: f.descripcion,
        fecha: fechaRef,
        categoria: f.categoria,
        diasRestantes,
      };
    })
    .filter((f) => f.diasRestantes >= 0 && f.diasRestantes <= 30)
    .sort((a, b) => a.diasRestantes - b.diasRestantes);

  // Ánimo de hoy
  const animoHoy = animosRecientes.find((a) => a.fecha === hoy) ?? null;

  // Gráfico 1: Cumplimiento diario últimos 30 días (30 puntos continuos, 0 si sin registros)
  const cumplimientoDiario30Dias = Array.from({ length: 30 }, (_, i) => {
    const fecha = addDaysIso(hace29Dias, i);
    const itemsDia = tareasRecientes.filter((t) => t.fecha === fecha);
    const regsDia = registrosHabitos30.filter((r) => r.fecha === fecha);
    // Combinar sin duplicar tareas que ya pertenecen a hábitos
    const noHabTareas = itemsDia.filter((t) => t.habitoId === null);
    const totalPuntos = noHabTareas.length + regsDia.length;
    if (totalPuntos === 0) {
      return { fecha, label: `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`, porcentaje: 0 };
    }
    let puntosOk = 0;
    for (const t of noHabTareas) {
      if (t.estado === 'completada') puntosOk += 1;
      else if (t.estado === 'a_medias') puntosOk += 0.5;
    }
    for (const r of regsDia) {
      if (r.estado === 'completada') puntosOk += 1;
      else if (r.estado === 'a_medias') puntosOk += 0.5;
    }
    return {
      fecha,
      label: `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`,
      porcentaje: Math.round((puntosOk / totalPuntos) * 100),
    };
  });

  // Gráfico 2: Distribución mensual de estados (Completada Verde / A medias Naranja / Incompleta Rojo)
  const tareasMes = tareasRecientes.filter(
    (t) => t.fecha >= inicioMes && t.fecha <= finMes && t.habitoId === null
  );
  let completada = 0;
  let aMedias = 0;
  let incompleta = 0;
  for (const t of tareasMes) {
    if (t.estado === 'completada') completada++;
    else if (t.estado === 'a_medias') aMedias++;
    else if (t.estado === 'incompleta') incompleta++;
  }
  for (const r of regsMes) {
    if (r.estado === 'completada') completada++;
    else if (r.estado === 'a_medias') aMedias++;
    else if (r.estado === 'incompleta') incompleta++;
  }

  // Gráfico 3: Ánimo vs Cumplimiento de las últimas 4 semanas
  const animoVsCumplimientoSemanal = Array.from({ length: 4 }, (_, idx) => {
    const start = addDaysIso(lunesSemana, (idx - 3) * 7);
    const end = addDaysIso(start, 6);
    const tSem = tareasRecientes.filter((t) => t.fecha >= start && t.fecha <= end);
    const aSem = animosRecientes.filter((a) => a.fecha >= start && a.fecha <= end);
    const sSem = tSem.reduce(
      (acc, t) => acc + (t.estado === 'completada' ? 1 : t.estado === 'a_medias' ? 0.5 : 0),
      0
    );
    const cumpl = tSem.length > 0 ? Math.round((sSem / tSem.length) * 100) : 0;
    const animoAvg =
      aSem.length > 0
        ? Math.round(
            aSem.reduce((acc, a) => acc + (ANIMO_SCORE[a.animo] ?? 65), 0) / aSem.length
          )
        : 0;
    return {
      label: `Sem ${start.slice(8, 10)}/${start.slice(5, 7)}`,
      cumplimiento: cumpl,
      animoScore: animoAvg,
    };
  });

  return {
    hoyFecha: hoy,
    citaDelDia: citaInfo.citaDelDia,
    esCitaFavorita: citaInfo.esFavorita,
    favoritasCount: citaInfo.favoritasCount,
    hoy: {
      tareas: tareasHoy,
      animo: animoHoy,
    },
    kpis: {
      completadasHoy,
      totalHoy: tareasHoy.length,
      porcentajeHoy: tareasHoy.length > 0 ? Math.round((completadasHoy / tareasHoy.length) * 100) : 0,
      cumplimientoSemanaPct,
      cumplimientoHabitosMesPct,
      habitosActivosCount: habitosActivos.length,
      habitosLogradosCount: habitosLogrados.length,
      alertas30DiasCount: alertasProximas30Dias.length,
    },
    alertasProximas30Dias,
    cumplimientoDiario30Dias,
    distribucionEstadosMes: { completada, aMedias, incompleta },
    animoVsCumplimientoSemanal,
  };
}
