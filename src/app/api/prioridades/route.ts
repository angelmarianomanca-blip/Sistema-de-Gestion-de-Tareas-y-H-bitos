import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  crearPrioridad,
  listarPrioridades,
} from '@/services/prioridades.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const nivel = sp.get('nivel') as 'alta' | 'media' | 'baja' | null;
  const estado = sp.get('estado') as 'pendiente' | 'en_progreso' | 'completada' | null;
  const data = await listarPrioridades(user, {
    nivel: nivel || undefined,
    estado: estado || undefined,
  });
  return NextResponse.json({ data }, { status: 200 });
});

export const POST = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const created = await crearPrioridad(user, body);
  return NextResponse.json(created, { status: 201 });
});
