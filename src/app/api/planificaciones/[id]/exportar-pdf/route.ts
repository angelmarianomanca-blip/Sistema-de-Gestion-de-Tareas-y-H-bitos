import { NextResponse } from 'next/server';
import { parseNumericId, withAuthApi } from '@/lib/api-handler';
import { generarPdfPlanificacionSemanal } from '@/services/exportacion-pdf.service';

export const GET = withAuthApi<{ id: string }>(async ({ user, params }) => {
  const id = parseNumericId(params.id, 'Planificación');
  const { buffer, filename } = await generarPdfPlanificacionSemanal(user, id);
  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
});
