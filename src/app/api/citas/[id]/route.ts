import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  actualizarCitaBiblica,
  eliminarCitaBiblica,
} from '@/services/citas.service';

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Cita');
  const body = await readJsonBody(req);
  const updated = await actualizarCitaBiblica(user, id, body);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Cita');
  const result = await eliminarCitaBiblica(user, id);
  return NextResponse.json(result, { status: 200 });
});
