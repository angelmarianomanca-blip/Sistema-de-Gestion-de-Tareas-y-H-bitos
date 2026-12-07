import 'dotenv/config';
import { migrate } from 'drizzle-orm/libsql/migrator';
import path from 'node:path';
import fs from 'node:fs';
import { getRawClient, db } from './index';

export async function runMigrations() {
  const migrationsFolder = path.resolve(process.cwd(), 'drizzle');
  if (fs.existsSync(path.join(migrationsFolder, 'meta', '_journal.json'))) {
    await migrate(db, { migrationsFolder });
    return;
  }

  // Fallback idempotente si se ejecuta antes de `drizzle-kit generate`
  const client = getRawClient();
  const statements = [
    `PRAGMA foreign_keys = ON;`,
    `CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      nombre TEXT NOT NULL,
      alias_pdf TEXT NOT NULL DEFAULT '[]',
      password_hash TEXT NOT NULL,
      rol TEXT NOT NULL DEFAULT 'usuario',
      preferencias_alertas TEXT NOT NULL DEFAULT '{"diasRefuerzo":[7,1],"pushHabilitado":false}',
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE TABLE IF NOT EXISTS planificaciones_semanales (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      anio INTEGER NOT NULL,
      mes INTEGER NOT NULL,
      semana_inicio TEXT NOT NULL,
      semana_fin TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'borrador',
      origen_pdf_nombre TEXT,
      observaciones TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS uq_planificaciones_usuario_semana ON planificaciones_semanales(usuario_id, semana_inicio);`,
    `CREATE INDEX IF NOT EXISTS idx_planificaciones_usuario_mes ON planificaciones_semanales(usuario_id, anio, mes);`,
    `CREATE TABLE IF NOT EXISTS bloques_laborales (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      planificacion_id INTEGER NOT NULL REFERENCES planificaciones_semanales(id) ON DELETE CASCADE,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      fecha TEXT NOT NULL,
      hora_inicio TEXT NOT NULL,
      hora_fin TEXT NOT NULL,
      descripcion TEXT NOT NULL DEFAULT 'Jornada laboral',
      origen_ia INTEGER NOT NULL DEFAULT 0,
      confianza_ia REAL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE INDEX IF NOT EXISTS idx_bloques_planificacion ON bloques_laborales(planificacion_id);`,
    `CREATE INDEX IF NOT EXISTS idx_bloques_usuario_fecha ON bloques_laborales(usuario_id, fecha);`,
    `CREATE TABLE IF NOT EXISTS habitos (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      nombre TEXT NOT NULL,
      descripcion TEXT NOT NULL DEFAULT '',
      duracion_objetivo_dias INTEGER NOT NULL DEFAULT 30,
      fecha_inicio TEXT NOT NULL,
      frecuencia_tipo TEXT NOT NULL DEFAULT 'diaria',
      dias_semana TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
      hora_sugerida TEXT,
      duracion_minutos INTEGER NOT NULL DEFAULT 30,
      tipo_esfuerzo TEXT NOT NULL DEFAULT 'ligero',
      intensidad TEXT NOT NULL DEFAULT 'media',
      estado TEXT NOT NULL DEFAULT 'activo',
      fecha_logro TEXT,
      porcentaje_logro REAL,
      mantener_en_tareas INTEGER NOT NULL DEFAULT 1,
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE INDEX IF NOT EXISTS idx_habitos_usuario_estado ON habitos(usuario_id, estado);`,
    `CREATE TABLE IF NOT EXISTS registros_habitos (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      habito_id INTEGER NOT NULL REFERENCES habitos(id) ON DELETE CASCADE,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      fecha TEXT NOT NULL,
      estado TEXT NOT NULL,
      nota TEXT,
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS uq_registros_habitos_habito_fecha ON registros_habitos(habito_id, fecha);`,
    `CREATE INDEX IF NOT EXISTS idx_registros_habitos_usuario_fecha ON registros_habitos(usuario_id, fecha);`,
    `CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      planificacion_id INTEGER REFERENCES planificaciones_semanales(id) ON DELETE SET NULL,
      tarea_padre_id INTEGER,
      habito_id INTEGER REFERENCES habitos(id) ON DELETE SET NULL,
      titulo TEXT NOT NULL,
      descripcion TEXT NOT NULL DEFAULT '',
      fecha TEXT NOT NULL,
      hora_inicio TEXT,
      duracion_minutos INTEGER NOT NULL DEFAULT 30,
      tipo_esfuerzo TEXT NOT NULL DEFAULT 'mental',
      intensidad TEXT NOT NULL DEFAULT 'media',
      descanso_recomendado_min INTEGER NOT NULL DEFAULT 15,
      sugerencia_descanso TEXT NOT NULL DEFAULT 'Desconexión corta de 15 min antes de la próxima tarea.',
      es_recurrente INTEGER NOT NULL DEFAULT 0,
      regla_recurrencia TEXT,
      serie_recurrencia_id TEXT,
      estado TEXT NOT NULL DEFAULT 'pendiente',
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE INDEX IF NOT EXISTS idx_tareas_usuario_fecha ON tareas(usuario_id, fecha);`,
    `CREATE INDEX IF NOT EXISTS idx_tareas_padre ON tareas(tarea_padre_id);`,
    `CREATE INDEX IF NOT EXISTS idx_tareas_habito_fecha ON tareas(habito_id, fecha);`,
    `CREATE TABLE IF NOT EXISTS registros_animo (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      planificacion_id INTEGER REFERENCES planificaciones_semanales(id) ON DELETE SET NULL,
      fecha TEXT NOT NULL,
      animo TEXT NOT NULL,
      nota TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS uq_registros_animo_usuario_fecha ON registros_animo(usuario_id, fecha);`,
    `CREATE TABLE IF NOT EXISTS fechas_importantes (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      titulo TEXT NOT NULL,
      descripcion TEXT NOT NULL DEFAULT '',
      fecha TEXT NOT NULL,
      categoria TEXT NOT NULL DEFAULT 'personal',
      recurrente_anual INTEGER NOT NULL DEFAULT 0,
      dias_anticipacion INTEGER NOT NULL DEFAULT 30,
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE INDEX IF NOT EXISTS idx_fechas_usuario_fecha ON fechas_importantes(usuario_id, fecha);`,
    `CREATE TABLE IF NOT EXISTS notificaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      fecha_importante_id INTEGER REFERENCES fechas_importantes(id) ON DELETE CASCADE,
      clave_idempotencia TEXT NOT NULL UNIQUE,
      tipo TEXT NOT NULL DEFAULT 'alerta_30_dias',
      titulo TEXT NOT NULL,
      mensaje TEXT NOT NULL,
      fecha_evento TEXT NOT NULL,
      dias_restantes INTEGER NOT NULL DEFAULT 0,
      leida INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario_leida ON notificaciones(usuario_id, leida);`,
    `CREATE TABLE IF NOT EXISTS citas_biblicas (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      texto TEXT NOT NULL,
      referencia TEXT NOT NULL,
      tematica TEXT NOT NULL,
      orden_rotacion INTEGER NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE TABLE IF NOT EXISTS citas_favoritas (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      cita_id INTEGER NOT NULL REFERENCES citas_biblicas(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS uq_citas_favoritas_usuario_cita ON citas_favoritas(usuario_id, cita_id);`,
    `CREATE TABLE IF NOT EXISTS prioridades (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      titulo TEXT NOT NULL,
      descripcion TEXT NOT NULL DEFAULT '',
      nivel TEXT NOT NULL DEFAULT 'alta',
      orden INTEGER NOT NULL DEFAULT 0,
      fecha_objetivo TEXT,
      estado TEXT NOT NULL DEFAULT 'pendiente',
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE INDEX IF NOT EXISTS idx_prioridades_usuario_estado ON prioridades(usuario_id, estado);`,
    `CREATE TABLE IF NOT EXISTS reflexiones (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      fecha TEXT NOT NULL,
      hora TEXT NOT NULL DEFAULT '',
      titulo TEXT NOT NULL,
      contenido TEXT NOT NULL,
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );`,
    `CREATE INDEX IF NOT EXISTS idx_reflexiones_usuario_fecha ON reflexiones(usuario_id, fecha);`,
  ];

  for (const sqlStmt of statements) {
    await client.execute(sqlStmt);
  }
}

const isDirect =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('migrate.ts');

if (isDirect) {
  runMigrations()
    .then(() => {
      console.log('✅ Migraciones aplicadas correctamente.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Error aplicando migraciones:', err);
      process.exit(1);
    });
}
