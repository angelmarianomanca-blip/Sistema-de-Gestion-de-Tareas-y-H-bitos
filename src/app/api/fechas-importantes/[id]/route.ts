import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import {
  actualizarFechaImportante,
  eliminarFechaImportante,
} from '@/services/calendario.service';

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const id = parseNumericId(params.id, 'Fecha importante');
  const body = await readJsonBody(req);
  const updated = await actualizarFechaImportante(user, id, body);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Fecha importante');
  const result = await eliminarFechaImportante(user, id);
  return NextResponse.json(result, { status: 200 });
});
