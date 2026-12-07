import { notFound } from 'next/navigation';
import { PlanificacionDetailClient } from '@/components/planificacion/PlanificacionDetailClient';
import { ApiError } from '@/lib/errors';
import { requireSessionUser } from '@/lib/session';
import { listarHabitosConMes } from '@/services/habitos.service';
import { obtenerPlanificacionPorId } from '@/services/planificaciones.service';
import { listarPrioridades } from '@/services/prioridades.service';
import { listarTareas } from '@/services/tareas.service';

export const dynamic = 'force-dynamic';

export default async function PlanificacionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireSessionUser();
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();

  try {
    const [plan, tareasRes, habitosRes, prioridadesList] = await Promise.all([
      obtenerPlanificacionPorId(user, numId),
      listarTareas(user, { soloIndependientes: true, page: 1, pageSize: 50 }),
      listarHabitosConMes(user),
      listarPrioridades(user),
    ]);

    return (
      <PlanificacionDetailClient
        initialPlan={plan}
        tareasDisponibles={tareasRes.data}
        habitosActivos={habitosRes.habitos}
        prioridadesIniciales={prioridadesList}
        aliasPdf={user.aliasPdf}
      />
    );
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
}
