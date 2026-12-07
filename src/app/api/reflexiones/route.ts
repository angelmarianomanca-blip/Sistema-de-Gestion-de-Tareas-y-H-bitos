import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  crearReflexion,
  listarReflexiones,
} from '@/services/reflexiones.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const fecha = req.nextUrl.searchParams.get('fecha') || undefined;
  const data = await listarReflexiones(user, { fecha });
  return NextResponse.json({ data }, { status: 200 });
});

export const POST = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const created = await crearReflexion(user, body);
  return NextResponse.json(created, { status: 201 });
});
