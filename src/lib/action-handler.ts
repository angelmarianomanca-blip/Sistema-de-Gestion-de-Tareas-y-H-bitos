import { ZodError } from 'zod';
import { ApiError, fromZodError, type FieldErrorDetail } from './errors';
import { requireSessionUser, type SessionUser } from './session';

export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
        details?: FieldErrorDetail[];
      };
    };

/**
 * Envoltorio estándar para Server Actions (Sección 10.3).
 */
export async function runAction<T>(
  fn: (user: SessionUser) => Promise<T>
): Promise<ActionResult<T>> {
  try {
    const user = await requireSessionUser();
    const data = await fn(user);
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError) {
      return {
        ok: false,
        error: { code: err.code, message: err.message, details: err.details },
      };
    }
    if (err instanceof ZodError) {
      const apiErr = fromZodError(err);
      return {
        ok: false,
        error: { code: apiErr.code, message: apiErr.message, details: apiErr.details },
      };
    }
    console.error('[SIGTH ACTION ERROR]', err);
    return {
      ok: false,
      error: { code: 'ERROR_INTERNO', message: 'Ocurrió un error interno.' },
    };
  }
}
