import crypto from 'node:crypto';
import { and, asc, desc, eq, gte, inArray, like, lte, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bloquesLaborales, tareas } from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import { addDaysIso, getDayOfWeekIso, timeToMinutes } from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import {
  createTareaSchema,
  tareasQuerySchema,
  updateEstadoTareaSchema,
  updateTareaSchema,
} from '@/schemas/tareas.schema';
import { sincronizarEstadoTareaHabito } from './sincronizacion.service';

export type TipoEsfuerzo = 'fisico' | 'mental' | 'ligero' | 'mixto';
export type Intensidad = 'baja' | 'media' | 'alta';

export interface DescansoCalculado {
  descansoRecomendadoMin: number;
  sugerenciaDescanso: string;
}

/**
 * Implementa RF-TA3 y Regla 4: Cálculo determinista de descansos recomendados.
 */
export function calcularDescansoRecomendado(
  tipoEsfuerzo: TipoEsfuerzo,
  intensidad: Intensidad,
  duracionMinutos: number
): DescansoCalculado {
  if (intensidad === 'alta' || duracionMinutos >= 90) {
    const mins = duracionMinutos >= 120 ? 30 : 25;
    if (tipoEsfuerzo === 'mental') {
      return {
        descansoRecomendadoMin: mins,
        sugerenciaDescanso: `Tras carga mental alta, realizar una pausa física o caminata breve de ${mins} min.`,
      };
    }
    if (tipoEsfuerzo === 'fisico') {
      return {
        descansoRecomendadoMin: mins,
        sugerenciaDescanso: `Tras esfuerzo físico intenso, reposar e hidratarse durante ${mins} min.`,
      };
    }
    return {
      descansoRecomendadoMin: mins,
      sugerenciaDescanso: `Pausa larga de recuperación de ${mins} min alternando tipo de actividad.`,
    };
  }

  if (intensidad === 'media' || (duracionMinutos >= 45 && duracionMinutos <= 89)) {
    return {
      descansoRecomendadoMin: 15,
      sugerenciaDescanso: 'Desconexión corta de 15 min antes de iniciar la próxima tarea.',
    };
  }

  return {
    descansoRecomendadoMin: 10,
    sugerenciaDescanso: 'Pausa breve de 10 min de hidratación y estiramiento.',
  };
}

/**
 * Implementa RF-TA4 y Regla 2: Validación anti-ciclos y propiedad en cadena de dependencias.
 */
export async function validarDependenciaSinCiclos(
  usuarioId: number,
  tareaId: number | null,
  tareaPadreId: number | null
): Promise<void> {
  if (tareaPadreId === null) return;

  if (tareaId !== null && tareaId === tareaPadreId) {
    throw new ApiError(
      422,
      'DEPENDENCIA_CIRCULAR',
      'Una tarea no puede depender de sí misma.'
    );
  }

  const visited = new Set<number>();
  if (tareaId !== null) visited.add(tareaId);

  let currentId: number | null = tareaPadreId;
  while (currentId !== null) {
    if (visited.has(currentId)) {
      throw new ApiError(
        422,
        'DEPENDENCIA_CIRCULAR',
        'La relación genera un ciclo de dependencias entre tareas.'
      );
    }
    visited.add(currentId);

    const [row] = await db
      .select({
        id: tareas.id,
        usuarioId: tareas.usuarioId,
        tareaPadreId: tareas.tareaPadreId,
      })
      .from(tareas)
      .where(eq(tareas.id, currentId))
      .limit(1);

    if (!row) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'La tarea padre indicada no existe.');
    }
    if (row.usuarioId !== usuarioId) {
      throw new ApiError(403, 'SIN_PERMISO', 'No tenés permiso sobre la tarea padre indicada.');
    }

    currentId = row.tareaPadreId;
  }
}

export interface TareaDependenciaResumen {
  id: number;
  titulo: string;
  fecha: string;
  horaInicio: string | null;
  estado: 'pendiente' | 'completada' | 'a_medias' | 'incompleta';
}

export interface TareaDTO extends Omit<typeof tareas.$inferSelect, 'reglaRecurrencia'> {
  reglaRecurrencia: Record<string, unknown> | null;
  dependenciasCount: number;
  dependencias: TareaDependenciaResumen[];
  tareaPadre: TareaDependenciaResumen | null;
  alertaDesfaseDependencia: string | null;
}

