import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  crearPlanificacion,
  listarPlanificaciones,
} from '@/services/planificaciones.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const anio = sp.get('anio') ? Number(sp.get('anio')) : undefined;
  const mes = sp.get('mes') ? Number(sp.get('mes')) : undefined;
  const estado = sp.get('estado') as 'borrador' | 'aceptada' | null;
  const result = await listarPlanificaciones(user, {
    anio,
    mes,
    estado: estado || undefined,
  });
  return NextResponse.json(result, { status: 200 });
});

export const POST = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const created = await crearPlanificacion(user, body);
  return NextResponse.json(created, { status: 201 });
});
