import { NextResponse } from 'next/server';
import { parseNumericId, withAuthApi } from '@/lib/api-handler';
import { marcarNotificacionLeida } from '@/services/notificaciones.service';

export const PATCH = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Notificación');
  const updated = await marcarNotificacionLeida(user, id);
  return NextResponse.json(updated, { status: 200 });
});
