import { TareasListClient } from '@/components/tareas/TareasListClient';
import { requireSessionUser } from '@/lib/session';
import { listarTareas } from '@/services/tareas.service';

export const dynamic = 'force-dynamic';

export default async function TareasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; soloHabitos?: string; page?: string }>;
}) {
  const user = await requireSessionUser();
  const sp = await searchParams;
  const page = Number(sp.page || '1') || 1;
  const q = sp.q || '';
  const soloHabitos = sp.soloHabitos === 'true';

  const result = await listarTareas(user, {
    q: q || undefined,
    soloHabitos: soloHabitos || undefined,
    page,
    pageSize: 20,
  });

  return (
    <TareasListClient
      initialData={result.data}
      initialTotal={result.total}
      initialPage={result.page}
      pageSize={result.pageSize}
      initialQ={q}
      initialSoloHabitos={soloHabitos}
    />
  );
}
