CREATE TABLE `prioridades` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`titulo` text NOT NULL,
	`descripcion` text DEFAULT '' NOT NULL,
	`nivel` text DEFAULT 'alta' NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`fecha_objetivo` text,
	`estado` text DEFAULT 'pendiente' NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_prioridades_usuario_estado` ON `prioridades` (`usuario_id`,`estado`);