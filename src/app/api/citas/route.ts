import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import { crearCitaBiblica, listarTodasLasCitas } from '@/services/citas.service';

export const GET = withAuthApi(async ({ user }) => {
  const data = await listarTodasLasCitas(user);
  return NextResponse.json({ data }, { status: 200 });
});

export const POST = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const created = await crearCitaBiblica(user, body);
  return NextResponse.json(created, { status: 201 });
});
