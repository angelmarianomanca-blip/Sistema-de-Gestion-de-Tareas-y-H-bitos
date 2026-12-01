import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/db';
import { registrosAnimo } from '@/db/schema';
import { parseOrThrow } from '@/lib/errors';
import type { SessionUser } from '@/lib/session';
import { upsertAnimoSchema } from '@/schemas/dominios.schema';

export const ANIMO_SCORE: Record<string, number> = {
  excelente: 100,
  bien: 82,
  neutral: 65,
  cansado: 48,
  estresado: 35,
  bajo: 20,
};

/**
 * Implementa RF-PL6: Consulta de registros de estado de ánimo por rango de fechas.
 */
export async function listarAnimo(
  usuarioActual: SessionUser,
  desde?: string,
  hasta?: string
) {
  const conds = [eq(registrosAnimo.usuarioId, usuarioActual.id)];
  if (desde) conds.push(gte(registrosAnimo.fecha, desde));
  if (hasta) conds.push(lte(registrosAnimo.fecha, hasta));

  return db
    .select()
    .from(registrosAnimo)
    .where(and(...conds))
    .orderBy(asc(registrosAnimo.fecha));
}

/**
 * Implementa RF-PL6: Upsert diario de estado de ánimo con nota reflexiva opcional.
 */
export async function registrarAnimo(
  usuarioActual: SessionUser,
  input: unknown
) {
  const data = parseOrThrow(upsertAnimoSchema, input);

  const [existing] = await db
    .select()
    .from(registrosAnimo)
    .where(
      and(
        eq(registrosAnimo.usuarioId, usuarioActual.id),
        eq(registrosAnimo.fecha, data.fecha)
      )
    )
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(registrosAnimo)
      .set({
        animo: data.animo,
        nota: data.nota ?? existing.nota,
        planificacionId: data.planificacionId ?? existing.planificacionId,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(registrosAnimo.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(registrosAnimo)
    .values({
      usuarioId: usuarioActual.id,
      planificacionId: data.planificacionId ?? null,
      fecha: data.fecha,
      animo: data.animo,
      nota: data.nota ?? '',
    })
    .returning();

  return created;
}
