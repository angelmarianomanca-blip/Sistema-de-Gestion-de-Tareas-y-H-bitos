import { GoogleGenAI, Type } from '@google/genai';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { bloquesLaborales, planificacionesSemanales } from '@/db/schema';
import { ApiError } from '@/lib/errors';
import { addDaysIso, getMondayOfWeek, getTodayArgentina } from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import { obtenerPlanificacionPorId } from './planificaciones.service';

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

const geminiResponseSchema = z.object({
  nombreReconocido: z.string().nullable().optional(),
  semanaInicioDetectada: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  advertencias: z.array(z.string()).default([]),
  bloques: z
    .array(
      z.object({
        fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        horaInicio: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        horaFin: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        descripcion: z.string().min(1).max(180),
        confianza: z.number().min(0).max(1),
      })
    )
    .default([]),
});

/**
 * Implementa RF-PL1, RF-PL2, Regla 3 y Regla 9:
 * Valida magic bytes `%PDF-`, invoca Google Gemini con JSON Schema estructurado en servidor
 * y crea/actualiza un `borrador` sin jamás pisar una planificación ya `aceptada`.
 */
export async function importarPdfLaboralConGemini(
  usuarioActual: SessionUser,
  params: {
    archivoBuffer: Buffer;
    archivoNombre: string;
    semanaInicioOpcional?: string | null;
  }
) {
  const { archivoBuffer, archivoNombre, semanaInicioOpcional } = params;

  if (!archivoBuffer || archivoBuffer.length === 0) {
    throw new ApiError(400, 'PDF_INVALIDO', 'Debés adjuntar un archivo PDF.');
  }
  if (archivoBuffer.length > MAX_PDF_BYTES) {
    throw new ApiError(400, 'PDF_INVALIDO', 'El archivo PDF supera el límite máximo de 10 MB.');
  }
  const magic = archivoBuffer.subarray(0, 5).toString('ascii');
  if (magic !== '%PDF-') {
    throw new ApiError(
      400,
      'PDF_INVALIDO',
      'El archivo adjunto no es un documento PDF válido (cabecera %PDF- ausente).'
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      'SERVICIO_IA_NO_DISPONIBLE',
      'GEMINI_API_KEY no está configurada en el servidor. Podés crear o editar tu borrador semanal manualmente sin bloquearte.'
    );
  }

  const modelName = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-latest';
  const aliasList = Array.from(new Set([usuarioActual.nombre, ...usuarioActual.aliasPdf]));
  const semanaRef = semanaInicioOpcional
    ? getMondayOfWeek(semanaInicioOpcional)
    : getMondayOfWeek(getTodayArgentina());

  let parsedAi: z.infer<typeof geminiResponseSchema>;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      `Analizá este archivo PDF de horarios laborales.`,
      `Buscá exclusivamente los días y horarios correspondientes a la persona con nombre o alias: ${aliasList.join(', ')}.`,
      `Semana de referencia sugerida (lunes): ${semanaRef}. Si el PDF indica fechas exactas, devolvelas en formato AAAA-MM-DD.`,
      `Devolvé únicamente los bloques laborales detectados con horaInicio (HH:mm), horaFin (HH:mm), descripcion (puesto/turno/sede) y confianza (0 a 1).`,
      `Si alguna celda es dudosa o poco legible, asignale confianza < 0.8 e incluí una advertencia breve.`,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: archivoBuffer.toString('base64'),
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nombreReconocido: { type: Type.STRING, nullable: true },
            semanaInicioDetectada: { type: Type.STRING, nullable: true },
            advertencias: { type: Type.ARRAY, items: { type: Type.STRING } },
            bloques: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  fecha: { type: Type.STRING },
                  horaInicio: { type: Type.STRING },
                  horaFin: { type: Type.STRING },
                  descripcion: { type: Type.STRING },
                  confianza: { type: Type.NUMBER },
                },
                required: ['fecha', 'horaInicio', 'horaFin', 'descripcion', 'confianza'],
              },
            },
          },
          required: ['bloques', 'advertencias'],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error('Respuesta vacía de Gemini.');
    }
    parsedAi = geminiResponseSchema.parse(JSON.parse(text));
  } catch (err) {
    console.error('[SIGTH GEMINI ERROR]', err);
    throw new ApiError(
      503,
      'SERVICIO_IA_NO_DISPONIBLE',
      'No se pudo procesar el PDF con Google Gemini en este momento. Podés crear o editar tu planificación semanal manualmente.'
    );
  }

  const semanaInicio = getMondayOfWeek(
    semanaInicioOpcional ||
      parsedAi.semanaInicioDetectada ||
      parsedAi.bloques[0]?.fecha ||
      semanaRef
  );
  const semanaFin = addDaysIso(semanaInicio, 6);
  const [anio, mes] = semanaInicio.split('-').map(Number);

  // Regla 3: Jamás pisar una planificación `aceptada`
  const [existing] = await db
    .select()
    .from(planificacionesSemanales)
    .where(
      and(
        eq(planificacionesSemanales.usuarioId, usuarioActual.id),
        eq(planificacionesSemanales.semanaInicio, semanaInicio)
      )
    )
    .limit(1);

  if (existing && existing.estado === 'aceptada') {
    throw new ApiError(
      409,
      'SEMANA_DUPLICADA',
      `Ya existe una planificación aceptada para la semana del ${semanaInicio}. Seleccioná otra semana para importar en borrador.`
    );
  }

  const planId = await db.transaction(async (tx) => {
    let id: number;
    if (existing) {
      id = existing.id;
      await tx
        .update(planificacionesSemanales)
        .set({
          origenPdfNombre: archivoNombre,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(planificacionesSemanales.id, id));
      await tx
        .delete(bloquesLaborales)
        .where(eq(bloquesLaborales.planificacionId, id));
    } else {
      const [created] = await tx
        .insert(planificacionesSemanales)
        .values({
          usuarioId: usuarioActual.id,
          anio,
          mes,
          semanaInicio,
          semanaFin,
          estado: 'borrador',
          origenPdfNombre: archivoNombre,
          observaciones: parsedAi.advertencias.join(' ') || 'Borrador generado desde PDF.',
        })
        .returning();
      id = created.id;
    }

    for (const b of parsedAi.bloques) {
      await tx.insert(bloquesLaborales).values({
        planificacionId: id,
        usuarioId: usuarioActual.id,
        fecha: b.fecha,
        horaInicio: b.horaInicio,
        horaFin: b.horaFin,
        descripcion: b.descripcion,
        origenIa: true,
        confianzaIa: b.confianza,
      });
    }

    return id;
  });

  const planificacion = await obtenerPlanificacionPorId(usuarioActual, planId);

  return {
    planificacion,
    bloquesDetectados: parsedAi.bloques,
    nombreReconocido: parsedAi.nombreReconocido ?? usuarioActual.nombre,
    advertencias: parsedAi.advertencias,
  };
}
