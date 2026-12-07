import { NextResponse } from 'next/server';
import { withAuthApi } from '@/lib/api-handler';
import { ApiError } from '@/lib/errors';
import { importarPdfLaboralConGemini } from '@/services/gemini-pdf.service';

export const POST = withAuthApi(async ({ req, user }) => {
  const formData = await req.formData();
  const archivo = formData.get('archivo');
  const semanaInicio = formData.get('semanaInicio');
  const nombreBuscar = formData.get('nombreBuscar');
  const permitirActualizarAceptada = formData.get('permitirActualizarAceptada') === 'true';

  if (!archivo || !(archivo instanceof File)) {
    throw new ApiError(400, 'PDF_INVALIDO', 'Debés enviar el campo "archivo" con un PDF o una foto.');
  }

  const arrayBuffer = await archivo.arrayBuffer();
  const result = await importarPdfLaboralConGemini(user, {
    archivoBuffer: Buffer.from(arrayBuffer),
    archivoNombre: archivo.name || 'horarios',
    mimeTypeOpcional: archivo.type || null,
    semanaInicioOpcional: typeof semanaInicio === 'string' && semanaInicio ? semanaInicio : null,
    nombreBuscarOpcional: typeof nombreBuscar === 'string' && nombreBuscar ? nombreBuscar : null,
    permitirActualizarAceptada,
  });

  return NextResponse.json(result, { status: 201 });
});
