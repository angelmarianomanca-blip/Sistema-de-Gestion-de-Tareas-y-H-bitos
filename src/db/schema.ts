import {
  sqliteTable,
  integer,
  text,
  real,
  uniqueIndex,
  index,
} from 'drizzle-orm/sqlite-core';
import { relations, sql } from 'drizzle-orm';

// 1. USUARIOS (RF-US1 a RF-US5)
export const usuarios = sqliteTable('usuarios', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  nombre: text('nombre').notNull(),
  aliasPdf: text('alias_pdf').notNull().default('[]'), // JSON string[]
  passwordHash: text('password_hash').notNull(),
  rol: text('rol', { enum: ['admin', 'usuario'] }).notNull().default('usuario'),
  preferenciasAlertas: text('preferencias_alertas')
    .notNull()
    .default('{"diasRefuerzo":[7,1],"pushHabilitado":false}'),
  activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// 2. PLANIFICACIONES SEMANALES (RF-PL1 a RF-PL7)
export const planificacionesSemanales = sqliteTable(
  'planificaciones_semanales',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    anio: integer('anio').notNull(),
    mes: integer('mes').notNull(),
    semanaInicio: text('semana_inicio').notNull(), // AAAA-MM-DD (lunes)
    semanaFin: text('semana_fin').notNull(), // AAAA-MM-DD (domingo)
    estado: text('estado', { enum: ['borrador', 'aceptada'] })
      .notNull()
      .default('borrador'),
    origenPdfNombre: text('origen_pdf_nombre'),
    observaciones: text('observaciones').default(''),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    uniqueIndex('uq_planificaciones_usuario_semana').on(
      table.usuarioId,
      table.semanaInicio
    ),
    index('idx_planificaciones_usuario_mes').on(
      table.usuarioId,
      table.anio,
      table.mes
    ),
  ]
);

// 3. BLOQUES LABORALES (RF-PL1, RF-PL3, RF-TA7)
export const bloquesLaborales = sqliteTable(
  'bloques_laborales',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    planificacionId: integer('planificacion_id')
      .notNull()
      .references(() => planificacionesSemanales.id, { onDelete: 'cascade' }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    fecha: text('fecha').notNull(), // AAAA-MM-DD
    horaInicio: text('hora_inicio').notNull(), // HH:mm
    horaFin: text('hora_fin').notNull(), // HH:mm
    descripcion: text('descripcion').notNull().default('Jornada laboral'),
    origenIa: integer('origen_ia', { mode: 'boolean' }).notNull().default(false),
    confianzaIa: real('confianza_ia'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    index('idx_bloques_planificacion').on(table.planificacionId),
    index('idx_bloques_usuario_fecha').on(table.usuarioId, table.fecha),
  ]
);

// 4. HÁBITOS (RF-HA1 a RF-HA7)
export const habitos = sqliteTable(
  'habitos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    nombre: text('nombre').notNull(),
    descripcion: text('descripcion').notNull().default(''),
    duracionObjetivoDias: integer('duracion_objetivo_dias').notNull().default(30),
    fechaInicio: text('fecha_inicio').notNull(), // AAAA-MM-DD
    frecuenciaTipo: text('frecuencia_tipo', {
      enum: ['diaria', 'dias_semana', 'semanal'],
    })
      .notNull()
      .default('diaria'),
    diasSemana: text('dias_semana').notNull().default('[0,1,2,3,4,5,6]'), // JSON number[]
    horaSugerida: text('hora_sugerida'), // HH:mm nullable
    duracionMinutos: integer('duracion_minutos').notNull().default(30),
    tipoEsfuerzo: text('tipo_esfuerzo', {
      enum: ['fisico', 'mental', 'ligero', 'mixto'],
    })
      .notNull()
      .default('ligero'),
    intensidad: text('intensidad', { enum: ['baja', 'media', 'alta'] })
      .notNull()
      .default('media'),
    estado: text('estado', { enum: ['activo', 'logrado', 'pausado'] })
      .notNull()
      .default('activo'),
    fechaLogro: text('fecha_logro'),
    porcentajeLogro: real('porcentaje_logro'),
    mantenerEnTareas: integer('mantener_en_tareas', { mode: 'boolean' })
      .notNull()
      .default(true),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [index('idx_habitos_usuario_estado').on(table.usuarioId, table.estado)]
);

// 5. REGISTROS DE HÁBITOS (Fuente única de verdad Regla 1 / RF-HA2, RF-HA4)
export const registrosHabitos = sqliteTable(
  'registros_habitos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitoId: integer('habito_id')
      .notNull()
      .references(() => habitos.id, { onDelete: 'cascade' }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    fecha: text('fecha').notNull(), // AAAA-MM-DD
    estado: text('estado', {
      enum: ['completada', 'a_medias', 'incompleta'],
    }).notNull(),
    nota: text('nota'),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    uniqueIndex('uq_registros_habitos_habito_fecha').on(
      table.habitoId,
      table.fecha
    ),
    index('idx_registros_habitos_usuario_fecha').on(table.usuarioId, table.fecha),
  ]
);

// 6. TAREAS (RF-TA1 a RF-TA7, RF-HA3, RF-HA4)
export const tareas = sqliteTable(
  'tareas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    planificacionId: integer('planificacion_id').references(
      () => planificacionesSemanales.id,
      { onDelete: 'set null' }
    ),
    tareaPadreId: integer('tarea_padre_id'),
    habitoId: integer('habito_id').references(() => habitos.id, {
      onDelete: 'set null',
    }),
    titulo: text('titulo').notNull(),
    descripcion: text('descripcion').notNull().default(''),
    fecha: text('fecha').notNull(), // AAAA-MM-DD
    horaInicio: text('hora_inicio'), // HH:mm nullable
    duracionMinutos: integer('duracion_minutos').notNull().default(30),
    tipoEsfuerzo: text('tipo_esfuerzo', {
      enum: ['fisico', 'mental', 'ligero', 'mixto'],
    })
      .notNull()
      .default('mental'),
    intensidad: text('intensidad', { enum: ['baja', 'media', 'alta'] })
      .notNull()
      .default('media'),
    descansoRecomendadoMin: integer('descanso_recomendado_min')
      .notNull()
      .default(15),
    sugerenciaDescanso: text('sugerencia_descanso')
      .notNull()
      .default('Desconexión corta de 15 min antes de la próxima tarea.'),
    esRecurrente: integer('es_recurrente', { mode: 'boolean' })
      .notNull()
      .default(false),
    reglaRecurrencia: text('regla_recurrencia'), // JSON nullable
    serieRecurrenciaId: text('serie_recurrencia_id'),
    estado: text('estado', {
      enum: ['pendiente', 'completada', 'a_medias', 'incompleta'],
    })
      .notNull()
      .default('pendiente'),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    index('idx_tareas_usuario_fecha').on(table.usuarioId, table.fecha),
    index('idx_tareas_padre').on(table.tareaPadreId),
    index('idx_tareas_habito_fecha').on(table.habitoId, table.fecha),
  ]
);

