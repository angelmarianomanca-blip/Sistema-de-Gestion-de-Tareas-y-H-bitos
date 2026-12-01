import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import { cambiarEstadoTarea } from '@/services/tareas.service';

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Tarea');
  const body = await readJsonBody(req);
  const result = await cambiarEstadoTarea(user, id, body);
  return NextResponse.json(result, { status: 200 });
});
