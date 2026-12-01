import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import { crearFechaImportante } from '@/services/calendario.service';

export const POST = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const created = await crearFechaImportante(user, body);
  return NextResponse.json(created, { status: 201 });
});
