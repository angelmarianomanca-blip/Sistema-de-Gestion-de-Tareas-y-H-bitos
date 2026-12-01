import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { usuarios } from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import { mapUsuarioToPublic, type SessionUser } from '@/lib/session';
import { createUsuarioSchema, updateUsuarioSchema } from '@/schemas/auth.schema';

const BCRYPT_ROUNDS = 10;

function requireAdmin(usuarioActual: SessionUser) {
  if (usuarioActual.rol !== 'admin') {
    throw new ApiError(403, 'SIN_PERMISO', 'Esta operación es exclusiva para administradores.');
  }
}

export interface UsuarioAdminDTO extends SessionUser {
  createdAt: string;
  updatedAt: string;
  esAdminPrincipal: boolean;
}

function mapAdminDto(row: typeof usuarios.$inferSelect, firstAdminId: number | null): UsuarioAdminDTO {
  return {
    ...mapUsuarioToPublic(row),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    esAdminPrincipal: firstAdminId !== null && row.id === firstAdminId,
  };
}

async function getPrimaryAdminId(): Promise<number | null> {
  const [firstAdmin] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.rol, 'admin'))
    .orderBy(asc(usuarios.id))
    .limit(1);
  return firstAdmin?.id ?? null;
}

/**
 * Implementa RF-US4 y Regla 8: Listado de usuarios (solo admin).
 */
export async function listarUsuarios(usuarioActual: SessionUser): Promise<UsuarioAdminDTO[]> {
  requireAdmin(usuarioActual);
  const primaryId = await getPrimaryAdminId();
  const rows = await db.select().from(usuarios).orderBy(asc(usuarios.id));
  return rows.map((r) => mapAdminDto(r, primaryId));
}

/**
 * Implementa RF-US4: Alta de usuario por administrador.
 */
export async function crearUsuario(
  usuarioActual: SessionUser,
  input: unknown
): Promise<UsuarioAdminDTO> {
  requireAdmin(usuarioActual);
  const data = parseOrThrow(createUsuarioSchema, input);
  const emailNorm = data.email.toLowerCase();

  const [existing] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.email, emailNorm))
    .limit(1);

  if (existing) {
    throw new ApiError(409, 'EMAIL_DUPLICADO', 'Ese correo electrónico ya está registrado.');
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  const aliasPdf = data.aliasPdf && data.aliasPdf.length > 0 ? data.aliasPdf : [data.nombre];

  const [created] = await db
    .insert(usuarios)
    .values({
      email: emailNorm,
      nombre: data.nombre,
      aliasPdf: JSON.stringify(aliasPdf),
      passwordHash,
      rol: data.rol,
      activo: true,
    })
    .returning();

  const primaryId = await getPrimaryAdminId();
  return mapAdminDto(created, primaryId);
}

/**
 * Implementa RF-US4 y Regla 11: Edición y baja lógica de usuario con autoprotección del admin y del admin principal.
 */
export async function actualizarUsuario(
  usuarioActual: SessionUser,
  targetId: number,
  input: unknown
): Promise<UsuarioAdminDTO> {
  requireAdmin(usuarioActual);
  const data = parseOrThrow(updateUsuarioSchema, input);

  const [target] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, targetId))
    .limit(1);

  if (!target) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  const primaryId = await getPrimaryAdminId();

  // Regla 11: Un admin no puede desactivarse ni quitarse su rol admin (ni degradar al admin principal)
  if (
    (targetId === usuarioActual.id || targetId === primaryId) &&
    (data.activo === false || (data.rol !== undefined && data.rol !== 'admin'))
  ) {
    throw new ApiError(
      422,
      'OPERACION_SOBRE_SI_MISMO',
      'No se puede desactivar ni quitar el rol de administrador al usuario titular.'
    );
  }

  if (data.email && data.email.toLowerCase() !== target.email) {
    const [dup] = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(eq(usuarios.email, data.email.toLowerCase()))
      .limit(1);
    if (dup) {
      throw new ApiError(409, 'EMAIL_DUPLICADO', 'Ya existe otro usuario con ese correo.');
    }
  }

  const updates: Partial<typeof usuarios.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (data.nombre !== undefined) updates.nombre = data.nombre;
  if (data.email !== undefined) updates.email = data.email.toLowerCase();
  if (data.rol !== undefined) updates.rol = data.rol;
  if (data.activo !== undefined) updates.activo = data.activo;
  if (data.aliasPdf !== undefined) updates.aliasPdf = JSON.stringify(data.aliasPdf);

  const [updated] = await db
    .update(usuarios)
    .set(updates)
    .where(eq(usuarios.id, targetId))
    .returning();

  return mapAdminDto(updated, primaryId);
}

/**
 * Implementa RF-US5: Restablecimiento de contraseña temporal visible una sola vez.
 */
export async function resetearPasswordUsuario(
  usuarioActual: SessionUser,
  targetId: number
): Promise<{ usuarioId: number; email: string; passwordTemporal: string }> {
  requireAdmin(usuarioActual);

  const [target] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, targetId))
    .limit(1);

  if (!target) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  const passwordTemporal = `SIGTH-${randomPart}!`;
  const passwordHash = await bcrypt.hash(passwordTemporal, BCRYPT_ROUNDS);

  await db
    .update(usuarios)
    .set({ passwordHash, updatedAt: new Date().toISOString() })
    .where(eq(usuarios.id, targetId));

  return {
    usuarioId: target.id,
    email: target.email,
    passwordTemporal,
  };
}

/**
 * Implementa CRUD completo de usuarios (eliminación con protección estricta del admin principal y de sí mismo).
 */
export async function eliminarUsuario(
  usuarioActual: SessionUser,
  targetId: number
): Promise<{ eliminado: boolean; id: number }> {
  requireAdmin(usuarioActual);
  const primaryId = await getPrimaryAdminId();

  if (targetId === usuarioActual.id || targetId === primaryId) {
    throw new ApiError(
      422,
      'OPERACION_SOBRE_SI_MISMO',
      'No se puede eliminar al administrador principal ni a tu propia cuenta.'
    );
  }

  const [target] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.id, targetId))
    .limit(1);

  if (!target) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  await db.delete(usuarios).where(eq(usuarios.id, targetId));
  return { eliminado: true, id: targetId };
}
