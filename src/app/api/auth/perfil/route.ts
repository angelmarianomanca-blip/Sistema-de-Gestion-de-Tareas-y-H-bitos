import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import { actualizarPerfilPropio } from '@/services/auth.service';

export const PATCH = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const updated = await actualizarPerfilPropio(user, body);
  return NextResponse.json(updated, { status: 200 });
});
