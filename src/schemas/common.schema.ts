import { z } from 'zod';

export const dateIsoSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (AAAA-MM-DD).');

export const timeHmSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato de hora inválido (HH:mm).');

export const rolSchema = z.enum(['admin', 'usuario']);

export const tipoEsfuerzoSchema = z.enum(['fisico', 'mental', 'ligero', 'mixto']);
export const intensidadSchema = z.enum(['baja', 'media', 'alta']);

export const estadoTareaSchema = z.enum([
  'pendiente',
  'completada',
  'a_medias',
  'incompleta',
]);

export const estadoHabitoRegistroSchema = z.enum([
  'completada',
  'a_medias',
  'incompleta',
]);

export const animoEnumSchema = z.enum([
  'excelente',
  'bien',
  'neutral',
  'cansado',
  'estresado',
  'bajo',
]);

export const categoriaFechaSchema = z.enum([
  'personal',
  'salud',
  'laboral',
  'tramite',
  'celebracion',
  'otro',
]);

export const tematicaCitaSchema = z.enum([
  'prosperidad',
  'animo',
  'aliento',
  'perseverancia',
  'fe',
  'confianza',
]);

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
