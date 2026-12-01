import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  actualizarPlanificacion,
  eliminarPlanificacion,
  obtenerPlanificacionPorId,
} from '@/services/planificaciones.service';

export const GET = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Planificación');
  const plan = await obtenerPlanificacionPorId(user, id);
  return NextResponse.json(plan, { status: 200 });
});

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Planificación');
  const body = await readJsonBody(req);
  const updated = await actualizarPlanificacion(user, id, body);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Planificación');
  const result = await eliminarPlanificacion(user, id);
  return NextResponse.json(result, { status: 200 });
});
