import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { ApiError, fromZodError } from './errors';
import { requireSessionUser, type SessionUser } from './session';

export interface ApiContext<TParams = Record<string, string>> {
  req: NextRequest;
  user: SessionUser;
  params: TParams;
}

export function formatErrorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      },
      { status: err.status }
    );
  }
  if (err instanceof ZodError) {
    const apiErr = fromZodError(err);
    return NextResponse.json(
      {
        error: {
          code: apiErr.code,
          message: apiErr.message,
          details: apiErr.details,
        },
      },
      { status: apiErr.status }
    );
  }
  console.error('[SIGTH API ERROR]', err);
  return NextResponse.json(
    {
      error: {
        code: 'ERROR_INTERNO',
        message: 'Ocurrió un error interno inesperado.',
      },
    },
    { status: 500 }
  );
}

export async function readJsonBody(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, 'JSON_INVALIDO', 'El cuerpo de la solicitud no es JSON válido.');
  }
}

export function parseNumericId(raw: string | undefined, label = 'ID'): number {
  const num = Number(raw);
  if (!raw || !Number.isInteger(num) || num <= 0) {
    throw new ApiError(422, 'VALIDACION', `${label} inválido.`, [
      { campo: 'id', mensaje: `${label} debe ser un entero positivo.` },
    ]);
  }
  return num;
}

/**
 * Envoltorio común para Route Handlers autenticados (Sección 10.3).
 */
export function withAuthApi<TParams extends Record<string, string> = Record<string, string>>(
  handler: (ctx: ApiContext<TParams>) => Promise<NextResponse>
) {
  return async (
    req: NextRequest,
    routeCtx: { params: Promise<TParams> }
  ): Promise<NextResponse> => {
    try {
      const user = await requireSessionUser();
      const params = await routeCtx.params;
      return await handler({ req, user, params });
    } catch (err) {
      return formatErrorResponse(err);
    }
  };
}

/**
 * Envoltorio para Route Handlers públicos (login, register, forgot-password).
 */
export function withPublicApi(
  handler: (req: NextRequest) => Promise<NextResponse>
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    try {
      return await handler(req);
    } catch (err) {
      return formatErrorResponse(err);
    }
  };
}
