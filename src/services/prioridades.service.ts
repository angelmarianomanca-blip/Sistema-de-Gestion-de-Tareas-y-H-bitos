import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { prioridades } from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import type { SessionUser } from '@/lib/session';
import {
  createPrioridadSchema,
  updatePrioridadSchema,
} from '@/schemas/dominios.schema';

const NIVEL_PESO: Record<'alta' | 'media' | 'baja', number> = {
  alta: 0,
  media: 1,
  baja: 2,
};

/**
 * Listado de prioridades activas del usuario, ordenadas por estado pendiente primero, nivel (alta->baja) y orden manual.
 */
export async function listarPrioridades(
  usuarioActual: SessionUser,
  filters?: { nivel?: 'alta' | 'media' | 'baja'; estado?: 'pendiente' | 'en_progreso' | 'completada' }
) {
  const conds = [
    eq(prioridades.usuarioId, usuarioActual.id),
    eq(prioridades.activo, true),
  ];
  if (filters?.nivel) conds.push(eq(prioridades.nivel, filters.nivel));
  if (filters?.estado) conds.push(eq(prioridades.estado, filters.estado));

  const rows = await db
    .select()
    .from(prioridades)
    .where(and(...conds))
    .orderBy(asc(prioridades.orden), asc(prioridades.id));

  return rows.sort((a, b) => {
    const aDone = a.estado === 'completada' ? 1 : 0;
    const bDone = b.estado === 'completada' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    if (NIVEL_PESO[a.nivel] !== NIVEL_PESO[b.nivel]) {
      return NIVEL_PESO[a.nivel] - NIVEL_PESO[b.nivel];
    }
    return a.orden - b.orden || a.id - b.id;
  });
}

/**
 * Crea una nueva prioridad en la lista personal del usuario.
 */
export async function crearPrioridad(usuarioActual: SessionUser, input: unknown) {
  const data = parseOrThrow(createPrioridadSchema, input);

  const [{ maxOrden }] = await db
    .select({ maxOrden: sql<number>`coalesce(max(${prioridades.orden}), 0)` })
    .from(prioridades)
    .where(eq(prioridades.usuarioId, usuarioActual.id));

  const [created] = await db
    .insert(prioridades)
    .values({
      usuarioId: usuarioActual.id,
      titulo: data.titulo,
      descripcion: data.descripcion ?? '',
      nivel: data.nivel,
      orden: data.orden ?? Number(maxOrden) + 1,
      fechaObjetivo: data.fechaObjetivo ?? null,
      estado: 'pendiente',
      activo: true,
    })
    .returning();

  return created;
}

/**
 * Actualiza título, descripción, nivel, orden, fecha objetivo o estado de una prioridad.
 */
export async function actualizarPrioridad(
  usuarioActual: SessionUser,
  id: number,
  input: unknown
) {
  const data = parseOrThrow(updatePrioridadSchema, input);

  const [existing] = await db
    .select()
    .from(prioridades)
    .where(and(eq(prioridades.id, id), eq(prioridades.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Prioridad no encontrada.');
  }

  const updates: Partial<typeof prioridades.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (data.titulo !== undefined) updates.titulo = data.titulo;
  if (data.descripcion !== undefined) updates.descripcion = data.descripcion;
  if (data.nivel !== undefined) updates.nivel = data.nivel;
  if (data.orden !== undefined) updates.orden = data.orden;
  if (data.fechaObjetivo !== undefined) updates.fechaObjetivo = data.fechaObjetivo;
  if (data.estado !== undefined) updates.estado = data.estado;
  if (data.activo !== undefined) updates.activo = data.activo;

  const [updated] = await db
    .update(prioridades)
    .set(updates)
    .where(eq(prioridades.id, id))
    .returning();

  return updated;
}

/**
 * Baja lógica de una prioridad.
 */
export async function eliminarPrioridad(usuarioActual: SessionUser, id: number) {
  const [existing] = await db
    .select({ id: prioridades.id })
    .from(prioridades)
    .where(and(eq(prioridades.id, id), eq(prioridades.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Prioridad no encontrada.');
  }

  await db
    .update(prioridades)
    .set({ activo: false, updatedAt: new Date().toISOString() })
    .where(eq(prioridades.id, id));

  return { eliminada: true, id };
}
