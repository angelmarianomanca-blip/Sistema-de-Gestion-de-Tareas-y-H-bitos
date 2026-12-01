import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import { lograrHabito } from '@/services/habitos.service';

export const POST = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Hábito');
  const body = await readJsonBody(req);
  const result = await lograrHabito(user, id, body);
  return NextResponse.json(result, { status: 200 });
});
