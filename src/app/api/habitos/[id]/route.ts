import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  actualizarHabito,
  eliminarHabitoLogico,
} from '@/services/habitos.service';

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Hábito');
  const body = await readJsonBody(req);
  const updated = await actualizarHabito(user, id, body);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Hábito');
  const result = await eliminarHabitoLogico(user, id);
  return NextResponse.json(result, { status: 200 });
});
