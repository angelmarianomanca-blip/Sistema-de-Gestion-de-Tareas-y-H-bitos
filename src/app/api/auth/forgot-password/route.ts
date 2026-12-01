import { NextResponse } from 'next/server';
import { readJsonBody, withPublicApi } from '@/lib/api-handler';
import { solicitarRecuperacionPassword } from '@/services/auth.service';

export const POST = withPublicApi(async (req) => {
  const body = await readJsonBody(req);
  const result = await solicitarRecuperacionPassword(body);
  return NextResponse.json(result, { status: 200 });
});
