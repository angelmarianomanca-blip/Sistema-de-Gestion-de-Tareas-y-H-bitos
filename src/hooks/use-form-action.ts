'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import type { ZodType } from 'zod';

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: { campo: string; mensaje: string }[];
  };
}

/**
 * Hook común de formularios (Sección 10.5): validación Zod previa + errores del servidor por campo + loading + toast.
 */
export function useFormAction<TInput, TResponse = unknown>(options?: {
  schema?: ZodType<TInput>;
  onSuccess?: (data: TResponse) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const clearErrors = useCallback(() => {
    setFieldErrors({});
    setGeneralError(null);
  }, []);

  const execute = useCallback(
    async (
      url: string,
      method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
      payload?: unknown,
      successMessage?: string
    ): Promise<TResponse | null> => {
      setFieldErrors({});
      setGeneralError(null);

      if (options?.schema && payload !== undefined) {
        const parsed = options.schema.safeParse(payload);
        if (!parsed.success) {
          const map: Record<string, string> = {};
          for (const issue of parsed.error.issues) {
            const key = issue.path.join('.') || 'general';
            if (!map[key]) map[key] = issue.message;
          }
          setFieldErrors(map);
          toast.error('Revisá los campos marcados.');
          return null;
        }
      }

      setLoading(true);
      try {
        const res = await fetch(url, {
          method,
          headers: payload !== undefined ? { 'Content-Type': 'application/json' } : undefined,
          body: payload !== undefined ? JSON.stringify(payload) : undefined,
        });
        const data = (await res.json().catch(() => ({}))) as ApiErrorPayload & TResponse;

        if (!res.ok) {
          const msg = data?.error?.message || 'No se pudo completar la operación.';
          if (data?.error?.details) {
            const map: Record<string, string> = {};
            for (const d of data.error.details) map[d.campo] = d.mensaje;
            setFieldErrors(map);
          }
          setGeneralError(msg);
          toast.error(msg);
          return null;
        }

        if (successMessage) toast.success(successMessage);
        options?.onSuccess?.(data as TResponse);
        return data as TResponse;
      } catch {
        const msg = 'Error de conexión con el servidor.';
        setGeneralError(msg);
        toast.error(msg);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [options]
  );

  return { loading, fieldErrors, generalError, clearErrors, execute };
}
