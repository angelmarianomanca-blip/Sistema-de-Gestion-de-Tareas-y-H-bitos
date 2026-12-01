'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  EmptyState,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import { formatDateAR } from '@/lib/format';

interface HabitoLogradoItem {
  id: number;
  nombre: string;
  descripcion: string;
  fechaInicio: string;
  fechaLogro: string | null;
  duracionObjetivoDias: number;
  diasCumplidos: number;
  porcentajeLogro: number;
  mantenerEnTareas: boolean;
}

export function HabitosLogradosClient({
  initialEstadisticas,
  initialHabitos,
}: {
  initialEstadisticas: {
    totalLogrados: number;
    totalDiasAcumulados: number;
    promedioExito: number;
  };
  initialHabitos: HabitoLogradoItem[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<HabitoLogradoItem | null>(null);
  const [deleting, setDeleting] = useState<HabitoLogradoItem | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSaveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/habitos/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: editing.nombre,
          descripcion: editing.descripcion,
          mantenerEnTareas: editing.mantenerEnTareas,
        }),
      });
      if (res.ok) {
        toast.success('Hábito logrado actualizado');
        setEditing(null);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/habitos/${deleting.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Registro eliminado');
        setDeleting(null);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-reveal">
      <PageHeader
        backHref="/habitos"
        backLabel="Hábitos activos"
        title="Hábitos Logrados"
        description="Tu archivo histórico de hábitos consolidados y progreso acumulado."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-4 border-y border-white/[0.08]">
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">Logrados</div>
          <div className="font-display text-4xl font-bold text-gold-300 mt-1">
            {initialEstadisticas.totalLogrados}
          </div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">
            Días acumulados
          </div>
          <div className="font-display text-4xl font-bold text-white mt-1">
            {initialEstadisticas.totalDiasAcumulados}
          </div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">
            Éxito promedio
          </div>
          <div className="font-display text-4xl font-bold text-emerald-400 mt-1">
            {initialEstadisticas.promedioExito}%
          </div>
        </div>
      </div>

      {initialHabitos.length === 0 ? (
        <EmptyState
          title="Todavía no graduaste hábitos"
          description="Cuando un hábito alcance su duración objetivo o el 80% de cumplimiento, podrás graduarlo aquí."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {initialHabitos.map((h) => (
            <div
              key={h.id}
              className="sx-surface sx-surface-hover p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="font-mono-tech text-[10px] uppercase text-gold-400">
                  Graduado · {formatDateAR(h.fechaLogro)}
                </div>
                <h3 className="font-display text-2xl uppercase font-semibold text-white mt-2">
                  {h.nombre}
                </h3>
                <p className="text-xs text-neutral-400 mt-2 leading-relaxed">{h.descripcion}</p>
                <div className="font-mono-tech text-[10px] text-neutral-500 mt-3">
                  Inicio: {formatDateAR(h.fechaInicio)} ·{' '}
                  {h.mantenerEnTareas ? 'Activo en agenda' : 'Archivado'}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between font-mono-tech text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-emerald-400 font-semibold">{h.porcentajeLogro}%</span>
                  <span className="text-neutral-500">
                    {h.diasCumplidos}/{h.duracionObjetivoDias}d
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...h })}
                    className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 text-[10px] uppercase transition"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(h)}
                    className="px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-[10px] uppercase transition"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalShell
        open={!!editing}
        title="Editar hábito logrado"
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveEdit}
              className="sx-btn-solid"
            >
              Guardar
            </button>
          </>
        }
      >
        {editing && (
          <div className="space-y-3">
            <FormField label="Nombre">
              <input
                type="text"
                value={editing.nombre}
                onChange={(e) => setEditing({ ...editing, nombre: e.target.value })}
                className="sx-input w-full px-3.5 py-2.5"
              />
            </FormField>
            <FormField label="Descripción">
              <textarea
                rows={2}
                value={editing.descripcion}
                onChange={(e) => setEditing({ ...editing, descripcion: e.target.value })}
                className="sx-input w-full px-3.5 py-2"
              />
            </FormField>
            <label className="flex items-center gap-2 text-neutral-200">
              <input
                type="checkbox"
                checked={editing.mantenerEnTareas}
                onChange={(e) => setEditing({ ...editing, mantenerEnTareas: e.target.checked })}
                className="accent-white"
              />
              Mantener proyectado en la agenda de tareas
            </label>
          </div>
        )}
      </ModalShell>

      <ConfirmDialog
        open={!!deleting}
        title="Eliminar hábito logrado"
        description={`¿Eliminar «${deleting?.nombre ?? ''}» de la galería?`}
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
