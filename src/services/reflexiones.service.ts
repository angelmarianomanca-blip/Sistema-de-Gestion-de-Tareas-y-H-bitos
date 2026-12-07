import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { reflexiones } from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import { getNowTimeArgentina } from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import {
  createReflexionSchema,
  updateReflexionSchema,
} from '@/schemas/dominios.schema';

export interface ReflexionDTO {
  id: number;
  usuarioId: number;
  fecha: string;
  hora: string;
  titulo: string;
  contenido: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Lista las reflexiones activas del usuario ordenadas por fecha (más reciente primero)
 * y dentro de cada día por hora ascendente / orden de carga.
 */
export async function listarReflexiones(
  usuarioActual: SessionUser,
  filters?: { fecha?: string }
): Promise<ReflexionDTO[]> {
  const conds = [
    eq(reflexiones.usuarioId, usuarioActual.id),
    eq(reflexiones.activo, true),
  ];
  if (filters?.fecha) {
    conds.push(eq(reflexiones.fecha, filters.fecha));
  }

  const rows = await db
    .select()
    .from(reflexiones)
    .where(and(...conds))
    .orderBy(desc(reflexiones.fecha), asc(reflexiones.hora), asc(reflexiones.id));

  return rows.map((r) => ({
    id: r.id,
    usuarioId: r.usuarioId,
    fecha: r.fecha,
    hora: r.hora,
    titulo: r.titulo,
    contenido: r.contenido,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));
}

/**
 * Crea una nueva reflexión independiente para una fecha dada (una fecha puede tener múltiples).
 */
export async function crearReflexion(
  usuarioActual: SessionUser,
  input: unknown
): Promise<ReflexionDTO> {
  const data = parseOrThrow(createReflexionSchema, input);
  const horaFinal = data.hora && data.hora.trim() ? data.hora.trim() : getNowTimeArgentina();

  const [created] = await db
    .insert(reflexiones)
    .values({
      usuarioId: usuarioActual.id,
      fecha: data.fecha,
      hora: horaFinal,
      titulo: data.titulo,
      contenido: data.contenido,
      activo: true,
    })
    .returning();

  return {
    id: created.id,
    usuarioId: created.usuarioId,
    fecha: created.fecha,
    hora: created.hora,
    titulo: created.titulo,
    contenido: created.contenido,
    createdAt: created.createdAt,
    updatedAt: created.updatedAt,
  };
}

/**
 * Actualiza título, contenido, fecha u hora de una reflexión propia.
 */
export async function actualizarReflexion(
  usuarioActual: SessionUser,
  id: number,
  input: unknown
): Promise<ReflexionDTO> {
  const data = parseOrThrow(updateReflexionSchema, input);

  const [existing] = await db
    .select()
    .from(reflexiones)
    .where(and(eq(reflexiones.id, id), eq(reflexiones.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Reflexión no encontrada.');
  }

  const updates: Partial<typeof reflexiones.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (data.fecha !== undefined) updates.fecha = data.fecha;
  if (data.hora !== undefined) updates.hora = data.hora;
  if (data.titulo !== undefined) updates.titulo = data.titulo;
  if (data.contenido !== undefined) updates.contenido = data.contenido;
  if (data.activo !== undefined) updates.activo = data.activo;

  const [updated] = await db
    .update(reflexiones)
    .set(updates)
    .where(eq(reflexiones.id, id))
    .returning();

  return {
    id: updated.id,
    usuarioId: updated.usuarioId,
    fecha: updated.fecha,
    hora: updated.hora,
    titulo: updated.titulo,
    contenido: updated.contenido,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
  };
}

/**
 * Baja lógica de una reflexión.
 */
export async function eliminarReflexion(usuarioActual: SessionUser, id: number) {
  const [existing] = await db
    .select({ id: reflexiones.id })
    .from(reflexiones)
    .where(and(eq(reflexiones.id, id), eq(reflexiones.usuarioId, usuarioActual.id)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Reflexión no encontrada.');
  }

  await db
    .update(reflexiones)
    .set({ activo: false, updatedAt: new Date().toISOString() })
    .where(eq(reflexiones.id, id));

  return { eliminada: true, id };
}
