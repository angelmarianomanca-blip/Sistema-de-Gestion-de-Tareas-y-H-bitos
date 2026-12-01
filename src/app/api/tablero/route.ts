import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { obtenerDatosTablero } from '@/services/tablero.service';

export const GET = withAuthApi(async ({ user }) => {
  const result = await obtenerDatosTablero(user);
  return NextResponse.json(result, { status: 200 });
});
