import { HabitosLogradosClient } from '@/components/habitos/HabitosLogradosClient';
import { requireSessionUser } from '@/lib/session';
import { listarHabitosLogrados } from '@/services/habitos.service';

export const dynamic = 'force-dynamic';

export default async function HabitosLogradosPage() {
  const user = await requireSessionUser();
  const data = await listarHabitosLogrados(user);
  return (
    <HabitosLogradosClient
      initialEstadisticas={data.estadisticas}
      initialHabitos={data.habitos}
    />
  );
}