function buildRecurrenceDates(
  startIso: string,
  regla: {
    tipo: 'ninguna' | 'diaria' | 'semanal' | 'dias_semana' | 'mensual';
    diasSemana?: number[];
    hastaFecha?: string;
    ocurrencias?: number;
  }
): string[] {
  if (regla.tipo === 'ninguna') return [startIso];

  const maxOcc = Math.min(regla.ocurrencias ?? 10, 30);
  const endDate = regla.hastaFecha ?? addDaysIso(startIso, 60);
  const dates: string[] = [startIso];

  let cursor = startIso;
  let guard = 0;
  while (dates.length < maxOcc && guard < 180) {
    guard++;
    if (regla.tipo === 'diaria') {
      cursor = addDaysIso(cursor, 1);
      if (cursor > endDate) break;
      dates.push(cursor);
    } else if (regla.tipo === 'semanal') {
      cursor = addDaysIso(cursor, 7);
      if (cursor > endDate) break;
      dates.push(cursor);
    } else if (regla.tipo === 'dias_semana') {
      cursor = addDaysIso(cursor, 1);
      if (cursor > endDate) break;
      const allowed = regla.diasSemana && regla.diasSemana.length > 0 ? regla.diasSemana : [1, 3, 5];
      if (allowed.includes(getDayOfWeekIso(cursor))) {
        dates.push(cursor);
      }
    } else if (regla.tipo === 'mensual') {
      const [y, m, d] = cursor.split('-').map(Number);
      const nextDate = new Date(Date.UTC(y, m, Math.min(d, 28)));
      cursor = nextDate.toISOString().slice(0, 10);
      if (cursor > endDate) break;
      dates.push(cursor);
    }
  }

  return Array.from(new Set(dates));
}

async function enrichTareas(usuarioId: number, rows: (typeof tareas.$inferSelect)[]): Promise<TareaDTO[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const padreIds = Array.from(
    new Set(rows.map((r) => r.tareaPadreId).filter((v): v is number => v !== null))
  );

  const hijasRows = await db
    .select({
      id: tareas.id,
      tareaPadreId: tareas.tareaPadreId,
      titulo: tareas.titulo,
      fecha: tareas.fecha,
      horaInicio: tareas.horaInicio,
      estado: tareas.estado,
    })
    .from(tareas)
    .where(
      and(
        eq(tareas.usuarioId, usuarioId),
        eq(tareas.activo, true),
        inArray(tareas.tareaPadreId, ids)
      )
    )
    .orderBy(asc(tareas.fecha), asc(tareas.horaInicio));

  const hijasByPadre = new Map<number, TareaDependenciaResumen[]>();
  for (const h of hijasRows) {
    if (h.tareaPadreId === null) continue;
    const list = hijasByPadre.get(h.tareaPadreId) ?? [];
    list.push({
      id: h.id,
      titulo: h.titulo,
      fecha: h.fecha,
      horaInicio: h.horaInicio,
      estado: h.estado,
    });
    hijasByPadre.set(h.tareaPadreId, list);
  }

  const padresMap = new Map<number, TareaDependenciaResumen>();
  if (padreIds.length > 0) {
    const pRows = await db
      .select({
        id: tareas.id,
        titulo: tareas.titulo,
        fecha: tareas.fecha,
        horaInicio: tareas.horaInicio,
        estado: tareas.estado,
      })
      .from(tareas)
      .where(and(eq(tareas.usuarioId, usuarioId), inArray(tareas.id, padreIds)));
    for (const p of pRows) padresMap.set(p.id, p);
  }

  return rows.map((row) => {
    const dependencias = hijasByPadre.get(row.id) ?? [];
    const tareaPadre = row.tareaPadreId ? (padresMap.get(row.tareaPadreId) ?? null) : null;
    let alertaDesfaseDependencia: string | null = null;

    // Implementa RF-TA5: alerta si la padre está incompleta o su fecha superó a la hija
    if (tareaPadre && tareaPadre.estado === 'incompleta') {
      alertaDesfaseDependencia = `La tarea padre «${tareaPadre.titulo}» figura Incompleta. Revisá si conviene reprogramar esta fecha.`;
    } else if (tareaPadre && tareaPadre.fecha > row.fecha) {
      alertaDesfaseDependencia = `La tarea padre «${tareaPadre.titulo}» cambió a ${tareaPadre.fecha}, posterior a esta tarea dependiente.`;
    } else if (row.estado === 'incompleta' && dependencias.length > 0) {
      alertaDesfaseDependencia = `Esta tarea tiene ${dependencias.length} tarea(s) dependiente(s) que podrían requerir reprogramación.`;
    }

    let parsedRegla: Record<string, unknown> | null = null;
    if (row.reglaRecurrencia) {
      try {
        parsedRegla = JSON.parse(row.reglaRecurrencia) as Record<string, unknown>;
      } catch {
        parsedRegla = null;
      }
    }

    return {
      ...row,
      reglaRecurrencia: parsedRegla,
      dependenciasCount: dependencias.length,
      dependencias,
      tareaPadre,
      alertaDesfaseDependencia,
    };
  });
}