// 7. REGISTROS DE ÁNIMO (RF-PL6, RF-IN3)
export const registrosAnimo = sqliteTable(
  'registros_animo',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    planificacionId: integer('planificacion_id').references(
      () => planificacionesSemanales.id,
      { onDelete: 'set null' }
    ),
    fecha: text('fecha').notNull(), // AAAA-MM-DD
    animo: text('animo', {
      enum: ['excelente', 'bien', 'neutral', 'cansado', 'estresado', 'bajo'],
    }).notNull(),
    nota: text('nota').default(''),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    uniqueIndex('uq_registros_animo_usuario_fecha').on(
      table.usuarioId,
      table.fecha
    ),
  ]
);

// 8. FECHAS IMPORTANTES (RF-CA1, RF-CA2)
export const fechasImportantes = sqliteTable(
  'fechas_importantes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    titulo: text('titulo').notNull(),
    descripcion: text('descripcion').notNull().default(''),
    fecha: text('fecha').notNull(), // AAAA-MM-DD
    categoria: text('categoria', {
      enum: ['personal', 'salud', 'laboral', 'tramite', 'celebracion', 'otro'],
    })
      .notNull()
      .default('personal'),
    recurrenteAnual: integer('recurrente_anual', { mode: 'boolean' })
      .notNull()
      .default(false),
    diasAnticipacion: integer('dias_anticipacion').notNull().default(30),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [index('idx_fechas_usuario_fecha').on(table.usuarioId, table.fecha)]
);

// 9. NOTIFICACIONES (RF-CA3, RF-CA4, Regla 6)
export const notificaciones = sqliteTable(
  'notificaciones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    fechaImportanteId: integer('fecha_importante_id').references(
      () => fechasImportantes.id,
      { onDelete: 'cascade' }
    ),
    claveIdempotencia: text('clave_idempotencia').notNull().unique(),
    tipo: text('tipo', {
      enum: ['alerta_30_dias', 'refuerzo', 'dependencia', 'sistema'],
    })
      .notNull()
      .default('alerta_30_dias'),
    titulo: text('titulo').notNull(),
    mensaje: text('mensaje').notNull(),
    fechaEvento: text('fecha_evento').notNull(),
    diasRestantes: integer('dias_restantes').notNull().default(0),
    leida: integer('leida', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [index('idx_notificaciones_usuario_leida').on(table.usuarioId, table.leida)]
);

