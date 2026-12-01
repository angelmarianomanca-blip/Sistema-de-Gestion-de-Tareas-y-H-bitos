import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { usuarios } from '@/db/schema';
import { ApiError, parseOrThrow } from '@/lib/errors';
import { mapUsuarioToPublic, type SessionUser } from '@/lib/session';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  updatePerfilSchema,
} from '@/schemas/auth.schema';

const BCRYPT_ROUNDS = 10;

/**
 * Implementa RF-US1 y Regla 9: Autenticación por email y contraseña con bcryptjs.
 * Devuelve el mismo error 401 si no existe, la clave no coincide o está desactivado.
 */
export async function loginUsuario(input: unknown): Promise<SessionUser> {
  const data = parseOrThrow(loginSchema, input);
  const emailNorm = data.email.toLowerCase();

  const [row] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, emailNorm))
    .limit(1);

  if (!row || !row.activo) {
    throw new ApiError(401, 'CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos.');
  }

  const valid = await bcrypt.compare(data.password, row.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos.');
  }

  return mapUsuarioToPublic(row);
}

/**
 * Implementa registro de nueva cuenta de usuario estándar (rol: 'usuario').
 */
export async function registrarUsuarioPublico(input: unknown): Promise<SessionUser> {
  const data = parseOrThrow(registerSchema, input);
  const emailNorm = data.email.toLowerCase();

  const [existing] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.email, emailNorm))
    .limit(1);

  if (existing) {
    throw new ApiError(409, 'EMAIL_DUPLICADO', 'Ya existe una cuenta registrada con ese correo.');
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  const [created] = await db
    .insert(usuarios)
    .values({
      email: emailNorm,
      nombre: data.nombre,
      aliasPdf: JSON.stringify([data.nombre]),
      passwordHash,
      rol: 'usuario',
      activo: true,
    })
    .returning();

  return mapUsuarioToPublic(created);
}

/**
 * Solicitud de recuperación de contraseña (no filtra si el correo existe).
 */
export async function solicitarRecuperacionPassword(input: unknown): Promise<{ enviado: boolean; mensaje: string }> {
  parseOrThrow(forgotPasswordSchema, input);
  return {
    enviado: true,
    mensaje:
      'Si el correo está registrado en SIGTH, recibirás instrucciones para restablecer tu acceso. También podés solicitar un restablecimiento temporal al administrador.',
  };
}

/**
 * Implementa RF-US5 y Regla 9: Cambio de contraseña validando contraseña actual.
 */
export async function cambiarPasswordPropia(
  usuarioActual: SessionUser,
  input: unknown
): Promise<{ actualizado: boolean }> {
  const data = parseOrThrow(changePasswordSchema, input);

  const [row] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, usuarioActual.id))
    .limit(1);

  if (!row || !row.activo) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  const ok = await bcrypt.compare(data.passwordActual, row.passwordHash);
  if (!ok) {
    throw new ApiError(
      422,
      'CONTRASENA_ACTUAL_INCORRECTA',
      'La contraseña actual es incorrecta.',
      [{ campo: 'passwordActual', mensaje: 'No coincide con tu contraseña actual.' }]
    );
  }

  const newHash = await bcrypt.hash(data.passwordNueva, BCRYPT_ROUNDS);
  await db
    .update(usuarios)
    .set({
      passwordHash: newHash,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(usuarios.id, usuarioActual.id));

  return { actualizado: true };
}

/**
 * Implementa RF-US5 y RF-PL1: Edición de perfil propio (nombre, aliasPdf, preferenciasAlertas).
 */
export async function actualizarPerfilPropio(
  usuarioActual: SessionUser,
  input: unknown
): Promise<SessionUser> {
  const data = parseOrThrow(updatePerfilSchema, input);

  const updates: Partial<typeof usuarios.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (data.nombre !== undefined) updates.nombre = data.nombre;
  if (data.aliasPdf !== undefined) updates.aliasPdf = JSON.stringify(data.aliasPdf);
  if (data.preferenciasAlertas !== undefined) {
    updates.preferenciasAlertas = JSON.stringify(data.preferenciasAlertas);
  }

  const [updated] = await db
    .update(usuarios)
    .set(updates)
    .where(eq(usuarios.id, usuarioActual.id))
    .returning();

  if (!updated) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  return mapUsuarioToPublic(updated);
}
