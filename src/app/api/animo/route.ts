import { NextResponse } from 'next/server';
import { readJsonBody, withAuthApi } from '@/lib/api-handler';
import { listarAnimo, registrarAnimo } from '@/services/animo.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const data = await listarAnimo(
    user,
    sp.get('desde') ?? undefined,
    sp.get('hasta') ?? undefined
  );
  return NextResponse.json({ data }, { status: 200 });
});

export const PUT = withAuthApi(async ({ req, user }) => {
  const body = await readJsonBody(req);
  const saved = await registrarAnimo(user, body);
  return NextResponse.json(saved, { status: 200 });
});
