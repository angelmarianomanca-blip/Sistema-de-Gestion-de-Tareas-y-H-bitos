import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { listarHabitosLogrados } from '@/services/habitos.service';

export const GET = withAuthApi(async ({ user }) => {
  const result = await listarHabitosLogrados(user);
  return NextResponse.json(result, { status: 200 });
});
