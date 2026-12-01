import { ImportarPdfClient } from '@/components/planificacion/ImportarPdfClient';
import { requireSessionUser } from '@/lib/session';
import {
  listarPlanificaciones,
  obtenerPlanificacionPorId,
} from '@/services/planificaciones.service';

export const dynamic = 'force-dynamic';

export default async function ImportarPdfPage() {
  const user = await requireSessionUser();
  const { planificaciones } = await listarPlanificaciones(user, { estado: 'borrador' });
  const latestDraft = planificaciones[0]
    ? await obtenerPlanificacionPorId(user, planificaciones[0].id)
    : null;

  return (
    <ImportarPdfClient
      aliasPdf={user.aliasPdf}
      initialDraft={
        latestDraft
          ? {
              id: latestDraft.id,
              semanaInicio: latestDraft.semanaInicio,
              origenPdfNombre: latestDraft.origenPdfNombre,
              bloquesLaborales: latestDraft.bloquesLaborales.map((b) => ({
                fecha: b.fecha,
                horaInicio: b.horaInicio,
                horaFin: b.horaFin,
                descripcion: b.descripcion,
                origenIa: b.origenIa,
                confianzaIa: b.confianzaIa,
              })),
            }
          : null
      }
    />
  );
}
