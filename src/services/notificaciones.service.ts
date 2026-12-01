import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { fechasImportantes, notificaciones, usuarios } from '@/db/schema';
import { ApiError } from '@/lib/errors';
import { diffDaysIso, formatDateAR, getTodayArgentina } from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import { safeJsonParse } from '@/lib/utils';

function getNextOccurrenceDate(
  fechaOriginal: string,
  recurrenteAnual: boolean,
  hoyIso: string
): string {
  if (!recurrenteAnual) return fechaOriginal;
  const hoyYear = Number(hoyIso.slice(0, 4));
  const mmdd = fechaOriginal.slice(5, 10);
  const candidateThisYear = `${hoyYear}-${mmdd}`;
  if (candidateThisYear >= hoyIso) return candidateThisYear;
  return `${hoyYear + 1}-${mmdd}`;
}

/**
 * Implementa RF-CA3 y Regla 6: Genera notificaciones idempotentes con 30 días (1 mes) de anticipación
 * en hora de Argentina (America/Argentina/Buenos_Aires), más refuerzos opcionales configurados en perfil.
 */
export async function generarNotificacionesAnticipadas(
  usuarioId: number,
  fechaBaseIso?: string
): Promise<number> {
  const hoy = fechaBaseIso ?? getTodayArgentina();

  const [userRow] = await db
    .select({ preferenciasAlertas: usuarios.preferenciasAlertas })
    .from(usuarios)
    .where(eq(usuarios.id, usuarioId))
    .limit(1);

  const prefs = safeJsonParse<{ diasRefuerzo: number[]; pushHabilitado: boolean }>(
    userRow?.preferenciasAlertas,
    { diasRefuerzo: [7, 1], pushHabilitado: false }
  );

  const fechas = await db
    .select()
    .from(fechasImportantes)
    .where(
      and(
        eq(fechasImportantes.usuarioId, usuarioId),
        eq(fechasImportantes.activo, true)
      )
    );

  let createdCount = 0;

  for (const f of fechas) {
    const fechaEfectiva = getNextOccurrenceDate(f.fecha, f.recurrenteAnual, hoy);
    const anioEvento = fechaEfectiva.slice(0, 4);
    const diasRestantes = diffDaysIso(hoy, fechaEfectiva);
    const ventana = f.diasAnticipacion || 30;

    // Alerta principal a 30 días (o diasAnticipacion configurado)
    if (diasRestantes >= 0 && diasRestantes <= ventana) {
      const clave = `alerta:${f.id}:${anioEvento}:${ventana}`;
      const [exists] = await db
        .select({ id: notificaciones.id })
        .from(notificaciones)
        .where(eq(notificaciones.claveIdempotencia, clave))
        .limit(1);

      if (!exists) {
        await db.insert(notificaciones).values({
          usuarioId,
          fechaImportanteId: f.id,
          claveIdempotencia: clave,
          tipo: 'alerta_30_dias',
          titulo:
            diasRestantes === 0
              ? `Hoy: ${f.titulo}`
              : `Faltan ${diasRestantes} días: ${f.titulo}`,
          mensaje: `Fecha objetivo: ${formatDateAR(fechaEfectiva)}. ${f.descripcion || 'Alerta automática con anticipación de 1 mes.'}`,
          fechaEvento: fechaEfectiva,
          diasRestantes,
          leida: false,
        });
        createdCount++;
      } else {
        await db
          .update(notificaciones)
          .set({ diasRestantes })
          .where(eq(notificaciones.id, exists.id));
      }
    }

    // Refuerzos opcionales (ej. 7 días y 1 día antes)
    for (const diaRef of prefs.diasRefuerzo || []) {
      if (diasRestantes >= 0 && diasRestantes <= diaRef) {
        const claveRef = `refuerzo:${f.id}:${anioEvento}:${diaRef}`;
        const [existsRef] = await db
          .select({ id: notificaciones.id })
          .from(notificaciones)
          .where(eq(notificaciones.claveIdempotencia, claveRef))
          .limit(1);

        if (!existsRef) {
          await db.insert(notificaciones).values({
            usuarioId,
            fechaImportanteId: f.id,
            claveIdempotencia: claveRef,
            tipo: 'refuerzo',
            titulo: `Recordatorio (${diasRestantes} d): ${f.titulo}`,
            mensaje: `Faltan ${diasRestantes} día(s) para ${f.titulo} (${formatDateAR(fechaEfectiva)}).`,
            fechaEvento: fechaEfectiva,
            diasRestantes,
            leida: false,
          });
          createdCount++;
        }
      }
    }
  }

  return createdCount;
}

/**
 * Implementa RF-CA3 y RF-CA4: Dispara evaluación idempotente y devuelve las notificaciones del usuario.
 */
export async function listarNotificaciones(usuarioActual: SessionUser) {
  await generarNotificacionesAnticipadas(usuarioActual.id);

  const items = await db
    .select()
    .from(notificaciones)
    .where(eq(notificaciones.usuarioId, usuarioActual.id))
    .orderBy(eq(notificaciones.leida, true), desc(notificaciones.createdAt));

  const noLeidasCount = items.filter((n) => !n.leida).length;
  return {
    notificaciones: items,
    noLeidasCount,
  };
}

/**
 * Implementa RF-CA4: Marca una notificación como leída.
 */
export async function marcarNotificacionLeida(
  usuarioActual: SessionUser,
  notificacionId: number
) {
  const [existing] = await db
    .select()
    .from(notificaciones)
    .where(
      and(
        eq(notificaciones.id, notificacionId),
        eq(notificaciones.usuarioId, usuarioActual.id)
      )
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Notificación no encontrada.');
  }

  const [updated] = await db
    .update(notificaciones)
    .set({ leida: true })
    .where(eq(notificaciones.id, notificacionId))
    .returning();

  return updated;
}

/**
 * Implementa RF-CA4: Marca todas las notificaciones del usuario como leídas.
 */
export async function marcarTodasNotificacionesLeidas(usuarioActual: SessionUser) {
  await db
    .update(notificaciones)
    .set({ leida: true })
    .where(eq(notificaciones.usuarioId, usuarioActual.id));
  return { actualizadas: true };
}
