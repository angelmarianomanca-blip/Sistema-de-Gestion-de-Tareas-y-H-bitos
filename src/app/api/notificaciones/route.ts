import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { listarNotificaciones } from '@/services/notificaciones.service';

export const GET = withAuthApi(async ({ user }) => {
  const result = await listarNotificaciones(user);
  return NextResponse.json(result, { status: 200 });
});
