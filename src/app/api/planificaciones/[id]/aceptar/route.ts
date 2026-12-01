import { NextResponse } from 'next/server';
import { parseNumericId, withAuthApi } from '@/lib/api-handler';
import { aceptarPlanificacion } from '@/services/planificaciones.service';

export const POST = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Planificación');
  const plan = await aceptarPlanificacion(user, id);
  return NextResponse.json(plan, { status: 200 });
});
