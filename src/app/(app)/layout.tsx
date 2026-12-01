import React from 'react';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { getCurrentSessionUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * Barrera 2 (Sección 10.4): Resuelve sesión contra BD y envuelve rutas privadas en AppShell.
 */
export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect('/login');
  }

  return <AppShell user={user}>{children}</AppShell>;
}
