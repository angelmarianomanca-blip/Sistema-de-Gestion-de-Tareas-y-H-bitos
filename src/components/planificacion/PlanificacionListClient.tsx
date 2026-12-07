'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileUp, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  EmptyState,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import { formatDateAR, getMondayOfWeek, getTodayArgentina } from '@/lib/format';
import { ANIMO_META } from '@/lib/ui-meta';

interface PlanResumen {
  id: number;
  anio: number;
  mes: number;
  mesNombre: string;
  semanaInicio: string;
  semanaFin: string;
  estado: 'borrador' | 'aceptada';
  origenPdfNombre: string | null;
  observaciones: string | null;
  horasLaborales: number;
  cumplimientoPct: number;
  animoPredominante: string;
}

interface GrupoMes {
  anio: number;
  mes: number;
  mesNombre: string;
  semanas: PlanResumen[];
}

export function PlanificacionListClient({
  initialGrupos,
}: {
  initialGrupos: GrupoMes[];
}) {
  const router = useRouter();
  const [grupos, setGrupos] = useState(initialGrupos);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    setGrupos(initialGrupos);
  }, [initialGrupos]);
  const [editing, setEditing] = useState<PlanResumen | null>(null);
  const [deleting, setDeleting] = useState<PlanResumen | null>(null);
  const [saving, setSaving] = useState(false);

  const [semanaInicio, setSemanaInicio] = useState(getMondayOfWeek(getTodayArgentina()));
  const [observaciones, setObservaciones] = useState('');
  const [estado, setEstado] = useState<'aceptada' | 'borrador'>('aceptada');

  const handleCreate = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/planificaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semanaInicio,
          estado: 'aceptada',
          origenPdfNombre: null,
          observaciones,
          bloques: [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.error?.message || 'No se pudo crear la semana.');
        return;
      }
      toast.success('Planificación semanal creada');
      setCreateOpen(false);
      setObservaciones('');
      router.push(`/planificacion/${data.id}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (p: PlanResumen) => {
    setEditing(p);
    setObservaciones(p.observaciones || '');
    setEstado(p.estado);
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const target = editing;
    const prevGrupos = grupos;
    setEditing(null);
    setGrupos((curr) =>
      curr.map((g) => ({
        ...g,
        semanas: g.semanas.map((s) =>
          s.id === target.id ? { ...s, observaciones, estado } : s
        ),
      }))
    );
    toast.success('Planificación actualizada');

    try {
      const res = await fetch(`/api/planificaciones/${target.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ observaciones, estado }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setGrupos(prevGrupos);
        toast.error(err?.error?.message || 'Error al actualizar planificación');
        return;
      }
      router.refresh();
    } catch {
      setGrupos(prevGrupos);
      toast.error('Error de conexión');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    const prevGrupos = grupos;
    setDeleting(null);
    setGrupos((curr) =>
      curr
        .map((g) => ({
          ...g,
          semanas: g.semanas.filter((s) => s.id !== target.id),
        }))
        .filter((g) => g.semanas.length > 0)
    );

    try {
      const res = await fetch(`/api/planificaciones/${target.id}`, {
        method: 'DELETE',
      });
      if (!res.ok && res.status !== 404) {
        const err = await res.json().catch(() => ({}));
        setGrupos(prevGrupos);
        toast.error(err?.error?.message || 'No se pudo eliminar la semana.');
        return;
      }
      toast.success('Planificación eliminada');
      router.refresh();
    } catch {
      setGrupos(prevGrupos);
      toast.error('Error de conexión al eliminar.');
    }
  };

  return (
    <div className="space-y-10 max-w-6xl mx-auto animate-reveal">
      <PageHeader
        eyebrow="PLANIFICACIÓN"
        title="Historial Semanal"
        description="Armá tus semanas manualmente eligiendo prioridades, tareas y hábitos, o importando tu cronograma laboral en PDF o foto."
        actions={
          <>
            <button type="button" onClick={() => setCreateOpen(true)} className="sx-btn">
              <Plus className="w-3.5 h-3.5" /> Nueva semana manual
            </button>
            <Link href="/planificacion/importar-pdf" className="sx-btn-solid">
              <FileUp className="w-3.5 h-3.5" /> Importar PDF / Foto
            </Link>
          </>
        }
      />

      {grupos.length === 0 ? (
        <EmptyState
          title="Todavía no tenés semanas planificadas"
          description="Creá una planificación manual para organizar tus 7 días o subí tu horario laboral en PDF o foto."
          action={
            <button type="button" onClick={() => setCreateOpen(true)} className="sx-btn-solid">
              + Crear primera semana
            </button>
          }
        />
      ) : (
        grupos.map((g) => (
          <div key={`${g.anio}-${g.mes}`} className="space-y-4">
            <h2 className="font-display text-2xl uppercase font-semibold text-white/90">
              {g.mesNombre}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {g.semanas.map((p) => {
                const animo =
                  ANIMO_META[p.animoPredominante as keyof typeof ANIMO_META] ??
                  ANIMO_META.neutral;
                const isBorrador = p.estado === 'borrador';
                return (
                  <div
                    key={p.id}
                    className="sx-surface sx-surface-hover p-6 flex flex-col justify-between gap-5"
                  >
                    <Link href={`/planificacion/${p.id}`} className="space-y-2 block">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono-tech text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            isBorrador
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-400'
                          }`}
                        >
                          {isBorrador ? 'Borrador' : 'Aceptada'}
                        </span>
                        <span className="font-mono-tech text-[11px] text-neutral-500">
                          {p.horasLaborales} h lab.
                        </span>
                      </div>
                      <h3 className="font-display text-2xl uppercase font-semibold text-white">
                        Semana {formatDateAR(p.semanaInicio)} al {formatDateAR(p.semanaFin)}
                      </h3>
                      <p className="text-xs text-neutral-400 leading-relaxed">
                        {p.observaciones || p.origenPdfNombre || 'Planificación semanal'}
                      </p>
                    </Link>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.06] font-mono-tech text-xs">
                      <div className="flex items-center gap-3">
                        {!isBorrador && (
                          <span className="text-emerald-400 font-semibold">
                            {p.cumplimientoPct}%
                          </span>
                        )}
                        <span className="text-neutral-400">Ánimo: {animo.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 text-[10px] uppercase transition"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(p)}
                          className="px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-[10px] uppercase transition"
                        >
                          Eliminar
                        </button>
                        <Link
                          href={`/planificacion/${p.id}`}
                          className="px-2.5 py-1 rounded-full bg-white text-black text-[10px] uppercase font-semibold"
                        >
                          Abrir →
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      {/* Modal Crear Semana Manual */}
      <ModalShell
        open={createOpen}
        title="Nueva semana manual"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button type="button" onClick={handleCreate} disabled={saving} className="sx-btn-solid">
              {saving ? 'Creando...' : 'Crear semana'}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Fecha de cualquier día de la semana (se ajusta al Lunes)">
            <input
              type="date"
              value={semanaInicio}
              onChange={(e) => setSemanaInicio(e.target.value)}
              className="sx-input w-full px-3.5 py-2.5 font-mono-tech"
            />
          </FormField>
          <FormField label="Observaciones / Foco semanal">
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Ej. Semana de entregas, priorizar descanso por la tarde..."
              className="sx-input w-full px-3.5 py-2"
            />
          </FormField>
        </div>
      </ModalShell>

      {/* Modal Editar Semana */}
      <ModalShell
        open={!!editing}
        title="Editar planificación"
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={saving}
              className="sx-btn-solid"
            >
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Estado">
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value as 'aceptada' | 'borrador')}
              className="sx-input w-full px-3 py-2.5"
            >
              <option value="aceptada">Aceptada</option>
              <option value="borrador">Borrador</option>
            </select>
          </FormField>
          <FormField label="Observaciones">
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="sx-input w-full px-3.5 py-2"
            />
          </FormField>
        </div>
      </ModalShell>

      <ConfirmDialog
        open={!!deleting}
        title="Eliminar planificación"
        description={`¿Seguro que querés eliminar la semana del ${formatDateAR(deleting?.semanaInicio)} al ${formatDateAR(deleting?.semanaFin)} y sus bloques laborales?`}
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
