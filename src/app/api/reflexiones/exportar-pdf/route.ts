import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { generarPdfReflexiones } from '@/services/exportacion-pdf.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const fecha = req.nextUrl.searchParams.get('fecha') || undefined;
  const { buffer, filename } = await generarPdfReflexiones(user, fecha);
  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
});
