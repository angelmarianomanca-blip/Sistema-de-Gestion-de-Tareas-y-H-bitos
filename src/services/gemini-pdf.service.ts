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

function normalizeTime(raw: string): string {
  const m = raw.trim().match(/^(\d{1,2})[:.h](\d{2})/);
  if (!m) return '09:00';
  const hh = Math.min(23, Math.max(0, Number(m[1])));
  const mm = Math.min(59, Math.max(0, Number(m[2])));
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const geminiRawSchema = z.object({
  nombreReconocido: z.string().nullable().optional(),
  semanaInicioDetectada: z.string().nullable().optional(),
  advertencias: z.array(z.string()).default([]),
  bloques: z
    .array(
      z.object({
        fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        horaInicio: z.string(),
        horaFin: z.string(),
        descripcion: z.string().min(1).max(180).default('Jornada laboral'),
        confianza: z.number().min(0).max(1).default(0.9),
      })
    )
    .default([]),
});

/**
 * Implementa RF-PL1, RF-PL2, Regla 3 y Regla 9:
 * Valida magic bytes `%PDF-`, invoca Google Gemini con JSON Schema estructurado en servidor
 * (con fallback automático de modelos) y crea/actualiza un `borrador` sin pisar semanas `aceptada`.
 */
export async function importarPdfLaboralConGemini(
  usuarioActual: SessionUser,
  params: {
    archivoBuffer: Buffer;
    archivoNombre: string;
    semanaInicioOpcional?: string | null;
    nombreBuscarOpcional?: string | null;
    permitirActualizarAceptada?: boolean;
  }
) {
  const {
    archivoBuffer,
    archivoNombre,
    semanaInicioOpcional,
    nombreBuscarOpcional,
    permitirActualizarAceptada = false,
  } = params;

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

  const primaryModel = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-lite-latest';
  const candidateModels = Array.from(
    new Set([
      primaryModel,
      'gemini-flash-lite-latest',
      'gemini-flash-latest',
      'gemini-3-flash-preview',
    ])
  );

  const aliasList = Array.from(
    new Set(
      [
        ...(nombreBuscarOpcional ? nombreBuscarOpcional.split(',').map((s) => s.trim()).filter(Boolean) : []),
        usuarioActual.nombre,
        ...usuarioActual.aliasPdf,
      ].filter(Boolean)
    )
  );
  const semanaRef = semanaInicioOpcional
    ? getMondayOfWeek(semanaInicioOpcional)
    : getMondayOfWeek(getTodayArgentina());

  const ai = new GoogleGenAI({ apiKey });
  const prompt = [
    `Analizá este archivo PDF de horarios laborales.`,
    `Buscá exclusivamente los días y horarios correspondientes a la persona con cualquiera de estos nombres o alias (sin distinguir mayúsculas, tildes ni orden Apellido/Nombre): ${aliasList.join(' | ')}.`,
    `Semana de referencia (lunes): ${semanaRef}. Si el PDF indica fechas exactas de esa semana, usalas en formato AAAA-MM-DD; si solo indica días de la semana (Lunes..Domingo), calculá la fecha exacta a partir del lunes ${semanaRef}.`,
    `Devolvé únicamente los días en los que la persona trabaja (omití francos/libres), con horaInicio y horaFin en formato 24h HH:mm (ej. 08:00, 14:30), descripcion (puesto/turno/sector) y confianza (0 a 1).`,
    `Si no encontrás el nombre exacto, explicá en advertencias qué nombres similares aparecen en el PDF.`,
  ].join('\n');

  let parsedAi: z.infer<typeof geminiRawSchema> | null = null;
  let lastError: unknown = null;

  for (const modelName of candidateModels) {
    try {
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
      if (!text) throw new Error('Respuesta vacía de Gemini.');
      parsedAi = geminiRawSchema.parse(JSON.parse(text));
      break;
    } catch (err) {
      lastError = err;
      console.warn(`[SIGTH GEMINI] Falló modelo ${modelName}:`, err instanceof Error ? err.message : err);
    }
  }

  if (!parsedAi) {
    console.error('[SIGTH GEMINI ERROR FINAL]', lastError);
    throw new ApiError(
      503,
      'SERVICIO_IA_NO_DISPONIBLE',
      'No se pudo procesar el PDF con Google Gemini en este momento. Podés crear o editar tu planificación semanal manualmente.'
    );
  }

  const normalizedBloques = parsedAi.bloques.map((b) => ({
    ...b,
    horaInicio: normalizeTime(b.horaInicio),
    horaFin: normalizeTime(b.horaFin),
  }));

  const detectedDate =
    parsedAi.semanaInicioDetectada && /^\d{4}-\d{2}-\d{2}$/.test(parsedAi.semanaInicioDetectada)
      ? parsedAi.semanaInicioDetectada
      : null;

  const semanaInicio = getMondayOfWeek(
    semanaInicioOpcional || detectedDate || normalizedBloques[0]?.fecha || semanaRef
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

  if (existing && existing.estado === 'aceptada' && !permitirActualizarAceptada) {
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
          observaciones:
            parsedAi.advertencias.join(' ') ||
            `Borrador generado desde ${archivoNombre} (${parsedAi.nombreReconocido ?? aliasList[0]}).`,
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
          observaciones:
            parsedAi.advertencias.join(' ') ||
            `Borrador generado desde ${archivoNombre} (${parsedAi.nombreReconocido ?? aliasList[0]}).`,
        })
        .returning();
      id = created.id;
    }

    for (const b of normalizedBloques) {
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
    bloquesDetectados: normalizedBloques,
    nombreReconocido: parsedAi.nombreReconocido ?? aliasList[0] ?? usuarioActual.nombre,
    advertencias: parsedAi.advertencias,
  };
}
