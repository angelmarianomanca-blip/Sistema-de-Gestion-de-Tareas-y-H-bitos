import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { marcarTodasNotificacionesLeidas } from '@/services/notificaciones.service';

export const POST = withAuthApi(async ({ user }) => {
  const result = await marcarTodasNotificacionesLeidas(user);
  return NextResponse.json(result, { status: 200 });
});
