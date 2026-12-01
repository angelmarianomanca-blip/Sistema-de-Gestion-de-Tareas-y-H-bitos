import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';

export const GET = withAuthApi(async ({ user }) => {
  return NextResponse.json(user, { status: 200 });
});
