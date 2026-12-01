import { NextResponse } from 'next/server';
import { parseNumericId, readJsonBody, withAuthApi } from '@/lib/api-handler';
import { actualizarUsuario, eliminarUsuario } from '@/services/usuarios.service';

export const PATCH = withAuthApi<{ id: string }>(async ({ req, user, params }) => {
  const targetId = parseNumericId(params.id, 'Usuario');
  const body = await readJsonBody(req);
  const updated = await actualizarUsuario(user, targetId, body);
  return NextResponse.json(updated, { status: 200 });
});

export const DELETE = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const targetId = parseNumericId(params.id, 'Usuario');
  const result = await eliminarUsuario(user, targetId);
  return NextResponse.json(result, { status: 200 });
});
