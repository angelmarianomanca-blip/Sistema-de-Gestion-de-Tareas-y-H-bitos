import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import { cambiarPasswordPropia } from '@/services/auth.service';

export const PUT = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const result = await cambiarPasswordPropia(user, body);
  return NextResponse.json(result, { status: 200 });
});
