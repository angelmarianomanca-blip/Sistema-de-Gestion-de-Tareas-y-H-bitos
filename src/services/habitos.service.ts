import { and, asc, desc, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/db';
import { habitos, registrosHabitos, tareas } from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import {
  addDaysIso,
  diffDaysIso,
  getDayOfWeekIso,
  getDaysInMonth,
  getTodayArgentina,
} from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import { safeJsonParse } from '@/lib/utils';
import {
  createHabitoSchema,
  lograrHabitoSchema,
  updateHabitoSchema,
  upsertRegistroHabitoSchema,
} from '@/schemas/dominios.schema';
import { sincronizarEstadoTareaHabito } from './sincronizacion.service';
import { calcularDescansoRecomendado } from './tareas.service';

export interface HabitoProgresoDTO {
  diasCumplidos: number;
  diasCompletos: number;
  diasAMedias: number;
  diasIncompletos: number;
  duracionObjetivoDias: number;
  porcentaje: number;
  puedeGraduar: boolean;
  puedeForzarGraduacion: boolean;
}

export interface HabitoConMesDTO extends Omit<typeof habitos.$inferSelect, 'diasSemana'> {
  diasSemana: number[];
  progreso: HabitoProgresoDTO;
  registrosMes: Record<string, 'completada' | 'a_medias' | 'incompleta'>;
}

function aplicaHabitoEnFecha(
  habito: { frecuenciaTipo: string; diasSemana: number[]; fechaInicio: string },
  fechaIso: string
): boolean {
  if (fechaIso < habito.fechaInicio) return false;
  if (habito.frecuenciaTipo === 'diaria') return true;
  const dow = getDayOfWeekIso(fechaIso);
  if (habito.frecuenciaTipo === 'dias_semana') {
    return habito.diasSemana.includes(dow);
  }
  if (habito.frecuenciaTipo === 'semanal') {
    const targetDow = habito.diasSemana[0] ?? getDayOfWeekIso(habito.fechaInicio);
    return dow === targetDow;
  }
  return true;
}

/**
 * Implementa RF-HA3: Proyecta tareas de un hábito activo en el rango [desde, hasta] sin duplicados.
 */
export async function proyectarHabitoEnRango(
  usuarioId: number,
  habito: typeof habitos.$inferSelect,
  desdeIso: string,
  hastaIso: string
): Promise<number> {
  if (!habito.activo) return 0;
  if (habito.estado === 'pausado') return 0;
  if (habito.estado === 'logrado' && !habito.mantenerEnTareas) return 0;

  const diasSemana = safeJsonParse<number[]>(habito.diasSemana, [0, 1, 2, 3, 4, 5, 6]);
  const existingTasks = await db
    .select({ fecha: tareas.fecha })
    .from(tareas)
    .where(
      and(
        eq(tareas.usuarioId, usuarioId),
        eq(tareas.habitoId, habito.id),
        eq(tareas.activo, true),
        gte(tareas.fecha, desdeIso),
        lte(tareas.fecha, hastaIso)
      )
    );
  const existingDates = new Set(existingTasks.map((t) => t.fecha));

  const existingRegs = await db
    .select({ fecha: registrosHabitos.fecha, estado: registrosHabitos.estado })
    .from(registrosHabitos)
    .where(
      and(
        eq(registrosHabitos.usuarioId, usuarioId),
        eq(registrosHabitos.habitoId, habito.id),
        gte(registrosHabitos.fecha, desdeIso),
        lte(registrosHabitos.fecha, hastaIso)
      )
    );
  const regMap = new Map(existingRegs.map((r) => [r.fecha, r.estado]));

  const { descansoRecomendadoMin, sugerenciaDescanso } = calcularDescansoRecomendado(
    habito.tipoEsfuerzo,
    habito.intensidad,
    habito.duracionMinutos
  );

  const totalDays = Math.min(diffDaysIso(desdeIso, hastaIso) + 1, 45);
  let created = 0;

  for (let i = 0; i < totalDays; i++) {
    const fecha = addDaysIso(desdeIso, i);
    if (existingDates.has(fecha)) continue;
    if (!aplicaHabitoEnFecha({ frecuenciaTipo: habito.frecuenciaTipo, diasSemana, fechaInicio: habito.fechaInicio }, fecha)) {
      continue;
    }

    await db.insert(tareas).values({
      usuarioId,
      habitoId: habito.id,
      titulo: habito.nombre,
      descripcion: habito.descripcion || 'Proyectado automáticamente desde hábito activo.',
      fecha,
      horaInicio: habito.horaSugerida,
      duracionMinutos: habito.duracionMinutos,
      tipoEsfuerzo: habito.tipoEsfuerzo,
      intensidad: habito.intensidad,
      descansoRecomendadoMin,
      sugerenciaDescanso,
      esRecurrente: true,
      estado: regMap.get(fecha) ?? 'pendiente',
      activo: true,
    });
    created++;
  }

  return created;
}

/**
 * Proyecta todos los hábitos activos del usuario en un rango dado (usado al aceptar planificación).
 */
export async function proyectarHabitosActivosEnRango(
  usuarioId: number,
  desdeIso: string,
  hastaIso: string
): Promise<number> {
  const rows = await db
    .select()
    .from(habitos)
    .where(and(eq(habitos.usuarioId, usuarioId), eq(habitos.activo, true)));

  let total = 0;
  for (const h of rows) {
    if (h.estado === 'activo' || (h.estado === 'logrado' && h.mantenerEnTareas)) {
      total += await proyectarHabitoEnRango(usuarioId, h, desdeIso, hastaIso);
    }
  }
  return total;
}

/**
 * Implementa RF-HA1 y RF-HA2: Listado de hábitos activos/pausados con mapa mensual completo (1..31).
 */
export async function listarHabitosConMes(
  usuarioActual: SessionUser,
  anio?: number,
  mes?: number
): Promise<{ anio: number; mes: number; diasEnMes: number; habitos: HabitoConMesDTO[] }> {
  const hoy = getTodayArgentina();
  const [hoyY, hoyM] = hoy.split('-').map(Number);
  const targetYear = anio && anio >= 2020 && anio <= 2100 ? anio : hoyY;
  const targetMonth = mes && mes >= 1 && mes <= 12 ? mes : hoyM;
  const diasEnMes = getDaysInMonth(targetYear, targetMonth);

  const monthStr = String(targetMonth).padStart(2, '0');
  const desde = `${targetYear}-${monthStr}-01`;
  const hasta = `${targetYear}-${monthStr}-${String(diasEnMes).padStart(2, '0')}`;

  const rows = await db
    .select()
    .from(habitos)
    .where(and(eq(habitos.usuarioId, usuarioActual.id), eq(habitos.activo, true)))
    .orderBy(asc(habitos.id));

  const activosOPausados = rows.filter((h) => h.estado !== 'logrado');

  const allRegs = await db
    .select()
    .from(registrosHabitos)
    .where(eq(registrosHabitos.usuarioId, usuarioActual.id));

  const regsByHabito = new Map<number, (typeof registrosHabitos.$inferSelect)[]>();
  for (const r of allRegs) {
    const arr = regsByHabito.get(r.habitoId) ?? [];
    arr.push(r);
    regsByHabito.set(r.habitoId, arr);
  }

  const result: HabitoConMesDTO[] = activosOPausados.map((h) => {
    const regs = regsByHabito.get(h.id) ?? [];
    const registrosMes: Record<string, 'completada' | 'a_medias' | 'incompleta'> = {};
    let diasCompletos = 0;
    let diasAMedias = 0;
    let diasIncompletos = 0;

    for (const r of regs) {
      if (r.fecha >= desde && r.fecha <= hasta) {
        registrosMes[r.fecha] = r.estado;
      }
      if (r.estado === 'completada') diasCompletos++;
      else if (r.estado === 'a_medias') diasAMedias++;
      else diasIncompletos++;
    }

    const diasCumplidos = diasCompletos + diasAMedias;
    const porcentaje = Math.min(
      100,
      Math.round((diasCumplidos / Math.max(1, h.duracionObjetivoDias)) * 100)
    );
    const diasTranscurridos = diffDaysIso(h.fechaInicio, hoy) + 1;
    const puedeGraduar =
      diasTranscurridos >= h.duracionObjetivoDias || porcentaje >= 80;
    const puedeForzarGraduacion = porcentaje >= 50;

    return {
      ...h,
      diasSemana: safeJsonParse<number[]>(h.diasSemana, [0, 1, 2, 3, 4, 5, 6]),
      progreso: {
        diasCumplidos,
        diasCompletos,
        diasAMedias,
        diasIncompletos,
        duracionObjetivoDias: h.duracionObjetivoDias,
        porcentaje,
        puedeGraduar,
        puedeForzarGraduacion,
      },
      registrosMes,
    };
  });

  return {
    anio: targetYear,
    mes: targetMonth,
    diasEnMes,
    habitos: result,
  };
}

/**
 * Implementa RF-HA1 y RF-HA3: Alta de hábito con proyección automática de los próximos 14 días en tareas.
 */
export async function crearHabito(usuarioActual: SessionUser, input: unknown) {
  const data = parseOrThrow(createHabitoSchema, input);

  const [created] = await db
    .insert(habitos)
    .values({
      usuarioId: usuarioActual.id,
      nombre: data.nombre,
      descripcion: data.descripcion ?? '',
      duracionObjetivoDias: data.duracionObjetivoDias,
      fechaInicio: data.fechaInicio,
      frecuenciaTipo: data.frecuenciaTipo,
      diasSemana: JSON.stringify(data.diasSemana),
      horaSugerida: data.horaSugerida ?? null,
      duracionMinutos: data.duracionMinutos,
      tipoEsfuerzo: data.tipoEsfuerzo,
      intensidad: data.intensidad,
      estado: 'activo',
      mantenerEnTareas: data.mantenerEnTareas,
      activo: true,
    })
    .returning();

  const hoy = getTodayArgentina();
  const desde = data.fechaInicio < hoy ? hoy : data.fechaInicio;
  const hasta = addDaysIso(desde, 14);
  const tareasProyectadas = await proyectarHabitoEnRango(
    usuarioActual.id,
    created,
    desde,
    hasta
  );

  return {
    ...created,
    diasSemana: data.diasSemana,
    tareasProyectadas,
  };
}

/**
 * Implementa RF-HA1 y Regla 10: Edición o baja lógica de hábito.
 */
export async function actualizarHabito(
  usuarioActual: SessionUser,
  habitoId: number,
  input: unknown
) {
  const data = parseOrThrow(updateHabitoSchema, input);

  const [existing] = await db
    .select()
    .from(habitos)
    .where(and(eq(habitos.id, habitoId), eq(habitos.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Hábito no encontrado.');
  }

  const updates: Partial<typeof habitos.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (data.nombre !== undefined) updates.nombre = data.nombre;
  if (data.descripcion !== undefined) updates.descripcion = data.descripcion;
  if (data.duracionObjetivoDias !== undefined) updates.duracionObjetivoDias = data.duracionObjetivoDias;
  if (data.frecuenciaTipo !== undefined) updates.frecuenciaTipo = data.frecuenciaTipo;
  if (data.diasSemana !== undefined) updates.diasSemana = JSON.stringify(data.diasSemana);
  if (data.horaSugerida !== undefined) updates.horaSugerida = data.horaSugerida;
  if (data.duracionMinutos !== undefined) updates.duracionMinutos = data.duracionMinutos;
  if (data.tipoEsfuerzo !== undefined) updates.tipoEsfuerzo = data.tipoEsfuerzo;
  if (data.intensidad !== undefined) updates.intensidad = data.intensidad;
  if (data.estado !== undefined) updates.estado = data.estado;
  if (data.mantenerEnTareas !== undefined) updates.mantenerEnTareas = data.mantenerEnTareas;
  if (data.activo !== undefined) updates.activo = data.activo;

  const [updated] = await db
    .update(habitos)
    .set(updates)
    .where(eq(habitos.id, habitoId))
    .returning();

  return {
    ...updated,
    diasSemana: safeJsonParse<number[]>(updated.diasSemana, [0, 1, 2, 3, 4, 5, 6]),
  };
}

/**
 * Implementa Regla 10: Baja lógica de hábito.
 */
export async function eliminarHabitoLogico(
  usuarioActual: SessionUser,
  habitoId: number
) {
  const [existing] = await db
    .select({ id: habitos.id })
    .from(habitos)
    .where(and(eq(habitos.id, habitoId), eq(habitos.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Hábito no encontrado.');
  }

  await db
    .update(habitos)
    .set({ activo: false, updatedAt: new Date().toISOString() })
    .where(eq(habitos.id, habitoId));

  return { eliminado: true, id: habitoId };
}

/**
 * Implementa RF-HA2, RF-HA4 y Regla 1: Registro diario en barra horizontal sincronizado con Tareas.
 */
export async function registrarDiaHabito(
  usuarioActual: SessionUser,
  habitoId: number,
  input: unknown
) {
  const data = parseOrThrow(upsertRegistroHabitoSchema, input);
  return sincronizarEstadoTareaHabito(usuarioActual, {
    habitoId,
    fecha: data.fecha,
    estado: data.estado,
    nota: data.nota,
  });
}

/**
 * Implementa RF-HA5 y Regla 5: Graduación de «Hábito Logrado» en transacción.
 */
export async function lograrHabito(
  usuarioActual: SessionUser,
  habitoId: number,
  input: unknown
) {
  const data = parseOrThrow(lograrHabitoSchema, input);

  return db.transaction(async (tx) => {
    const [h] = await tx
      .select()
      .from(habitos)
      .where(and(eq(habitos.id, habitoId), eq(habitos.usuarioId, usuarioActual.id)))
      .limit(1);

    if (!h || !h.activo) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'Hábito no encontrado.');
    }
    if (h.estado === 'logrado') {
      throw new ApiError(409, 'HABITO_YA_LOGRADO', 'Este hábito ya fue graduado previamente.');
    }

    const regs = await tx
      .select()
      .from(registrosHabitos)
      .where(and(eq(registrosHabitos.habitoId, h.id), eq(registrosHabitos.usuarioId, usuarioActual.id)));

    const diasCumplidos = regs.filter(
      (r) => r.estado === 'completada' || r.estado === 'a_medias'
    ).length;
    const porcentaje = Math.min(
      100,
      Math.round((diasCumplidos / Math.max(1, h.duracionObjetivoDias)) * 100)
    );
    const hoy = getTodayArgentina();
    const diasTranscurridos = diffDaysIso(h.fechaInicio, hoy) + 1;

    const cumpleNormal = diasTranscurridos >= h.duracionObjetivoDias || porcentaje >= 80;
    const cumpleForzado = data.forzar && porcentaje >= 50;

    if (!cumpleNormal && !cumpleForzado) {
      throw new ApiError(
        422,
        'DURACION_MINIMA_NO_CUMPLIDA',
        `Aún no cumple el criterio mínimo de graduación (${porcentaje}% alcanzado sobre ${h.duracionObjetivoDias} días objetivo).`
      );
    }

    const [updated] = await tx
      .update(habitos)
      .set({
        estado: 'logrado',
        fechaLogro: hoy,
        porcentajeLogro: porcentaje,
        mantenerEnTareas: data.mantenerEnTareas,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(habitos.id, h.id))
      .returning();

    return {
      ...updated,
      diasSemana: safeJsonParse<number[]>(updated.diasSemana, [0, 1, 2, 3, 4, 5, 6]),
      diasCumplidos,
    };
  });
}

/**
 * Implementa RF-HA6: Galería histórica de «Hábitos Logrados» con estadísticas globales.
 */
export async function listarHabitosLogrados(usuarioActual: SessionUser) {
  const rows = await db
    .select()
    .from(habitos)
    .where(
      and(
        eq(habitos.usuarioId, usuarioActual.id),
        eq(habitos.activo, true),
        eq(habitos.estado, 'logrado')
      )
    )
    .orderBy(desc(habitos.fechaLogro), desc(habitos.id));

  const regs = await db
    .select()
    .from(registrosHabitos)
    .where(eq(registrosHabitos.usuarioId, usuarioActual.id));

  const countByHabito = new Map<number, number>();
  for (const r of regs) {
    if (r.estado === 'completada' || r.estado === 'a_medias') {
      countByHabito.set(r.habitoId, (countByHabito.get(r.habitoId) ?? 0) + 1);
    }
  }

  const items = rows.map((h) => {
    const diasCumplidos =
      countByHabito.get(h.id) ||
      Math.round(((h.porcentajeLogro ?? 90) / 100) * h.duracionObjetivoDias);
    return {
      ...h,
      diasSemana: safeJsonParse<number[]>(h.diasSemana, [0, 1, 2, 3, 4, 5, 6]),
      diasCumplidos,
      porcentajeLogro: h.porcentajeLogro ?? 90,
    };
  });

  const totalLogrados = items.length;
  const totalDiasAcumulados = items.reduce((acc, i) => acc + i.diasCumplidos, 0);
  const promedioExito =
    totalLogrados > 0
      ? Math.round(
          items.reduce((acc, i) => acc + (i.porcentajeLogro ?? 0), 0) / totalLogrados
        )
      : 0;

  return {
    estadisticas: {
      totalLogrados,
      totalDiasAcumulados,
      promedioExito,
    },
    habitos: items,
  };
}
