import { PrioridadesClient } from '@/components/prioridades/PrioridadesClient';
import { requireSessionUser } from '@/lib/session';
import { listarPrioridades } from '@/services/prioridades.service';

export const dynamic = 'force-dynamic';

export default async function PrioridadesPage() {
  const user = await requireSessionUser();
  const data = await listarPrioridades(user);
  return <PrioridadesClient initialPrioridades={data} />;
}
