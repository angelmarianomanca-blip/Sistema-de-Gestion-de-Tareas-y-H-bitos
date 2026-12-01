import { NextResponse } from 'next/server';
import { readJsonBody, withPublicApi } from '@/lib/api-handler';
import { setSessionCookie } from '@/lib/session';
import { loginUsuario } from '@/services/auth.service';

export const POST = withPublicApi(async (req) => {
  const body = await readJsonBody(req);
  const user = await loginUsuario(body);
  await setSessionCookie(user);
  return NextResponse.json(user, { status: 200 });
});
