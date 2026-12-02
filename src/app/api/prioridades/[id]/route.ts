import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  actualizarPrioridad,
  eliminarPrioridad,
} from '@/services/prioridades.service';

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Prioridad');
  const body = await readJsonBody(req);
  const updated = await actualizarPrioridad(user, id, body);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Prioridad');
  const result = await eliminarPrioridad(user, id);
  return NextResponse.json(result, { status: 200 });
});