/**
 * Implementa RF-TA1, RF-TA4, RF-TA5, RF-TA6: Listado paginado y filtrable con dependencias desplegables.
 */
export async function listarTareas(usuarioActual: SessionUser, rawQuery: unknown) {
  const q = parseOrThrow(tareasQuerySchema, rawQuery);
  const conditions = [eq(tareas.usuarioId, usuarioActual.id)];

  if (!q.incluirInactivas) conditions.push(eq(tareas.activo, true));
  if (q.q) conditions.push(like(tareas.titulo, `%${q.q}%`));
  if (q.desde) conditions.push(gte(tareas.fecha, q.desde));
  if (q.hasta) conditions.push(lte(tareas.fecha, q.hasta));
  if (q.estado) conditions.push(eq(tareas.estado, q.estado));
  if (q.tipoEsfuerzo) conditions.push(eq(tareas.tipoEsfuerzo, q.tipoEsfuerzo));
  if (q.soloHabitos) conditions.push(sql`${tareas.habitoId} IS NOT NULL`);
  if (q.soloIndependientes) conditions.push(sql`${tareas.habitoId} IS NULL`);

  const whereClause = and(...conditions);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(tareas)
    .where(whereClause);

  const rows = await db
    .select()
    .from(tareas)
    .where(whereClause)
    .orderBy(desc(tareas.fecha), asc(tareas.horaInicio), desc(tareas.id))
    .limit(q.pageSize)
    .offset((q.page - 1) * q.pageSize);

  const enriched = await enrichTareas(usuarioActual.id, rows);

  return {
    data: enriched,
    page: q.page,
    pageSize: q.pageSize,
    total: Number(total ?? 0),
  };
}

/**
 * Implementa RF-TA4 y RF-TA5: Detalle completo de una tarea con su cadena padre/hijas.
 */
