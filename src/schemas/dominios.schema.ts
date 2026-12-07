import { z } from 'zod';
import {
  dateIsoSchema,
  timeHmSchema,
  tipoEsfuerzoSchema,
  intensidadSchema,
  estadoHabitoRegistroSchema,
  animoEnumSchema,
  categoriaFechaSchema,
  tematicaCitaSchema,
} from './common.schema';

// Planificaciones & Bloques laborales
export const bloqueLaboralInputSchema = z.object({
  id: z.number().int().positive().optional(),
  fecha: dateIsoSchema,
  horaInicio: timeHmSchema,
  horaFin: timeHmSchema,
  descripcion: z.string().trim().min(1).max(180).default('Jornada laboral'),
  origenIa: z.boolean().optional().default(false),
  confianzaIa: z.number().min(0).max(1).nullable().optional(),
});

export const createPlanificacionSchema = z.object({
  semanaInicio: dateIsoSchema,
  semanaFin: dateIsoSchema.optional(),
  estado: z.enum(['borrador', 'aceptada']).default('borrador'),
  origenPdfNombre: z.string().trim().max(240).nullable().optional(),
  observaciones: z.string().trim().max(800).optional().default(''),
  bloques: z.array(bloqueLaboralInputSchema).optional().default([]),
});

export const updatePlanificacionSchema = z
  .object({
    observaciones: z.string().trim().max(800).optional(),
    estado: z.enum(['borrador', 'aceptada']).optional(),
    bloques: z.array(bloqueLaboralInputSchema).optional(),
  })
  .strict();

export const updateBloqueLaboralSchema = z
  .object({
    fecha: dateIsoSchema.optional(),
    horaInicio: timeHmSchema.optional(),
    horaFin: timeHmSchema.optional(),
    descripcion: z.string().trim().min(1).max(180).optional(),
  })
  .strict();

// Ánimo
export const upsertAnimoSchema = z.object({
  fecha: dateIsoSchema,
  animo: animoEnumSchema,
  nota: z.string().trim().max(500).optional().default(''),
  planificacionId: z.number().int().positive().nullable().optional(),
});

// Hábitos
export const createHabitoSchema = z.object({
  nombre: z.string().trim().min(2, 'El nombre del hábito es obligatorio.').max(140),
  descripcion: z.string().trim().max(600).optional().default(''),
  duracionObjetivoDias: z.coerce.number().int().min(7).max(365).default(30),
  fechaInicio: dateIsoSchema,
  frecuenciaTipo: z.enum(['diaria', 'dias_semana', 'semanal']).default('diaria'),
  diasSemana: z.array(z.number().int().min(0).max(6)).default([0, 1, 2, 3, 4, 5, 6]),
  horaSugerida: timeHmSchema.nullable().optional(),
  duracionMinutos: z.coerce.number().int().min(5).max(360).default(30),
  tipoEsfuerzo: tipoEsfuerzoSchema.default('ligero'),
  intensidad: intensidadSchema.default('media'),
  mantenerEnTareas: z.boolean().default(true),
});

export const updateHabitoSchema = z
  .object({
    nombre: z.string().trim().min(2).max(140).optional(),
    descripcion: z.string().trim().max(600).optional(),
    duracionObjetivoDias: z.coerce.number().int().min(7).max(365).optional(),
    frecuenciaTipo: z.enum(['diaria', 'dias_semana', 'semanal']).optional(),
    diasSemana: z.array(z.number().int().min(0).max(6)).optional(),
    horaSugerida: timeHmSchema.nullable().optional(),
    duracionMinutos: z.coerce.number().int().min(5).max(360).optional(),
    tipoEsfuerzo: tipoEsfuerzoSchema.optional(),
    intensidad: intensidadSchema.optional(),
    estado: z.enum(['activo', 'logrado', 'pausado']).optional(),
    mantenerEnTareas: z.boolean().optional(),
    activo: z.boolean().optional(),
  })
  .strict();

export const upsertRegistroHabitoSchema = z.object({
  fecha: dateIsoSchema,
  estado: estadoHabitoRegistroSchema,
  nota: z.string().trim().max(400).optional(),
});

export const lograrHabitoSchema = z.object({
  mantenerEnTareas: z.boolean().default(true),
  forzar: z.boolean().default(false),
});

// Fechas Importantes
export const createFechaImportanteSchema = z.object({
  titulo: z.string().trim().min(2, 'El título es obligatorio.').max(160),
  descripcion: z.string().trim().max(600).optional().default(''),
  fecha: dateIsoSchema,
  categoria: categoriaFechaSchema.default('personal'),
  recurrenteAnual: z.boolean().default(false),
  diasAnticipacion: z.coerce.number().int().min(1).max(90).default(30),
});

export const updateFechaImportanteSchema = z
  .object({
    titulo: z.string().trim().min(2).max(160).optional(),
    descripcion: z.string().trim().max(600).optional(),
    fecha: dateIsoSchema.optional(),
    categoria: categoriaFechaSchema.optional(),
    recurrenteAnual: z.boolean().optional(),
    diasAnticipacion: z.coerce.number().int().min(1).max(90).optional(),
    activo: z.boolean().optional(),
  })
  .strict();

// Citas Bíblicas CRUD
export const createCitaSchema = z.object({
  referencia: z.string().trim().min(2, 'La referencia es obligatoria.').max(120),
  texto: z.string().trim().min(5, 'El texto es obligatorio.').max(1000),
  tematica: tematicaCitaSchema.default('animo'),
});

export const updateCitaSchema = z
  .object({
    referencia: z.string().trim().min(2).max(120).optional(),
    texto: z.string().trim().min(5).max(1000).optional(),
    tematica: tematicaCitaSchema.optional(),
  })
  .strict();

// Prioridades CRUD
export const createPrioridadSchema = z.object({
  titulo: z.string().trim().min(2, 'El título es obligatorio.').max(180),
  descripcion: z.string().trim().max(800).optional().default(''),
  nivel: z.enum(['alta', 'media', 'baja']).default('alta'),
  fechaObjetivo: dateIsoSchema.nullable().optional(),
  orden: z.coerce.number().int().min(0).optional(),
});

export const updatePrioridadSchema = z
  .object({
    titulo: z.string().trim().min(2).max(180).optional(),
    descripcion: z.string().trim().max(800).optional(),
    nivel: z.enum(['alta', 'media', 'baja']).optional(),
    orden: z.coerce.number().int().min(0).optional(),
    fechaObjetivo: dateIsoSchema.nullable().optional(),
    estado: z.enum(['pendiente', 'en_progreso', 'completada']).optional(),
    activo: z.boolean().optional(),
  })
  .strict();

// Reflexiones diarias (módulo independiente)
export const createReflexionSchema = z.object({
  fecha: dateIsoSchema,
  hora: timeHmSchema.optional().or(z.literal('')),
  titulo: z.string().trim().min(2, 'El título de la reflexión es obligatorio.').max(180),
  contenido: z.string().trim().min(2, 'Escribí el contenido de tu reflexión.').max(10000),
});

export const updateReflexionSchema = z
  .object({
    fecha: dateIsoSchema.optional(),
    hora: timeHmSchema.optional().or(z.literal('')),
    titulo: z.string().trim().min(2).max(180).optional(),
    contenido: z.string().trim().min(2).max(10000).optional(),
    activo: z.boolean().optional(),
  })
  .strict();
