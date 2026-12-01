import { notFound } from 'next/navigation';
import { TareaDetailClient } from '@/components/tareas/TareaDetailClient';
import { ApiError } from '@/lib/errors';
import { requireSessionUser } from '@/lib/session';
import { obtenerTareaPorId } from '@/services/tareas.service';

export const dynamic = 'force-dynamic';

export default async function TareaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireSessionUser();
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();

  try {
    const tarea = await obtenerTareaPorId(user, numId);
    return <TareaDetailClient initialTarea={tarea} />;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
}
