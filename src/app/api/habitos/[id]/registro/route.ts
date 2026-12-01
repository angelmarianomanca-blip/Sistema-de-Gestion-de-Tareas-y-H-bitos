import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import { registrarDiaHabito } from '@/services/habitos.service';

export const PUT = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Hábito');
  const body = await readJsonBody(req);
  const result = await registrarDiaHabito(user, id, body);
  return NextResponse.json(result, { status: 200 });
});
