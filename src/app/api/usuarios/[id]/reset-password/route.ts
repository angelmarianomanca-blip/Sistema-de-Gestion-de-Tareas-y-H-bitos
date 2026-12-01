import { NextResponse } from 'next/server';
import { parseNumericId, withAuthApi } from '@/lib/api-handler';
import { resetearPasswordUsuario } from '@/services/usuarios.service';

export const POST = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const targetId = parseNumericId(params.id, 'Usuario');
  const result = await resetearPasswordUsuario(user, targetId);
  return NextResponse.json(result, { status: 200 });
});
