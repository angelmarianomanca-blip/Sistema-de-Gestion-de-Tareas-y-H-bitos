import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  actualizarTarea,
  eliminarTareaLogica,
  obtenerTareaPorId,
} from '@/services/tareas.service';

export const GET = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Tarea');
  const tarea = await obtenerTareaPorId(user, id);
  return NextResponse.json(tarea, { status: 200 });
});

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Tarea');
  const body = await readJsonBody(req);
  const updated = await actualizarTarea(user, id, body);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Tarea');
  const result = await eliminarTareaLogica(user, id);
  return NextResponse.json(result, { status: 200 });
});
