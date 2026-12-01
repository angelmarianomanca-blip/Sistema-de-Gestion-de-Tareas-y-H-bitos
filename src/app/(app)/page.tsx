import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { requireSessionUser } from '@/lib/session';
import { obtenerDatosTablero } from '@/services/tablero.service';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await requireSessionUser();
  const data = await obtenerDatosTablero(user);
  return <DashboardClient initialData={data} />;
}
