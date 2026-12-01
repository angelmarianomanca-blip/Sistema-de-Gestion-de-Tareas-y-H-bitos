import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/db';
import {
  bloquesLaborales,
  fechasImportantes,
  habitos,
  registrosHabitos,
  tareas,
} from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import { diffDaysIso, getDaysInMonth, getTodayArgentina } from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import {
  createFechaImportanteSchema,
  updateFechaImportanteSchema,
} from '@/schemas/dominios.schema';
import { generarNotificacionesAnticipadas } from './notificaciones.service';

/**
 * Implementa RF-CA1: Calendario mensual unificado (Fechas importantes, bloques PDF, tareas y hábitos).
 */
export async function obtenerCalendarioMensual(
  usuarioActual: SessionUser,
  anio?: number,
  mes?: number
) {
  const hoy = getTodayArgentina();
  const [hoyY, hoyM] = hoy.split('-').map(Number);
  const targetYear = anio && anio >= 2020 && anio <= 2100 ? anio : hoyY;
  const targetMonth = mes && mes >= 1 && mes <= 12 ? mes : hoyM;
  const diasEnMes = getDaysInMonth(targetYear, targetMonth);

  const monthStr = String(targetMonth).padStart(2, '0');
  const desde = `${targetYear}-${monthStr}-01`;
  const hasta = `${targetYear}-${monthStr}-${String(diasEnMes).padStart(2, '0')}`;

  await generarNotificacionesAnticipadas(usuarioActual.id);

  const [todasFechas, bloques, tareasMes, habitosActivos, regsMes] = await Promise.all([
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
    db
      .select()
      .from(bloquesLaborales)
      .where(
        and(
          eq(bloquesLaborales.usuarioId, usuarioActual.id),
          gte(bloquesLaborales.fecha, desde),
          lte(bloquesLaborales.fecha, hasta)
        )
      )
      .orderBy(asc(bloquesLaborales.fecha), asc(bloquesLaborales.horaInicio)),
    db
      .select()
      .from(tareas)
      .where(
        and(
          eq(tareas.usuarioId, usuarioActual.id),
          eq(tareas.activo, true),
          gte(tareas.fecha, desde),
          lte(tareas.fecha, hasta)
        )
      )
      .orderBy(asc(tareas.fecha), asc(tareas.horaInicio)),
    db
      .select()
      .from(habitos)
      .where(
        and(
          eq(habitos.usuarioId, usuarioActual.id),
          eq(habitos.activo, true),
          eq(habitos.estado, 'activo')
        )
      ),
    db
      .select()
      .from(registrosHabitos)
      .where(
        and(
          eq(registrosHabitos.usuarioId, usuarioActual.id),
          gte(registrosHabitos.fecha, desde),
          lte(registrosHabitos.fecha, hasta)
        )
      ),
  ]);

  const fechasConDias = todasFechas.map((f) => {
    let fechaRef = f.fecha;
    if (f.recurrenteAnual) {
      const cand = `${hoyY}-${f.fecha.slice(5, 10)}`;
      fechaRef = cand >= hoy ? cand : `${hoyY + 1}-${f.fecha.slice(5, 10)}`;
    }
    const diasRestantes = diffDaysIso(hoy, fechaRef);
    return {
      ...f,
      fechaProxima: fechaRef,
      diasRestantes,
      enVentanaAlerta: diasRestantes >= 0 && diasRestantes <= (f.diasAnticipacion || 30),
    };
  });

  const habitosResumenPorDia: Record<string, { totalActivos: number; completados: number; aMedias: number; incompletos: number }> = {};
  for (let d = 1; d <= diasEnMes; d++) {
    const iso = `${targetYear}-${monthStr}-${String(d).padStart(2, '0')}`;
    const regsDia = regsMes.filter((r) => r.fecha === iso);
    habitosResumenPorDia[iso] = {
      totalActivos: habitosActivos.length,
      completados: regsDia.filter((r) => r.estado === 'completada').length,
      aMedias: regsDia.filter((r) => r.estado === 'a_medias').length,
      incompletos: regsDia.filter((r) => r.estado === 'incompleta').length,
    };
  }

  return {
    anio: targetYear,
    mes: targetMonth,
    diasEnMes,
    hoy,
    fechasImportantes: fechasConDias,
    bloquesLaborales: bloques,
    tareas: tareasMes,
    habitosResumen: habitosResumenPorDia,
  };
}

/**
 * Implementa RF-CA2: Alta de fecha importante con generación inmediata de alerta si cae en ventana de 30 días.
 */
export async function crearFechaImportante(
  usuarioActual: SessionUser,
  input: unknown
) {
  const data = parseOrThrow(createFechaImportanteSchema, input);

  const [created] = await db
    .insert(fechasImportantes)
    .values({
      usuarioId: usuarioActual.id,
      titulo: data.titulo,
      descripcion: data.descripcion ?? '',
      fecha: data.fecha,
      categoria: data.categoria,
      recurrenteAnual: data.recurrenteAnual,
      diasAnticipacion: data.diasAnticipacion,
      activo: true,
    })
    .returning();

  await generarNotificacionesAnticipadas(usuarioActual.id);
  return created;
}

/**
 * Implementa RF-CA2 y Regla 10: Edición o baja lógica de fecha importante.
 */
export async function actualizarFechaImportante(
  usuarioActual: SessionUser,
  id: number,
  input: unknown
) {
  const data = parseOrThrow(updateFechaImportanteSchema, input);

  const [existing] = await db
    .select()
    .from(fechasImportantes)
    .where(
      and(
        eq(fechasImportantes.id, id),
        eq(fechasImportantes.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Fecha importante no encontrada.');
  }

  const updates: Partial<typeof fechasImportantes.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (data.titulo !== undefined) updates.titulo = data.titulo;
  if (data.descripcion !== undefined) updates.descripcion = data.descripcion;
  if (data.fecha !== undefined) updates.fecha = data.fecha;
  if (data.categoria !== undefined) updates.categoria = data.categoria;
  if (data.recurrenteAnual !== undefined) updates.recurrenteAnual = data.recurrenteAnual;
  if (data.diasAnticipacion !== undefined) updates.diasAnticipacion = data.diasAnticipacion;
  if (data.activo !== undefined) updates.activo = data.activo;

  const [updated] = await db
    .update(fechasImportantes)
    .set(updates)
    .where(eq(fechasImportantes.id, id))
    .returning();

  await generarNotificacionesAnticipadas(usuarioActual.id);
  return updated;
}

/**
 * Implementa Regla 10: Baja lógica de fecha importante.
 */
export async function eliminarFechaImportante(
  usuarioActual: SessionUser,
  id: number
) {
  const [existing] = await db
    .select({ id: fechasImportantes.id })
    .from(fechasImportantes)
    .where(
      and(
        eq(fechasImportantes.id, id),
        eq(fechasImportantes.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Fecha importante no encontrada.');
  }

  await db
    .update(fechasImportantes)
    .set({ activo: false, updatedAt: new Date().toISOString() })
    .where(eq(fechasImportantes.id, id));

  return { eliminada: true, id };
}
