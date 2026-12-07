import { GoogleGenAI, Type } from '@google/genai';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { bloquesLaborales, planificacionesSemanales } from '@/db/schema';
import { ApiError } from '@/lib/errors';
import { addDaysIso, getMondayOfWeek, getTodayArgentina } from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import { obtenerPlanificacionPorId } from './planificaciones.service';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export type SupportedHorarioMime =
  | 'application/pdf'
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/heic'
  | 'image/heif';

/**
 * Detecta y valida magic bytes reales para PDF o fotos (JPG, PNG, WEBP, HEIC/HEIF).
 */
export function detectarMimeArchivoHorario(
  buf: Buffer,
  declaredMime?: string | null,
  filename?: string | null
): SupportedHorarioMime | null {
  if (!buf || buf.length < 4) return null;

  // PDF: %PDF-
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  // HEIC / HEIF: ....ftyp
  if (buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand.startsWith('hei') || brand.startsWith('mif') || brand.startsWith('msf')) {
      return declaredMime === 'image/heif' ? 'image/heif' : 'image/heic';
    }
  }

  // Fallback por extensión/mime solo para variantes image/* válidas
  const ext = (filename || '').toLowerCase();
  if (declaredMime === 'image/jpeg' || ext.endsWith('.jpg') || ext.endsWith('.jpeg')) {
    return buf[0] === 0xff ? 'image/jpeg' : null;
  }
  return null;
}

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
 * Acepta tanto PDF como fotos (JPG, PNG, WEBP, HEIC/HEIF) de horarios laborales,
 * invoca Google Gemini con JSON Schema estructurado y carga los bloques en la semana.
 */
export async function importarPdfLaboralConGemini(
  usuarioActual: SessionUser,
  params: {
    archivoBuffer: Buffer;
    archivoNombre: string;
    mimeTypeOpcional?: string | null;
    semanaInicioOpcional?: string | null;
    nombreBuscarOpcional?: string | null;
    permitirActualizarAceptada?: boolean;
  }
) {
  const {
    archivoBuffer,
    archivoNombre,
    mimeTypeOpcional,
    semanaInicioOpcional,
    nombreBuscarOpcional,
    permitirActualizarAceptada = false,
  } = params;

  if (!archivoBuffer || archivoBuffer.length === 0) {
    throw new ApiError(400, 'PDF_INVALIDO', 'Debés adjuntar un archivo PDF o una foto del horario.');
  }
  if (archivoBuffer.length > MAX_FILE_BYTES) {
    throw new ApiError(400, 'PDF_INVALIDO', 'El archivo supera el límite máximo de 10 MB.');
  }

  const detectedMime = detectarMimeArchivoHorario(
    archivoBuffer,
    mimeTypeOpcional,
    archivoNombre
  );
  if (!detectedMime) {
    throw new ApiError(
      400,
      'PDF_INVALIDO',
      'Formato no soportado. Subí un archivo PDF o una foto en formato JPG, PNG, WEBP o HEIC.'
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      'SERVICIO_IA_NO_DISPONIBLE',
      'GEMINI_API_KEY no está configurada en el servidor. Podés cargar tus horarios manualmente sin bloquearte.'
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
        ...(nombreBuscarOpcional
          ? nombreBuscarOpcional.split(',').map((s) => s.trim()).filter(Boolean)
          : []),
        usuarioActual.nombre,
        ...usuarioActual.aliasPdf,
      ].filter(Boolean)
    )
  );
  const semanaRef = semanaInicioOpcional
    ? getMondayOfWeek(semanaInicioOpcional)
    : getMondayOfWeek(getTodayArgentina());

  const ai = new GoogleGenAI({ apiKey });
  const tipoDoc = detectedMime === 'application/pdf' ? 'archivo PDF' : 'imagen / foto';
  const prompt = [
    `Analizá esta ${tipoDoc} de horarios laborales.`,
    `Buscá exclusivamente los días y horarios correspondientes a la persona con cualquiera de estos nombres o alias (sin distinguir mayúsculas, tildes ni orden Apellido/Nombre): ${aliasList.join(' | ')}.`,
    `Semana de referencia (lunes): ${semanaRef}. Si el cronograma indica fechas exactas de esa semana, usalas en formato AAAA-MM-DD; si solo indica días de la semana (Lunes..Domingo), calculá la fecha exacta a partir del lunes ${semanaRef}.`,
    `Devolvé únicamente los días en los que la persona trabaja (omití francos/libres), con horaInicio y horaFin en formato 24h HH:mm (ej. 08:00, 14:30), descripcion (puesto/turno/sector) y confianza (0 a 1).`,
    `Si no encontrás el nombre exacto, explicá en advertencias qué nombres similares aparecen.`,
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
                  mimeType: detectedMime,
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
      console.warn(
        `[SIGTH GEMINI] Falló modelo ${modelName}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  if (!parsedAi) {
    console.error('[SIGTH GEMINI ERROR FINAL]', lastError);
    throw new ApiError(
      503,
      'SERVICIO_IA_NO_DISPONIBLE',
      'No se pudo procesar el archivo con Google Gemini en este momento. Podés cargar tus horarios manualmente.'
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
            `Horarios cargados desde ${archivoNombre} (${parsedAi.nombreReconocido ?? aliasList[0]}).`,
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
