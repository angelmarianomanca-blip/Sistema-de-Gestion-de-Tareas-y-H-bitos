import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { obtenerCitaDelDia } from '@/services/citas.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const fecha = req.nextUrl.searchParams.get('fecha') ?? undefined;
  const result = await obtenerCitaDelDia(user, fecha);
  return NextResponse.json(result, { status: 200 });
});
