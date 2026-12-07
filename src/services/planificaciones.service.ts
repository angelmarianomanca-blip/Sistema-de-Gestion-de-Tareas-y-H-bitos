import { and, asc, desc, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/db';
import {
  bloquesLaborales,
  planificacionesSemanales,
  registrosAnimo,
  tareas,
} from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import {
  addDaysIso,
  formatDayLabelAR,
  formatMonthYearAR,
  getMondayOfWeek,
  timeToMinutes,
} from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import {
  bloqueLaboralInputSchema,
  createPlanificacionSchema,
  updateBloqueLaboralSchema,
  updatePlanificacionSchema,
} from '@/schemas/dominios.schema';
import { detectarSolapamientosRango, listarTareas } from './tareas.service';

function calcularHorasBloques(
  bloques: { horaInicio: string; horaFin: string }[]
): number {
  let mins = 0;
  for (const b of bloques) {
    const diff = timeToMinutes(b.horaFin) - timeToMinutes(b.horaInicio);
    if (diff > 0) mins += diff;
  }
  return Math.round((mins / 60) * 10) / 10;
}

function animoPredominanteDeLista(animos: string[]): string {
  if (animos.length === 0) return 'neutral';
  const freq = new Map<string, number>();
  for (const a of animos) freq.set(a, (freq.get(a) ?? 0) + 1);
  let best = 'neutral';
  let bestCount = 0;
  for (const [k, v] of freq.entries()) {
    if (v > bestCount) {
      best = k;
      bestCount = v;
    }
  }
  return best;
}

/**
 * Implementa RF-PL5: Historial mensual de planificaciones semanales con métricas de cumplimiento, horas y ánimo.
 */
export async function listarPlanificaciones(
  usuarioActual: SessionUser,
  filters?: { anio?: number; mes?: number; estado?: 'borrador' | 'aceptada' }
) {
  const conds = [eq(planificacionesSemanales.usuarioId, usuarioActual.id)];
  if (filters?.anio) conds.push(eq(planificacionesSemanales.anio, filters.anio));
  if (filters?.mes) conds.push(eq(planificacionesSemanales.mes, filters.mes));
  if (filters?.estado) conds.push(eq(planificacionesSemanales.estado, filters.estado));

  const rows = await db
    .select()
    .from(planificacionesSemanales)
    .where(and(...conds))
    .orderBy(desc(planificacionesSemanales.semanaInicio));

  if (rows.length === 0) {
    return { planificaciones: [], agrupadoPorMes: [] };
  }

  const minInicio = rows.reduce((min, r) => (r.semanaInicio < min ? r.semanaInicio : min), rows[0].semanaInicio);
  const maxFin = rows.reduce((max, r) => (r.semanaFin > max ? r.semanaFin : max), rows[0].semanaFin);

  const [allBloques, allTareas, allAnimos] = await Promise.all([
    db
      .select()
      .from(bloquesLaborales)
      .where(
        and(
          eq(bloquesLaborales.usuarioId, usuarioActual.id),
          gte(bloquesLaborales.fecha, minInicio),
          lte(bloquesLaborales.fecha, maxFin)
        )
      ),
    db
      .select()
      .from(tareas)
      .where(
        and(
          eq(tareas.usuarioId, usuarioActual.id),
          eq(tareas.activo, true),
          gte(tareas.fecha, minInicio),
          lte(tareas.fecha, maxFin)
        )
      ),
    db
      .select()
      .from(registrosAnimo)
      .where(
        and(
          eq(registrosAnimo.usuarioId, usuarioActual.id),
          gte(registrosAnimo.fecha, minInicio),
          lte(registrosAnimo.fecha, maxFin)
        )
      ),
  ]);

  const enriched = rows.map((p) => {
    const bloquesSem = allBloques.filter((b) => b.planificacionId === p.id);
    const tareasSem = allTareas.filter(
      (t) => t.fecha >= p.semanaInicio && t.fecha <= p.semanaFin
    );
    const animosSem = allAnimos
      .filter((a) => a.fecha >= p.semanaInicio && a.fecha <= p.semanaFin)
      .map((a) => a.animo);

    let score = 0;
    for (const t of tareasSem) {
      if (t.estado === 'completada') score += 1;
      else if (t.estado === 'a_medias') score += 0.5;
    }
    const cumplimientoPct =
      tareasSem.length > 0 ? Math.round((score / tareasSem.length) * 100) : 0;

    return {
      ...p,
      mesNombre: formatMonthYearAR(p.anio, p.mes),
      horasLaborales: calcularHorasBloques(bloquesSem),
      bloquesCount: bloquesSem.length,
      tareasCount: tareasSem.length,
      cumplimientoPct,
      animoPredominante: animoPredominanteDeLista(animosSem),
    };
  });

  // Agrupación mensual para el historial (RF-PL5)
  const gruposMap = new Map<string, { anio: number; mes: number; mesNombre: string; semanas: typeof enriched }>();
  for (const item of enriched) {
    const key = `${item.anio}-${String(item.mes).padStart(2, '0')}`;
    const existing = gruposMap.get(key);
    if (existing) existing.semanas.push(item);
    else {
      gruposMap.set(key, {
        anio: item.anio,
        mes: item.mes,
        mesNombre: item.mesNombre,
        semanas: [item],
      });
    }
  }

  return {
    planificaciones: enriched,
    agrupadoPorMes: Array.from(gruposMap.values()),
  };
}

/**
 * Implementa RF-PL2 y RF-PL3: Crea una planificación semanal (borrador o manual) con sus bloques laborales.
 */
export async function crearPlanificacion(
  usuarioActual: SessionUser,
  input: unknown
) {
  const data = parseOrThrow(createPlanificacionSchema, input);
  const semanaInicio = getMondayOfWeek(data.semanaInicio);
  const semanaFin = data.semanaFin ?? addDaysIso(semanaInicio, 6);
  const [anio, mes] = semanaInicio.split('-').map(Number);

  const [dup] = await db
    .select({ id: planificacionesSemanales.id })
    .from(planificacionesSemanales)
    .where(
      and(
        eq(planificacionesSemanales.usuarioId, usuarioActual.id),
        eq(planificacionesSemanales.semanaInicio, semanaInicio)
      )
    )
    .limit(1);

  if (dup) {
    throw new ApiError(
      409,
      'SEMANA_DUPLICADA',
      'Ya existe una planificación registrada para esa semana.'
    );
  }

  const created = await db.transaction(async (tx) => {
    const [plan] = await tx
      .insert(planificacionesSemanales)
      .values({
        usuarioId: usuarioActual.id,
        anio,
        mes,
        semanaInicio,
        semanaFin,
        estado: data.estado,
        origenPdfNombre: data.origenPdfNombre ?? null,
        observaciones: data.observaciones ?? '',
      })
      .returning();

    if (data.bloques && data.bloques.length > 0) {
      for (const b of data.bloques) {
        await tx.insert(bloquesLaborales).values({
          planificacionId: plan.id,
          usuarioId: usuarioActual.id,
          fecha: b.fecha,
          horaInicio: b.horaInicio,
          horaFin: b.horaFin,
          descripcion: b.descripcion,
          origenIa: b.origenIa ?? false,
          confianzaIa: b.confianzaIa ?? null,
        });
      }
    }

    return plan;
  });

  return obtenerPlanificacionPorId(usuarioActual, created.id);
}

/**
 * Implementa RF-PL3, RF-PL5, RF-PL6 y RF-TA7: Detalle completo de los 7 días de la semana.
 */
export async function obtenerPlanificacionPorId(
  usuarioActual: SessionUser,
  planificacionId: number
) {
  const [plan] = await db
    .select()
    .from(planificacionesSemanales)
    .where(
      and(
        eq(planificacionesSemanales.id, planificacionId),
        eq(planificacionesSemanales.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!plan) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Planificación semanal no encontrada.');
  }

  const [bloques, tareasRes, animos, solapamientos] = await Promise.all([
    db
      .select()
      .from(bloquesLaborales)
      .where(
        and(
          eq(bloquesLaborales.planificacionId, plan.id),
          eq(bloquesLaborales.usuarioId, usuarioActual.id)
        )
      )
      .orderBy(asc(bloquesLaborales.fecha), asc(bloquesLaborales.horaInicio)),
    listarTareas(usuarioActual, {
      desde: plan.semanaInicio,
      hasta: plan.semanaFin,
      page: 1,
      pageSize: 100,
    }),
    db
      .select()
      .from(registrosAnimo)
      .where(
        and(
          eq(registrosAnimo.usuarioId, usuarioActual.id),
          gte(registrosAnimo.fecha, plan.semanaInicio),
          lte(registrosAnimo.fecha, plan.semanaFin)
        )
      ),
    detectarSolapamientosRango(usuarioActual.id, plan.semanaInicio, plan.semanaFin),
  ]);

  const animoByFecha = new Map(animos.map((a) => [a.fecha, a]));

  const dias = Array.from({ length: 7 }, (_, idx) => {
    const fecha = addDaysIso(plan.semanaInicio, idx);
    const bloquesDia = bloques.filter((b) => b.fecha === fecha);
    const tareasDia = tareasRes.data.filter((t) => t.fecha === fecha);
    const animoDia = animoByFecha.get(fecha) ?? null;
    return {
      fecha,
      label: formatDayLabelAR(fecha),
      bloquesLaborales: bloquesDia,
      tareas: tareasDia,
      animo: animoDia,
    };
  });

  let score = 0;
  for (const t of tareasRes.data) {
    if (t.estado === 'completada') score += 1;
    else if (t.estado === 'a_medias') score += 0.5;
  }
  const cumplimientoPct =
    tareasRes.data.length > 0 ? Math.round((score / tareasRes.data.length) * 100) : 0;

  return {
    ...plan,
    mesNombre: formatMonthYearAR(plan.anio, plan.mes),
    horasLaborales: calcularHorasBloques(bloques),
    cumplimientoPct,
    bloquesLaborales: bloques,
    tareas: tareasRes.data,
    animos,
    solapamientos,
    dias,
  };
}

/**
 * Implementa RF-PL3: Actualización de observaciones, estado y/o bloques laborales de una planificación.
 */
export async function actualizarPlanificacion(
  usuarioActual: SessionUser,
  planificacionId: number,
  input: unknown
) {
  const data = parseOrThrow(updatePlanificacionSchema, input);

  const [existing] = await db
    .select()
    .from(planificacionesSemanales)
    .where(
      and(
        eq(planificacionesSemanales.id, planificacionId),
        eq(planificacionesSemanales.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Planificación no encontrada.');
  }

  await db.transaction(async (tx) => {
    const updates: Partial<typeof planificacionesSemanales.$inferInsert> = {
      updatedAt: new Date().toISOString(),
    };
    if (data.observaciones !== undefined) updates.observaciones = data.observaciones;
    if (data.estado !== undefined) updates.estado = data.estado;

    await tx
      .update(planificacionesSemanales)
      .set(updates)
      .where(eq(planificacionesSemanales.id, planificacionId));

    if (data.bloques !== undefined) {
      await tx
        .delete(bloquesLaborales)
        .where(eq(bloquesLaborales.planificacionId, planificacionId));
      for (const b of data.bloques) {
        await tx.insert(bloquesLaborales).values({
          planificacionId,
          usuarioId: usuarioActual.id,
          fecha: b.fecha,
          horaInicio: b.horaInicio,
          horaFin: b.horaFin,
          descripcion: b.descripcion,
          origenIa: b.origenIa ?? false,
          confianzaIa: b.confianzaIa ?? null,
        });
      }
    }
  });

  return obtenerPlanificacionPorId(usuarioActual, planificacionId);
}

/**
 * Implementa RF-PL4 y Regla 3: Aceptación y consolidación transaccional de la planificación semanal.
 */
export async function aceptarPlanificacion(
  usuarioActual: SessionUser,
  planificacionId: number
) {
  const [existing] = await db
    .select()
    .from(planificacionesSemanales)
    .where(
      and(
        eq(planificacionesSemanales.id, planificacionId),
        eq(planificacionesSemanales.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Planificación no encontrada.');
  }

  await db.transaction(async (tx) => {
    await tx
      .update(planificacionesSemanales)
      .set({
        estado: 'aceptada',
        updatedAt: new Date().toISOString(),
      })
      .where(eq(planificacionesSemanales.id, planificacionId));
  });

  return obtenerPlanificacionPorId(usuarioActual, planificacionId);
}

/**
 * CRUD completo: Eliminación segura de planificación semanal (desvincula tareas/ánimo y borra bloques asociados).
 */
export async function eliminarPlanificacion(
  usuarioActual: SessionUser,
  planificacionId: number
): Promise<{ eliminada: boolean; id: number }> {
  const [existing] = await db
    .select({ id: planificacionesSemanales.id })
    .from(planificacionesSemanales)
    .where(
      and(
        eq(planificacionesSemanales.id, planificacionId),
        eq(planificacionesSemanales.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Planificación no encontrada.');
  }

  await db.transaction(async (tx) => {
    await tx
      .update(tareas)
      .set({ planificacionId: null })
      .where(eq(tareas.planificacionId, planificacionId));
    await tx
      .update(registrosAnimo)
      .set({ planificacionId: null })
      .where(eq(registrosAnimo.planificacionId, planificacionId));
    await tx
      .delete(bloquesLaborales)
      .where(eq(bloquesLaborales.planificacionId, planificacionId));
    await tx
      .delete(planificacionesSemanales)
      .where(eq(planificacionesSemanales.id, planificacionId));
  });

  return { eliminada: true, id: planificacionId };
}

/**
 * CRUD de Bloques Laborales individuales dentro de una planificación semanal.
 */
export async function crearBloqueLaboral(
  usuarioActual: SessionUser,
  planificacionId: number,
  input: unknown
) {
  const data = parseOrThrow(bloqueLaboralInputSchema, input);
  const [plan] = await db
    .select({ id: planificacionesSemanales.id })
    .from(planificacionesSemanales)
    .where(
      and(
        eq(planificacionesSemanales.id, planificacionId),
        eq(planificacionesSemanales.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!plan) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Planificación no encontrada.');
  }

  const [created] = await db
    .insert(bloquesLaborales)
    .values({
      planificacionId,
      usuarioId: usuarioActual.id,
      fecha: data.fecha,
      horaInicio: data.horaInicio,
      horaFin: data.horaFin,
      descripcion: data.descripcion,
      origenIa: data.origenIa ?? false,
      confianzaIa: data.confianzaIa ?? null,
    })
    .returning();

  return created;
}

export async function actualizarBloqueLaboral(
  usuarioActual: SessionUser,
  bloqueId: number,
  input: unknown
) {
  const data = parseOrThrow(updateBloqueLaboralSchema, input);
  const [existing] = await db
    .select()
    .from(bloquesLaborales)
    .where(
      and(
        eq(bloquesLaborales.id, bloqueId),
        eq(bloquesLaborales.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Bloque laboral no encontrado.');
  }

  const [updated] = await db
    .update(bloquesLaborales)
    .set({
      fecha: data.fecha ?? existing.fecha,
      horaInicio: data.horaInicio ?? existing.horaInicio,
      horaFin: data.horaFin ?? existing.horaFin,
      descripcion: data.descripcion ?? existing.descripcion,
    })
    .where(eq(bloquesLaborales.id, bloqueId))
    .returning();

  return updated;
}

export async function eliminarBloqueLaboral(
  usuarioActual: SessionUser,
  bloqueId: number
) {
  const [existing] = await db
    .select({ id: bloquesLaborales.id })
    .from(bloquesLaborales)
    .where(
      and(
        eq(bloquesLaborales.id, bloqueId),
        eq(bloquesLaborales.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Bloque laboral no encontrado.');
  }

  await db.delete(bloquesLaborales).where(eq(bloquesLaborales.id, bloqueId));
  return { eliminado: true, id: bloqueId };
}
