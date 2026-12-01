'use server';

import { revalidatePath } from 'next/cache';
import { runAction } from '@/lib/action-handler';
import { registrarAnimo } from '@/services/animo.service';
import { toggleCitaFavorita } from '@/services/citas.service';
import { registrarDiaHabito } from '@/services/habitos.service';
import { cambiarEstadoTarea } from '@/services/tareas.service';

export async function toggleEstadoTareaAction(
  tareaId: number,
  estado: 'pendiente' | 'completada' | 'a_medias' | 'incompleta'
) {
  const res = await runAction((user) =>
    cambiarEstadoTarea(user, tareaId, { estado })
  );
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/tareas');
    revalidatePath('/habitos');
    revalidatePath('/planificacion');
  }
  return res;
}

export async function toggleDiaHabitoAction(
  habitoId: number,
  fecha: string,
  estado: 'completada' | 'a_medias' | 'incompleta'
) {
  const res = await runAction((user) =>
    registrarDiaHabito(user, habitoId, { fecha, estado })
  );
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/habitos');
    revalidatePath('/tareas');
  }
  return res;
}

export async function registrarAnimoAction(
  fecha: string,
  animo: 'excelente' | 'bien' | 'neutral' | 'cansado' | 'estresado' | 'bajo',
  nota = ''
) {
  const res = await runAction((user) =>
    registrarAnimo(user, { fecha, animo, nota })
  );
  if (res.ok) {
    revalidatePath('/');
    revalidatePath('/planificacion');
  }
  return res;
}

export async function toggleCitaFavoritaAction(citaId: number) {
  const res = await runAction((user) => toggleCitaFavorita(user, citaId));
  if (res.ok) {
    revalidatePath('/');
  }
  return res;
}
