import { ZodError } from 'zod';

export type ErrorCode =
  | 'JSON_INVALIDO'
  | 'PDF_INVALIDO'
  | 'NO_AUTENTICADO'
  | 'CREDENCIALES_INVALIDAS'
  | 'SIN_PERMISO'
  | 'NO_ENCONTRADO'
  | 'EMAIL_DUPLICADO'
  | 'SEMANA_DUPLICADA'
  | 'HABITO_YA_LOGRADO'
  | 'VALIDACION'
  | 'DEPENDENCIA_CIRCULAR'
  | 'DURACION_MINIMA_NO_CUMPLIDA'
  | 'CONTRASENA_ACTUAL_INCORRECTA'
  | 'OPERACION_SOBRE_SI_MISMO'
  | 'SERVICIO_IA_NO_DISPONIBLE'
  | 'ERROR_INTERNO';

export interface FieldErrorDetail {
  campo: string;
  mensaje: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details?: FieldErrorDetail[];

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: FieldErrorDetail[]
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function fromZodError(err: ZodError): ApiError {
  const details: FieldErrorDetail[] = err.issues.map((issue) => ({
    campo: issue.path.join('.') || 'general',
    mensaje: issue.message,
  }));
  return new ApiError(422, 'VALIDACION', 'Hay campos con errores.', details);
}

export function parseOrThrow<T>(
  schema: { safeParse: (input: unknown) => { success: true; data: T } | { success: false; error: ZodError } },
  input: unknown
): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw fromZodError(result.error);
  }
  return result.data;
}
