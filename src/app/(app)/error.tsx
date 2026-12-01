'use client';

import { ErrorState, Stack } from '@/components/ui-primitives';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Stack className="max-w-lg mx-auto py-16">
      <ErrorState
        title="Ocurrió un inconveniente"
        message={error.message || 'No pudimos completar la operación solicitada.'}
        onRetry={reset}
      />
    </Stack>
  );
}