export async function obtenerTareaPorId(
  usuarioActual: SessionUser,
  tareaId: number
): Promise<TareaDTO> {
  const [row] = await db
    .select()
    .from(tareas)
    .where(and(eq(tareas.id, tareaId), eq(tareas.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!row) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Tarea no encontrada.');
  }

  const [enriched] = await enrichTareas(usuarioActual.id, [row]);
  return enriched;
}

/**
 * Implementa RF-TA1 a RF-TA4, Regla 2 y Regla 4: Alta de tarea con descansos automáticos, dependencias y recurrencia.
 */
export async function crearTarea(
  usuarioActual: SessionUser,
  input: unknown
): Promise<{ tarea: TareaDTO; ocurrenciasCreadas: number }> {
  const data = parseOrThrow(createTareaSchema, input);

  await validarDependenciaSinCiclos(
    usuarioActual.id,
    null,
    data.tareaPadreId ?? null
  );

  const { descansoRecomendadoMin, sugerenciaDescanso } = calcularDescansoRecomendado(
    data.tipoEsfuerzo,
    data.intensidad,
    data.duracionMinutos
  );

  const duracionDias = data.duracionDias ?? 1;
  const fechas =
    duracionDias > 1
      ? Array.from({ length: duracionDias }, (_, idx) => addDaysIso(data.fecha, idx))
      : data.reglaRecurrencia
        ? buildRecurrenceDates(data.fecha, data.reglaRecurrencia)
        : [data.fecha];

  const serieId = fechas.length > 1 ? crypto.randomUUID() : null;
  const esRecurrente = false;

  const createdRows = await db.transaction(async (tx) => {
    const inserted: (typeof tareas.$inferSelect)[] = [];
    for (let i = 0; i < fechas.length; i++) {
      const [row] = await tx
        .insert(tareas)
        .values({
          usuarioId: usuarioActual.id,
          planificacionId: data.planificacionId ?? null,
          tareaPadreId: i === 0 ? (data.tareaPadreId ?? null) : null,
          habitoId: data.habitoId ?? null,
          titulo: data.titulo,
          descripcion: data.descripcion ?? '',
          fecha: fechas[i],
          horaInicio: data.horaInicio ?? null,
          duracionMinutos: data.duracionMinutos,
          tipoEsfuerzo: data.tipoEsfuerzo,
          intensidad: data.intensidad,
          descansoRecomendadoMin,
          sugerenciaDescanso,
          esRecurrente,
          reglaRecurrencia: data.reglaRecurrencia
            ? JSON.stringify(data.reglaRecurrencia)
            : null,
          serieRecurrenciaId: serieId,
          estado: 'pendiente',
          activo: true,
        })
        .returning();
      inserted.push(row);
    }
    return inserted;
  });

  const [primary] = await enrichTareas(usuarioActual.id, [createdRows[0]]);
  return { tarea: primary, ocurrenciasCreadas: createdRows.length };
}

/**
 * Implementa RF-TA1 a RF-TA5, Regla 2, Regla 4 y Regla 10: Edición y baja lógica de tarea.
 */
export async function actualizarTarea(
  usuarioActual: SessionUser,
  tareaId: number,
  input: unknown
): Promise<TareaDTO> {
  const data = parseOrThrow(updateTareaSchema, input);

  const [existing] = await db
    .select()
    .from(tareas)
    .where(and(eq(tareas.id, tareaId), eq(tareas.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Tarea no encontrada.');
  }

  if (data.tareaPadreId !== undefined) {
    await validarDependenciaSinCiclos(
      usuarioActual.id,
      tareaId,
      data.tareaPadreId
    );
  }

  const nextEsfuerzo = data.tipoEsfuerzo ?? existing.tipoEsfuerzo;
  const nextIntensidad = data.intensidad ?? existing.intensidad;
  const nextDuracion = data.duracionMinutos ?? existing.duracionMinutos;
  const { descansoRecomendadoMin, sugerenciaDescanso } = calcularDescansoRecomendado(
    nextEsfuerzo,
    nextIntensidad,
    nextDuracion
  );

  const updates: Partial<typeof tareas.$inferInsert> = {
    descansoRecomendadoMin,
    sugerenciaDescanso,
    updatedAt: new Date().toISOString(),
  };

  if (data.titulo !== undefined) updates.titulo = data.titulo;
  if (data.descripcion !== undefined) updates.descripcion = data.descripcion;
  if (data.fecha !== undefined) updates.fecha = data.fecha;
  if (data.horaInicio !== undefined) updates.horaInicio = data.horaInicio;
  if (data.duracionMinutos !== undefined) updates.duracionMinutos = data.duracionMinutos;
  if (data.tipoEsfuerzo !== undefined) updates.tipoEsfuerzo = data.tipoEsfuerzo;
  if (data.intensidad !== undefined) updates.intensidad = data.intensidad;
  if (data.planificacionId !== undefined) updates.planificacionId = data.planificacionId;
  if (data.tareaPadreId !== undefined) updates.tareaPadreId = data.tareaPadreId;
  if (data.activo !== undefined) updates.activo = data.activo;

  await db.update(tareas).set(updates).where(eq(tareas.id, tareaId));

  if (data.estado !== undefined && data.estado !== existing.estado) {
    await sincronizarEstadoTareaHabito(usuarioActual, {
      tareaId,
      estado: data.estado,
    });
  }

  return obtenerTareaPorId(usuarioActual, tareaId);
}

/**
 * Implementa RF-PL6, RF-HA4 y Regla 1: Cambio rápido de estado sincronizado con Hábitos.
 */
export async function cambiarEstadoTarea(
  usuarioActual: SessionUser,
  tareaId: number,
  input: unknown
) {
  const data = parseOrThrow(updateEstadoTareaSchema, input);
  const result = await sincronizarEstadoTareaHabito(usuarioActual, {
    tareaId,
    estado: data.estado,
    nota: data.nota,
  });
  const tareaDetallada = await obtenerTareaPorId(usuarioActual, tareaId);
  return {
    tarea: tareaDetallada,
    registroHabito: result.registroHabito,
  };
}

/**
 * Implementa Regla 10: Baja lógica de tarea preservando historial y dependencias.
 */
export async function eliminarTareaLogica(
  usuarioActual: SessionUser,
  tareaId: number
): Promise<{ eliminada: boolean; id: number }> {
  const [existing] = await db
    .select({ id: tareas.id })
    .from(tareas)
    .where(and(eq(tareas.id, tareaId), eq(tareas.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Tarea no encontrada.');
  }

  await db
    .update(tareas)
    .set({ activo: false, updatedAt: new Date().toISOString() })
    .where(eq(tareas.id, tareaId));

  return { eliminada: true, id: tareaId };
}

export interface SolapamientoDTO {
  id: string;
  fecha: string;
  tipo: 'laboral' | 'descanso';
  mensaje: string;
  tareaId: number;
}

/**
 * Implementa RF-TA7: Detección de solapamientos horarios con bloques laborales y descansos recomendados.
 */
export async function detectarSolapamientosRango(
  usuarioId: number,
  desde: string,
  hasta: string
): Promise<SolapamientoDTO[]> {
  const [bloques, tareasDia] = await Promise.all([
    db
      .select()
      .from(bloquesLaborales)
      .where(
        and(
          eq(bloquesLaborales.usuarioId, usuarioId),
          gte(bloquesLaborales.fecha, desde),
          lte(bloquesLaborales.fecha, hasta)
        )
      ),
    db
      .select()
      .from(tareas)
      .where(
        and(
          eq(tareas.usuarioId, usuarioId),
          eq(tareas.activo, true),
          gte(tareas.fecha, desde),
          lte(tareas.fecha, hasta)
        )
      )
      .orderBy(asc(tareas.fecha), asc(tareas.horaInicio)),
  ]);

  const alertas: SolapamientoDTO[] = [];

  for (const t of tareasDia) {
    if (!t.horaInicio) continue;
    const tIni = timeToMinutes(t.horaInicio);
    const tFin = tIni + t.duracionMinutos;

    for (const b of bloques) {
      if (b.fecha !== t.fecha) continue;
      const bIni = timeToMinutes(b.horaInicio);
      const bFin = timeToMinutes(b.horaFin);
      if (tIni < bFin && tFin > bIni) {
        alertas.push({
          id: `${t.fecha}:laboral:${t.id}:${b.id}`,
          fecha: t.fecha,
          tipo: 'laboral',
          tareaId: t.id,
          mensaje: `«${t.titulo}» (${t.horaInicio}) se superpone con «${b.descripcion}» (${b.horaInicio}–${b.horaFin}).`,
        });
      }
    }
  }

  // Verificar respeto de descanso recomendado entre tareas consecutivas del mismo día
  const byDate = new Map<string, (typeof tareas.$inferSelect)[]>();
  for (const t of tareasDia) {
    if (!t.horaInicio) continue;
    const arr = byDate.get(t.fecha) ?? [];
    arr.push(t);
    byDate.set(t.fecha, arr);
  }

  for (const [fecha, list] of byDate.entries()) {
    list.sort((a, b) => timeToMinutes(a.horaInicio!) - timeToMinutes(b.horaInicio!));
    for (let i = 0; i < list.length - 1; i++) {
      const prev = list[i];
      const next = list[i + 1];
      const prevEndWithRest =
        timeToMinutes(prev.horaInicio!) + prev.duracionMinutos + prev.descansoRecomendadoMin;
      const nextStart = timeToMinutes(next.horaInicio!);
      if (nextStart < prevEndWithRest) {
        alertas.push({
          id: `${fecha}:descanso:${next.id}:${prev.id}`,
          fecha,
          tipo: 'descanso',
          tareaId: next.id,
          mensaje: `«${next.titulo}» (${next.horaInicio}) no respeta el descanso recomendado de ${prev.descansoRecomendadoMin} min tras «${prev.titulo}».`,
        });
      }
    }
  }

  return alertas;
}
