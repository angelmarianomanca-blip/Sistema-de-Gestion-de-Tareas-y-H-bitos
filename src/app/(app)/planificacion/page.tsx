import { PlanificacionListClient } from '@/components/planificacion/PlanificacionListClient';
import { requireSessionUser } from '@/lib/session';
import { listarPlanificaciones } from '@/services/planificaciones.service';

export const dynamic = 'force-dynamic';

export default async function PlanificacionPage() {
  const user = await requireSessionUser();
  const { agrupadoPorMes } = await listarPlanificaciones(user);
  return <PlanificacionListClient initialGrupos={agrupadoPorMes} />;
}
