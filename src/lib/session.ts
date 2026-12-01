import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { usuarios } from '@/db/schema';
import { ApiError } from './errors';
import { safeJsonParse } from './utils';
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from './session-token';

export interface SessionUser {
  id: number;
  email: string;
  nombre: string;
  rol: 'admin' | 'usuario';
  aliasPdf: string[];
  preferenciasAlertas: {
    diasRefuerzo: number[];
    pushHabilitado: boolean;
  };
  activo: boolean;
}

export function mapUsuarioToPublic(row: typeof usuarios.$inferSelect): SessionUser {
  return {
    id: row.id,
    email: row.email,
    nombre: row.nombre,
    rol: row.rol,
    aliasPdf: safeJsonParse<string[]>(row.aliasPdf, []),
    preferenciasAlertas: safeJsonParse<{ diasRefuerzo: number[]; pushHabilitado: boolean }>(
      row.preferenciasAlertas,
      { diasRefuerzo: [7, 1], pushHabilitado: false }
    ),
    activo: row.activo,
  };
}

export async function setSessionCookie(user: Pick<SessionUser, 'id' | 'rol'>): Promise<void> {
  const token = await signSessionToken({ userId: user.id, rol: user.rol });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

/**
 * Barrera 2 (Sección 10.4): Resuelve el usuario autenticado contra la BD verificando activo === true y rol actual.
 */
export async function getCurrentSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(raw);
  if (!payload) return null;

  const [row] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, payload.userId))
    .limit(1);

  if (!row || !row.activo) return null;
  return mapUsuarioToPublic(row);
}

export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getCurrentSessionUser();
  if (!user) {
    throw new ApiError(401, 'NO_AUTENTICADO', 'Debés iniciar sesión para continuar.');
  }
  return user;
}
