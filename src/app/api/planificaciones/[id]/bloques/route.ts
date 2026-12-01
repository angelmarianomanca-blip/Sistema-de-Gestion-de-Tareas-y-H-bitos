import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  actualizarBloqueLaboral,
  crearBloqueLaboral,
  eliminarBloqueLaboral,
} from '@/services/planificaciones.service';

export const POST = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const planId = parseNumericId(params.id, 'Planificación');
  const body = await readJsonBody(req);
  const created = await crearBloqueLaboral(user, planId, body);
  return NextResponse.json(created, { status: 201 });
});

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user }) => {
  const body = (await readJsonBody(req)) as Record<string, unknown>;
  const bloqueId = parseNumericId(String(body.bloqueId ?? ''), 'Bloque laboral');
  const { bloqueId: _omit, ...rest } = body;
  void _omit;
  const updated = await actualizarBloqueLaboral(user, bloqueId, rest);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ req, user }) => {
  const bloqueId = parseNumericId(req.nextUrl.searchParams.get('bloqueId') ?? undefined, 'Bloque laboral');
  const result = await eliminarBloqueLaboral(user, bloqueId);
  return NextResponse.json(result, { status: 200 });
});
