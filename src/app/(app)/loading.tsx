import { LoadingState, Stack } from '@/components/ui-primitives';

export default function AppLoading() {
  return (
    <Stack className="max-w-6xl mx-auto py-8">
      <LoadingState rows={5} />
    </Stack>
  );
}
