import { PerfilClient } from '@/components/perfil/PerfilClient';
import { requireSessionUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function PerfilPage() {
  const user = await requireSessionUser();
  return <PerfilClient initialUser={user} />;
}
