import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { citasBiblicas, citasFavoritas } from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import { diffDaysIso, getTodayArgentina } from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import { createCitaSchema, updateCitaSchema } from '@/schemas/dominios.schema';

const EPOCH_ISO = '2026-01-01';

/**
 * Implementa RF-IN1 y Regla 7: Selección diaria determinista sin repetición inmediata
 * recorriendo todo el catálogo ordenado (≥ 60 citas).
 */
export async function obtenerCitaDelDia(
  usuarioActual: SessionUser,
  fechaIso?: string
) {
  const fecha = fechaIso ?? getTodayArgentina();

  const catalogo = await db
    .select()
    .from(citasBiblicas)
    .orderBy(asc(citasBiblicas.ordenRotacion));

  if (catalogo.length === 0) {
    return {
      citaDelDia: null,
      esFavorita: false,
      favoritasCount: 0,
      favoritas: [],
    };
  }

  const dayNumber = Math.abs(diffDaysIso(EPOCH_ISO, fecha));
  const offsetUsuario = (usuarioActual.id * 7) % catalogo.length;
  const idx = (dayNumber + offsetUsuario) % catalogo.length;
  const citaDelDia = catalogo[idx];

  const favRows = await db
    .select({
      citaId: citasFavoritas.citaId,
      texto: citasBiblicas.texto,
      referencia: citasBiblicas.referencia,
      tematica: citasBiblicas.tematica,
      ordenRotacion: citasBiblicas.ordenRotacion,
    })
    .from(citasFavoritas)
    .innerJoin(citasBiblicas, eq(citasFavoritas.citaId, citasBiblicas.id))
    .where(eq(citasFavoritas.usuarioId, usuarioActual.id));

  const esFavorita = favRows.some((f) => f.citaId === citaDelDia.id);

  return {
    citaDelDia,
    esFavorita,
    favoritasCount: favRows.length,
    favoritas: favRows,
  };
}

/**
 * Implementa RF-IN1: Alterna el estado de favorita de una cita bíblica para el usuario.
 */
export async function toggleCitaFavorita(
  usuarioActual: SessionUser,
  citaId: number
) {
  const [cita] = await db
    .select({ id: citasBiblicas.id })
    .from(citasBiblicas)
    .where(eq(citasBiblicas.id, citaId))
    .limit(1);

  if (!cita) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Cita bíblica no encontrada.');
  }

  const [existing] = await db
    .select()
    .from(citasFavoritas)
    .where(
      and(
        eq(citasFavoritas.usuarioId, usuarioActual.id),
        eq(citasFavoritas.citaId, citaId)
      )
    )
    .limit(1);

  if (existing) {
    await db.delete(citasFavoritas).where(eq(citasFavoritas.id, existing.id));
    return { citaId, esFavorita: false };
  }

  await db.insert(citasFavoritas).values({
    usuarioId: usuarioActual.id,
    citaId,
  });

  return { citaId, esFavorita: true };
}

/**
 * CRUD completo de Citas Bíblicas (listar, crear, editar, eliminar).
 */
export async function listarTodasLasCitas(usuarioActual: SessionUser) {
  const [all, favs] = await Promise.all([
    db.select().from(citasBiblicas).orderBy(asc(citasBiblicas.ordenRotacion)),
    db
      .select({ citaId: citasFavoritas.citaId })
      .from(citasFavoritas)
      .where(eq(citasFavoritas.usuarioId, usuarioActual.id)),
  ]);
  const favSet = new Set(favs.map((f) => f.citaId));
  return all.map((c) => ({ ...c, esFavorita: favSet.has(c.id) }));
}

export async function crearCitaBiblica(
  _usuarioActual: SessionUser,
  input: unknown
) {
  const data = parseOrThrow(createCitaSchema, input);
  const [{ maxOrden }] = await db
    .select({ maxOrden: sql<number>`coalesce(max(${citasBiblicas.ordenRotacion}), 0)` })
    .from(citasBiblicas);

  const [created] = await db
    .insert(citasBiblicas)
    .values({
      referencia: data.referencia,
      texto: data.texto,
      tematica: data.tematica,
      ordenRotacion: Number(maxOrden) + 1,
    })
    .returning();

  return created;
}

export async function actualizarCitaBiblica(
  _usuarioActual: SessionUser,
  citaId: number,
  input: unknown
) {
  const data = parseOrThrow(updateCitaSchema, input);
  const [existing] = await db
    .select()
    .from(citasBiblicas)
    .where(eq(citasBiblicas.id, citaId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Cita bíblica no encontrada.');
  }

  const [updated] = await db
    .update(citasBiblicas)
    .set({
      referencia: data.referencia ?? existing.referencia,
      texto: data.texto ?? existing.texto,
      tematica: data.tematica ?? existing.tematica,
    })
    .where(eq(citasBiblicas.id, citaId))
    .returning();

  return updated;
}

export async function eliminarCitaBiblica(
  _usuarioActual: SessionUser,
  citaId: number
) {
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(citasBiblicas);
  if (Number(total) <= 1) {
    throw new ApiError(422, 'VALIDACION', 'Debe conservarse al menos una cita bíblica en el catálogo.');
  }

  const [existing] = await db
    .select({ id: citasBiblicas.id })
    .from(citasBiblicas)
    .where(eq(citasBiblicas.id, citaId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Cita bíblica no encontrada.');
  }

  await db.delete(citasBiblicas).where(eq(citasBiblicas.id, citaId));
  return { eliminada: true, id: citaId };
}
