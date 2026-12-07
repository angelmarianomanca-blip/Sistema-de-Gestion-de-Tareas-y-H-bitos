import { z } from 'zod';
import {
  dateIsoSchema,
  timeHmSchema,
  tipoEsfuerzoSchema,
  intensidadSchema,
  estadoTareaSchema,
} from './common.schema';

export const reglaRecurrenciaSchema = z.object({
  tipo: z.enum(['ninguna', 'diaria', 'semanal', 'dias_semana', 'mensual']),
  diasSemana: z.array(z.number().int().min(0).max(6)).optional(),
  hastaFecha: dateIsoSchema.optional(),
  ocurrencias: z.number().int().min(1).max(60).optional(),
});

export const createTareaSchema = z.object({
  titulo: z.string().trim().min(2, 'El título es obligatorio.').max(180),
  descripcion: z.string().trim().max(1000).optional().default(''),
  fecha: dateIsoSchema,
  horaInicio: timeHmSchema.nullable().optional(),
  duracionMinutos: z.coerce.number().int().min(5).max(720).default(30),
  duracionDias: z.coerce.number().int().min(1).max(90).optional().default(1),
  tipoEsfuerzo: tipoEsfuerzoSchema.default('mental'),
  intensidad: intensidadSchema.default('media'),
  planificacionId: z.number().int().positive().nullable().optional(),
  tareaPadreId: z.number().int().positive().nullable().optional(),
  habitoId: z.number().int().positive().nullable().optional(),
  reglaRecurrencia: reglaRecurrenciaSchema.nullable().optional(),
});

export const updateTareaSchema = z
  .object({
    titulo: z.string().trim().min(2).max(180).optional(),
    descripcion: z.string().trim().max(1000).optional(),
    fecha: dateIsoSchema.optional(),
    horaInicio: timeHmSchema.nullable().optional(),
    duracionMinutos: z.coerce.number().int().min(5).max(720).optional(),
    tipoEsfuerzo: tipoEsfuerzoSchema.optional(),
    intensidad: intensidadSchema.optional(),
    planificacionId: z.number().int().positive().nullable().optional(),
    tareaPadreId: z.number().int().positive().nullable().optional(),
    estado: estadoTareaSchema.optional(),
    activo: z.boolean().optional(),
  })
  .strict();

export const updateEstadoTareaSchema = z
  .object({
    estado: estadoTareaSchema,
    nota: z.string().trim().max(400).optional(),
  })
  .strict();

export const tareasQuerySchema = z.object({
  q: z.string().trim().optional(),
  desde: dateIsoSchema.optional(),
  hasta: dateIsoSchema.optional(),
  estado: estadoTareaSchema.optional(),
  tipoEsfuerzo: tipoEsfuerzoSchema.optional(),
  soloHabitos: z.coerce.boolean().optional(),
  soloIndependientes: z.coerce.boolean().optional(),
  incluirInactivas: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
