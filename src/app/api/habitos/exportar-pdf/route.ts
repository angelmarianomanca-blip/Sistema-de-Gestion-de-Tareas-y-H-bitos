import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { generarPdfHabitosMensual } from '@/services/exportacion-pdf.service';

export const GET = withAuthApi(async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const anio = sp.get('anio') ? Number(sp.get('anio')) : undefined;
  const mes = sp.get('mes') ? Number(sp.get('mes')) : undefined;
  const { buffer, filename } = await generarPdfHabitosMensual(user, anio, mes);
  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
});