// 10. CITAS BÍBLICAS (RF-IN1, Regla 7)
export const citasBiblicas = sqliteTable('citas_biblicas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  texto: text('texto').notNull(),
  referencia: text('referencia').notNull(),
  tematica: text('tematica', {
    enum: ['prosperidad', 'animo', 'aliento', 'perseverancia', 'fe', 'confianza'],
  }).notNull(),
  ordenRotacion: integer('orden_rotacion').notNull().unique(),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// 11. CITAS FAVORITAS (RF-IN1)
export const citasFavoritas = sqliteTable(
  'citas_favoritas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    citaId: integer('cita_id')
      .notNull()
      .references(() => citasBiblicas.id, { onDelete: 'cascade' }),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    uniqueIndex('uq_citas_favoritas_usuario_cita').on(
      table.usuarioId,
      table.citaId
    ),
  ]
);

// 12. PRIORIDADES (Lista de prioridades personal integrada a Planificación)
export const prioridades = sqliteTable(
  'prioridades',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    titulo: text('titulo').notNull(),
    descripcion: text('descripcion').notNull().default(''),
    nivel: text('nivel', { enum: ['alta', 'media', 'baja'] })
      .notNull()
      .default('alta'),
    orden: integer('orden').notNull().default(0),
    fechaObjetivo: text('fecha_objetivo'), // AAAA-MM-DD nullable
    estado: text('estado', { enum: ['pendiente', 'en_progreso', 'completada'] })
      .notNull()
      .default('pendiente'),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    index('idx_prioridades_usuario_estado').on(table.usuarioId, table.estado),
  ]
);

// 13. REFLEXIONES DIARIAS (Módulo independiente, sin relación con tareas/hábitos/prioridades)
export const reflexiones = sqliteTable(
  'reflexiones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    fecha: text('fecha').notNull(), // AAAA-MM-DD (una fecha puede tener múltiples reflexiones)
    hora: text('hora').notNull().default(''), // HH:mm
    titulo: text('titulo').notNull(),
    contenido: text('contenido').notNull(),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    index('idx_reflexiones_usuario_fecha').on(table.usuarioId, table.fecha),
  ]
);

// RELACIONES DRIZZLE
export const usuariosRelations = relations(usuarios, ({ many }) => ({
  planificaciones: many(planificacionesSemanales),
  bloquesLaborales: many(bloquesLaborales),
  habitos: many(habitos),
  registrosHabitos: many(registrosHabitos),
  tareas: many(tareas),
  registrosAnimo: many(registrosAnimo),
  fechasImportantes: many(fechasImportantes),
  notificaciones: many(notificaciones),
  citasFavoritas: many(citasFavoritas),
}));

export const planificacionesRelations = relations(
  planificacionesSemanales,
  ({ one, many }) => ({
    usuario: one(usuarios, {
      fields: [planificacionesSemanales.usuarioId],
      references: [usuarios.id],
    }),
    bloques: many(bloquesLaborales),
    tareas: many(tareas),
    registrosAnimo: many(registrosAnimo),
  })
);

export const bloquesLaboralesRelations = relations(
  bloquesLaborales,
  ({ one }) => ({
    planificacion: one(planificacionesSemanales, {
      fields: [bloquesLaborales.planificacionId],
      references: [planificacionesSemanales.id],
    }),
    usuario: one(usuarios, {
      fields: [bloquesLaborales.usuarioId],
      references: [usuarios.id],
    }),
  })
);

export const habitosRelations = relations(habitos, ({ one, many }) => ({
  usuario: one(usuarios, {
    fields: [habitos.usuarioId],
    references: [usuarios.id],
  }),
  registros: many(registrosHabitos),
  tareas: many(tareas),
}));

export const registrosHabitosRelations = relations(
  registrosHabitos,
  ({ one }) => ({
    habito: one(habitos, {
      fields: [registrosHabitos.habitoId],
      references: [habitos.id],
    }),
    usuario: one(usuarios, {
      fields: [registrosHabitos.usuarioId],
      references: [usuarios.id],
    }),
  })
);

export const tareasRelations = relations(tareas, ({ one }) => ({
  usuario: one(usuarios, {
    fields: [tareas.usuarioId],
    references: [usuarios.id],
  }),
  planificacion: one(planificacionesSemanales, {
    fields: [tareas.planificacionId],
    references: [planificacionesSemanales.id],
  }),
  habito: one(habitos, {
    fields: [tareas.habitoId],
    references: [habitos.id],
  }),
}));

export const fechasImportantesRelations = relations(
  fechasImportantes,
  ({ one, many }) => ({
    usuario: one(usuarios, {
      fields: [fechasImportantes.usuarioId],
      references: [usuarios.id],
    }),
    notificaciones: many(notificaciones),
  })
);

export const citasBiblicasRelations = relations(citasBiblicas, ({ many }) => ({
  favoritas: many(citasFavoritas),
}));

export const citasFavoritasRelations = relations(citasFavoritas, ({ one }) => ({
  usuario: one(usuarios, {
    fields: [citasFavoritas.usuarioId],
    references: [usuarios.id],
  }),
  cita: one(citasBiblicas, {
    fields: [citasFavoritas.citaId],
    references: [citasBiblicas.id],
  }),
}));
