import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import { crearHabito, listarHabitosConMes } from '@/services/habitos.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const anio = sp.get('anio') ? Number(sp.get('anio')) : undefined;
  const mes = sp.get('mes') ? Number(sp.get('mes')) : undefined;
  const data = await listarHabitosConMes(user, anio, mes);
  return NextResponse.json(data, { status: 200 });
});

export const POST = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const created = await crearHabito(user, body);
  return NextResponse.json(created, { status: 201 });
});
