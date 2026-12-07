import { ReflexionesClient } from '@/components/reflexiones/ReflexionesClient';
import { requireSessionUser } from '@/lib/session';
import { listarReflexiones } from '@/services/reflexiones.service';

export const dynamic = 'force-dynamic';

export default async function ReflexionesPage() {
  const user = await requireSessionUser();
  const initialReflexiones = await listarReflexiones(user);

  return <ReflexionesClient initialReflexiones={initialReflexiones} />;
}
