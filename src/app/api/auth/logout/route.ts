import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { clearSessionCookie } from '@/lib/session';

export const POST = withAuthApi(async () => {
  await clearSessionCookie();
  return NextResponse.json({ ok: true }, { status: 200 });
});
