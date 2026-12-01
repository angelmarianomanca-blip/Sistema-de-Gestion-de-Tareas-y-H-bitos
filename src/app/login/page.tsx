import { redirect } from 'next/navigation';
import { LoginClient } from '@/components/auth/LoginClient';
import { getCurrentSessionUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const user = await getCurrentSessionUser();
  if (user) redirect('/');
  return <LoginClient />;
}
