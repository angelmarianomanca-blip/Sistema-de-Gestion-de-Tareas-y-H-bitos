import { notFound } from 'next/navigation';
import { PlanificacionDetailClient } from '@/components/planificacion/PlanificacionDetailClient';
import { ApiError } from '@/lib/errors';
import { requireSessionUser } from '@/lib/session';
import { listarHabitosConMes } from '@/services/habitos.service';
import { obtenerPlanificacionPorId } from '@/services/planificaciones.service';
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
    const [plan, tareasRes, habitosRes] = await Promise.all([
      obtenerPlanificacionPorId(user, numId),
      listarTareas(user, { page: 1, pageSize: 50 }),
      listarHabitosConMes(user),
    ]);

    return (
      <PlanificacionDetailClient
        initialPlan={plan}
        tareasDisponibles={tareasRes.data}
        habitosActivos={habitosRes.habitos}
      />
    );
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
}
