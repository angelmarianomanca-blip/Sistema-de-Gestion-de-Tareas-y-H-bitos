import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  actualizarReflexion,
  eliminarReflexion,
} from '@/services/reflexiones.service';

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Reflexión');
  const body = await readJsonBody(req);
  const updated = await actualizarReflexion(user, id, body);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Reflexión');
  const result = await eliminarReflexion(user, id);
  return NextResponse.json(result, { status: 200 });
});
