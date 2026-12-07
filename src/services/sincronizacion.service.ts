import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { habitos, registrosHabitos, tareas } from '@/db/schema';
import { ApiError } from '@/lib/errors';
import type { SessionUser } from '@/lib/session';

export type EstadoSincronizable = 'pendiente' | 'completada' | 'a_medias' | 'incompleta';

export interface SyncInput {
  tareaId?: number;
  habitoId?: number;
  fecha?: string;
  estado: EstadoSincronizable;
  nota?: string;
}

export interface SyncResult {
  tarea: typeof tareas.$inferSelect | null;
  registroHabito: typeof registrosHabitos.$inferSelect | null;
}

/**
 * Implementa RF-HA4 y Regla 1 (Fuente única de verdad Tareas <-> Hábitos).
 * Única puerta transaccional para cambiar estado entre `tareas` y `registros_habitos` sin duplicados.
 */
export async function sincronizarEstadoTareaHabito(
  usuarioActual: SessionUser,
  input: SyncInput
): Promise<SyncResult> {
  return db.transaction(async (tx) => {
    let tareaRow: typeof tareas.$inferSelect | null = null;
    let habitoId: number | null = input.habitoId ?? null;
    let fecha: string | null = input.fecha ?? null;

    if (input.tareaId !== undefined) {
      const [found] = await tx
        .select()
        .from(tareas)
        .where(and(eq(tareas.id, input.tareaId), eq(tareas.usuarioId, usuarioActual.id)))
        .limit(1);

      if (!found) {
        throw new ApiError(404, 'NO_ENCONTRADO', 'Tarea no encontrada.');
      }

      const [updatedTarea] = await tx
        .update(tareas)
        .set({
          estado: input.estado,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(tareas.id, found.id))
        .returning();

      tareaRow = updatedTarea;
      habitoId = found.habitoId ?? null;
      fecha = found.fecha;
    }

    let registroRow: typeof registrosHabitos.$inferSelect | null = null;

    if (habitoId !== null && fecha !== null) {
      const [habito] = await tx
        .select()
        .from(habitos)
        .where(and(eq(habitos.id, habitoId), eq(habitos.usuarioId, usuarioActual.id)))
        .limit(1);

      if (!habito) {
        throw new ApiError(404, 'NO_ENCONTRADO', 'Hábito no encontrado.');
      }

      if (input.estado === 'pendiente') {
        await tx
          .delete(registrosHabitos)
          .where(
            and(
              eq(registrosHabitos.habitoId, habitoId),
              eq(registrosHabitos.fecha, fecha),
              eq(registrosHabitos.usuarioId, usuarioActual.id)
            )
          );
        registroRow = null;
      } else {
        // Upsert atómico respetando índice único (habito_id, fecha)
        const [existingReg] = await tx
          .select()
          .from(registrosHabitos)
          .where(
            and(
              eq(registrosHabitos.habitoId, habitoId),
              eq(registrosHabitos.fecha, fecha)
            )
          )
          .limit(1);

        if (existingReg) {
          const [updated] = await tx
            .update(registrosHabitos)
            .set({
              estado: input.estado,
              nota: input.nota ?? existingReg.nota,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(registrosHabitos.id, existingReg.id))
            .returning();
          registroRow = updated;
        } else {
          const [inserted] = await tx
            .insert(registrosHabitos)
            .values({
              habitoId,
              usuarioId: usuarioActual.id,
              fecha,
              estado: input.estado,
              nota: input.nota ?? null,
              updatedAt: new Date().toISOString(),
            })
            .returning();
          registroRow = inserted;
        }
      }

      // Si el usuario colocó manualmente ese hábito en su planificación ese día, sincronizar su estado (sin crear tareas fantasma)
      if (input.tareaId === undefined) {
        const [existingTask] = await tx
          .select()
          .from(tareas)
          .where(
            and(
              eq(tareas.habitoId, habitoId),
              eq(tareas.fecha, fecha),
              eq(tareas.usuarioId, usuarioActual.id),
              eq(tareas.activo, true)
            )
          )
          .limit(1);

        if (existingTask) {
          const [updatedTask] = await tx
            .update(tareas)
            .set({
              estado: input.estado,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(tareas.id, existingTask.id))
            .returning();
          tareaRow = updatedTask;
        }
      }
    }

    return { tarea: tareaRow, registroHabito: registroRow };
  });
}
