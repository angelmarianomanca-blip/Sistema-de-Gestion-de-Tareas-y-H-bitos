import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import { crearTarea, listarTareas } from '@/services/tareas.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const query = {
    q: sp.get('q') ?? undefined,
    desde: sp.get('desde') ?? undefined,
    hasta: sp.get('hasta') ?? undefined,
    estado: sp.get('estado') ?? undefined,
    tipoEsfuerzo: sp.get('tipoEsfuerzo') ?? undefined,
    soloHabitos: sp.get('soloHabitos') === 'true' ? true : undefined,
    soloIndependientes: sp.get('soloIndependientes') === 'true' ? true : undefined,
    incluirInactivas: sp.get('incluirInactivas') === 'true' ? true : undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  };
  const result = await listarTareas(user, query);
  return NextResponse.json(result, { status: 200 });
});

export const POST = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const result = await crearTarea(user, body);
  return NextResponse.json(result, { status: 201 });
});
