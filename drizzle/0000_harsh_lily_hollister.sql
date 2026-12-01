CREATE TABLE `bloques_laborales` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`planificacion_id` integer NOT NULL,
	`usuario_id` integer NOT NULL,
	`fecha` text NOT NULL,
	`hora_inicio` text NOT NULL,
	`hora_fin` text NOT NULL,
	`descripcion` text DEFAULT 'Jornada laboral' NOT NULL,
	`origen_ia` integer DEFAULT false NOT NULL,
	`confianza_ia` real,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`planificacion_id`) REFERENCES `planificaciones_semanales`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_bloques_planificacion` ON `bloques_laborales` (`planificacion_id`);--> statement-breakpoint
CREATE INDEX `idx_bloques_usuario_fecha` ON `bloques_laborales` (`usuario_id`,`fecha`);--> statement-breakpoint
CREATE TABLE `citas_biblicas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`texto` text NOT NULL,
	`referencia` text NOT NULL,
	`tematica` text NOT NULL,
	`orden_rotacion` integer NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `citas_biblicas_orden_rotacion_unique` ON `citas_biblicas` (`orden_rotacion`);--> statement-breakpoint
CREATE TABLE `citas_favoritas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`cita_id` integer NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`cita_id`) REFERENCES `citas_biblicas`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_citas_favoritas_usuario_cita` ON `citas_favoritas` (`usuario_id`,`cita_id`);--> statement-breakpoint
CREATE TABLE `fechas_importantes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`titulo` text NOT NULL,
	`descripcion` text DEFAULT '' NOT NULL,
	`fecha` text NOT NULL,
	`categoria` text DEFAULT 'personal' NOT NULL,
	`recurrente_anual` integer DEFAULT false NOT NULL,
	`dias_anticipacion` integer DEFAULT 30 NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_fechas_usuario_fecha` ON `fechas_importantes` (`usuario_id`,`fecha`);--> statement-breakpoint
CREATE TABLE `habitos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`nombre` text NOT NULL,
	`descripcion` text DEFAULT '' NOT NULL,
	`duracion_objetivo_dias` integer DEFAULT 30 NOT NULL,
	`fecha_inicio` text NOT NULL,
	`frecuencia_tipo` text DEFAULT 'diaria' NOT NULL,
	`dias_semana` text DEFAULT '[0,1,2,3,4,5,6]' NOT NULL,
	`hora_sugerida` text,
	`duracion_minutos` integer DEFAULT 30 NOT NULL,
	`tipo_esfuerzo` text DEFAULT 'ligero' NOT NULL,
	`intensidad` text DEFAULT 'media' NOT NULL,
	`estado` text DEFAULT 'activo' NOT NULL,
	`fecha_logro` text,
	`porcentaje_logro` real,
	`mantener_en_tareas` integer DEFAULT true NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_habitos_usuario_estado` ON `habitos` (`usuario_id`,`estado`);--> statement-breakpoint
CREATE TABLE `notificaciones` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`fecha_importante_id` integer,
	`clave_idempotencia` text NOT NULL,
	`tipo` text DEFAULT 'alerta_30_dias' NOT NULL,
	`titulo` text NOT NULL,
	`mensaje` text NOT NULL,
	`fecha_evento` text NOT NULL,
	`dias_restantes` integer DEFAULT 0 NOT NULL,
	`leida` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`fecha_importante_id`) REFERENCES `fechas_importantes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `notificaciones_clave_idempotencia_unique` ON `notificaciones` (`clave_idempotencia`);--> statement-breakpoint
CREATE INDEX `idx_notificaciones_usuario_leida` ON `notificaciones` (`usuario_id`,`leida`);--> statement-breakpoint
CREATE TABLE `planificaciones_semanales` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`anio` integer NOT NULL,
	`mes` integer NOT NULL,
	`semana_inicio` text NOT NULL,
	`semana_fin` text NOT NULL,
	`estado` text DEFAULT 'borrador' NOT NULL,
	`origen_pdf_nombre` text,
	`observaciones` text DEFAULT '',
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_planificaciones_usuario_semana` ON `planificaciones_semanales` (`usuario_id`,`semana_inicio`);--> statement-breakpoint
CREATE INDEX `idx_planificaciones_usuario_mes` ON `planificaciones_semanales` (`usuario_id`,`anio`,`mes`);--> statement-breakpoint
CREATE TABLE `registros_animo` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`planificacion_id` integer,
	`fecha` text NOT NULL,
	`animo` text NOT NULL,
	`nota` text DEFAULT '',
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`planificacion_id`) REFERENCES `planificaciones_semanales`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_registros_animo_usuario_fecha` ON `registros_animo` (`usuario_id`,`fecha`);--> statement-breakpoint
CREATE TABLE `registros_habitos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`habito_id` integer NOT NULL,
	`usuario_id` integer NOT NULL,
	`fecha` text NOT NULL,
	`estado` text NOT NULL,
	`nota` text,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`habito_id`) REFERENCES `habitos`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_registros_habitos_habito_fecha` ON `registros_habitos` (`habito_id`,`fecha`);--> statement-breakpoint
CREATE INDEX `idx_registros_habitos_usuario_fecha` ON `registros_habitos` (`usuario_id`,`fecha`);--> statement-breakpoint
CREATE TABLE `tareas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`planificacion_id` integer,
	`tarea_padre_id` integer,
	`habito_id` integer,
	`titulo` text NOT NULL,
	`descripcion` text DEFAULT '' NOT NULL,
	`fecha` text NOT NULL,
	`hora_inicio` text,
	`duracion_minutos` integer DEFAULT 30 NOT NULL,
	`tipo_esfuerzo` text DEFAULT 'mental' NOT NULL,
	`intensidad` text DEFAULT 'media' NOT NULL,
	`descanso_recomendado_min` integer DEFAULT 15 NOT NULL,
	`sugerencia_descanso` text DEFAULT 'Desconexión corta de 15 min antes de la próxima tarea.' NOT NULL,
	`es_recurrente` integer DEFAULT false NOT NULL,
	`regla_recurrencia` text,
	`serie_recurrencia_id` text,
	`estado` text DEFAULT 'pendiente' NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`planificacion_id`) REFERENCES `planificaciones_semanales`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`habito_id`) REFERENCES `habitos`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_tareas_usuario_fecha` ON `tareas` (`usuario_id`,`fecha`);--> statement-breakpoint
CREATE INDEX `idx_tareas_padre` ON `tareas` (`tarea_padre_id`);--> statement-breakpoint
CREATE INDEX `idx_tareas_habito_fecha` ON `tareas` (`habito_id`,`fecha`);--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`nombre` text NOT NULL,
	`alias_pdf` text DEFAULT '[]' NOT NULL,
	`password_hash` text NOT NULL,
	`rol` text DEFAULT 'usuario' NOT NULL,
	`preferencias_alertas` text DEFAULT '{"diasRefuerzo":[7,1],"pushHabilitado":false}' NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuarios_email_unique` ON `usuarios` (`email`);