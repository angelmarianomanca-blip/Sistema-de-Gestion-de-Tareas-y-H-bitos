import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { obtenerCalendarioMensual } from '@/services/calendario.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const anio = sp.get('anio') ? Number(sp.get('anio')) : undefined;
  const mes = sp.get('mes') ? Number(sp.get('mes')) : undefined;
  const data = await obtenerCalendarioMensual(user, anio, mes);
  return NextResponse.json(data, { status: 200 });
});
