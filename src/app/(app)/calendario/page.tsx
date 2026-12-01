import { CalendarioClient } from '@/components/calendario/CalendarioClient';
import { requireSessionUser } from '@/lib/session';
import { obtenerCalendarioMensual } from '@/services/calendario.service';

export const dynamic = 'force-dynamic';

export default async function CalendarioPage({
  searchParams,
}: {
  searchParams: Promise<{ anio?: string; mes?: string }>;
}) {
  const user = await requireSessionUser();
  const sp = await searchParams;
  const anio = sp.anio ? Number(sp.anio) : undefined;
  const mes = sp.mes ? Number(sp.mes) : undefined;
  const data = await obtenerCalendarioMensual(user, anio, mes);
  return <CalendarioClient initialData={data} />;
}
