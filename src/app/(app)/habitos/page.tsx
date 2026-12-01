import { HabitosClient } from '@/components/habitos/HabitosClient';
import { requireSessionUser } from '@/lib/session';
import { listarHabitosConMes, listarHabitosLogrados } from '@/services/habitos.service';

export const dynamic = 'force-dynamic';

export default async function HabitosPage({
  searchParams,
}: {
  searchParams: Promise<{ anio?: string; mes?: string }>;
}) {
  const user = await requireSessionUser();
  const sp = await searchParams;
  const anio = sp.anio ? Number(sp.anio) : undefined;
  const mes = sp.mes ? Number(sp.mes) : undefined;

  const [mensual, logrados] = await Promise.all([
    listarHabitosConMes(user, anio, mes),
    listarHabitosLogrados(user),
  ]);

  return (
    <HabitosClient
      initialAnio={mensual.anio}
      initialMes={mensual.mes}
      initialDiasEnMes={mensual.diasEnMes}
      initialHabitos={mensual.habitos}
      logradosCount={logrados.estadisticas.totalLogrados}
    />
  );
}
