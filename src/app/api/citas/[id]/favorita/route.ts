import { NextResponse } from 'next/server';
import { parseNumericId, withAuthApi } from '@/lib/api-handler';
import { toggleCitaFavorita } from '@/services/citas.service';

export const POST = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Cita');
  const result = await toggleCitaFavorita(user, id);
  return NextResponse.json(result, { status: 200 });
});
