'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, CalendarPlus, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  EmptyState,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import { formatDateAR, getTodayArgentina } from '@/lib/format';

export interface PrioridadItem {
  id: number;
  titulo: string;
  descripcion: string;
  nivel: 'alta' | 'media' | 'baja';
  orden: number;
  fechaObjetivo: string | null;
  estado: 'pendiente' | 'en_progreso' | 'completada';
}

const NIVEL_META = {
  alta: { label: 'Alta', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/35' },
  media: { label: 'Media', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35' },
  baja: { label: 'Baja', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35' },
} as const;

const ESTADO_PRIO = {
  pendiente: { label: 'Pendiente', cls: 'bg-white/[0.06] text-neutral-300 border-white/15', dot: 'bg-neutral-500' },
  en_progreso: { label: 'En progreso', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35', dot: 'bg-amber-400' },
  completada: { label: 'Completada', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35', dot: 'bg-emerald-400' },
} as const;

export function PrioridadesClient({
  initialPrioridades,
}: {
  initialPrioridades: PrioridadItem[];
}) {
  const [items, setItems] = useState(initialPrioridades);
  const [filtroNivel, setFiltroNivel] = useState<'todas' | 'alta' | 'media' | 'baja'>('todas');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PrioridadItem | null>(null);
  const [deleting, setDeleting] = useState<PrioridadItem | null>(null);
  const [scheduling, setScheduling] = useState<PrioridadItem | null>(null);
  const [scheduleDate, setScheduleDate] = useState(getTodayArgentina());
  const [scheduleHora, setScheduleHora] = useState('10:00');
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [nivel, setNivel] = useState<'alta' | 'media' | 'baja'>('alta');
  const [fechaObjetivo, setFechaObjetivo] = useState('');

  const sortPrioridades = (list: PrioridadItem[]) => {
    const rank = { alta: 0, media: 1, baja: 2 } as const;
    return [...list].sort(
      (a, b) => a.orden - b.orden || rank[a.nivel] - rank[b.nivel] || b.id - a.id
    );
  };

  const openCreate = () => {
    setEditing(null);
    setTitulo('');
    setDescripcion('');
    setNivel('alta');
    setFechaObjetivo('');
    setFormOpen(true);
  };

  const openEdit = (p: PrioridadItem) => {
    setEditing(p);
    setTitulo(p.titulo);
    setDescripcion(p.descripcion || '');
    setNivel(p.nivel);
    setFechaObjetivo(p.fechaObjetivo || '');
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!titulo.trim()) {
      toast.error('El título es obligatorio.');
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/prioridades/${editing.id}` : '/api/prioridades';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: titulo.trim(),
          descripcion,
          nivel,
          fechaObjetivo: fechaObjetivo || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'Error al guardar prioridad');
        return;
      }
      if (editing) {
        setItems((prev) =>
          sortPrioridades(prev.map((x) => (x.id === editing.id ? { ...x, ...json } : x)))
        );
        toast.success('Prioridad actualizada');
      } else {
        setItems((prev) => sortPrioridades([json as PrioridadItem, ...prev]));
        toast.success('Prioridad agregada');
      }
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const cycleEstado = async (p: PrioridadItem) => {
    const next =
      p.estado === 'pendiente'
        ? 'en_progreso'
        : p.estado === 'en_progreso'
          ? 'completada'
          : 'pendiente';
    const prevItems = items;
    setItems((curr) => curr.map((x) => (x.id === p.id ? { ...x, estado: next } : x)));
    toast.success(`${p.titulo} → ${ESTADO_PRIO[next].label}`);

    try {
      const res = await fetch(`/api/prioridades/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: next }),
      });
      if (!res.ok) {
        setItems(prevItems);
        toast.error('No se pudo actualizar la prioridad.');
      }
    } catch {
      setItems(prevItems);
      toast.error('Error de conexión.');
    }
  };

  const moveOrder = async (p: PrioridadItem, delta: number) => {
    const nextOrden = Math.max(0, p.orden + delta);
    const prevItems = items;
    setItems((curr) =>
      sortPrioridades(curr.map((x) => (x.id === p.id ? { ...x, orden: nextOrden } : x)))
    );
    try {
      const res = await fetch(`/api/prioridades/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orden: nextOrden }),
      });
      if (!res.ok) setItems(prevItems);
    } catch {
      setItems(prevItems);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    const prevItems = items;
    setDeleting(null);
    setItems((curr) => curr.filter((x) => x.id !== target.id));

    try {
      const res = await fetch(`/api/prioridades/${target.id}`, { method: 'DELETE' });
      if (!res.ok) {
        setItems(prevItems);
        toast.error('No se pudo eliminar la prioridad.');
        return;
      }
      toast.success('Prioridad eliminada');
    } catch {
      setItems(prevItems);
      toast.error('Error de conexión.');
    }
  };

  const handleScheduleToWeek = async () => {
    if (!scheduling) return;
    const target = scheduling;
    setSaving(true);
    try {
      const [taskRes] = await Promise.all([
        fetch('/api/tareas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            titulo: target.titulo,
            descripcion: target.descripcion || 'Agendada desde Lista de Prioridades.',
            fecha: scheduleDate,
            horaInicio: scheduleHora,
            duracionMinutos: 45,
            tipoEsfuerzo: 'mental',
            intensidad: target.nivel === 'alta' ? 'alta' : target.nivel === 'media' ? 'media' : 'baja',
          }),
        }),
        fetch(`/api/prioridades/${target.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ estado: 'en_progreso' }),
        }),
      ]);
      if (!taskRes.ok) {
        toast.error('No se pudo agendar en la semana.');
        return;
      }
      setItems((curr) =>
        curr.map((x) => (x.id === target.id ? { ...x, estado: 'en_progreso' } : x))
      );
      toast.success(`«${target.titulo}» agendada para el ${formatDateAR(scheduleDate)}`);
      setScheduling(null);
    } finally {
      setSaving(false);
    }
  };

  const visible =
    filtroNivel === 'todas' ? items : items.filter((i) => i.nivel === filtroNivel);

  const countAlta = items.filter((i) => i.nivel === 'alta' && i.estado !== 'completada').length;
  const countPend = items.filter((i) => i.estado !== 'completada').length;
  const countDone = items.filter((i) => i.estado === 'completada').length;

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-reveal">
      <PageHeader
        eyebrow="ENFOQUE PERSONAL"
        title="Lista de Prioridades"
        description="Ordená lo más importante por urgencia y llevalo con 1 clic a tu planificación semanal."
        actions={
          <button type="button" onClick={openCreate} className="sx-btn-solid">
            <Plus className="w-3.5 h-3.5" /> Nueva prioridad
          </button>
        }
      />

      {/* Resumen abierto */}
      <div className="grid grid-cols-3 gap-6 py-4 border-y border-white/[0.08]">
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">Urgencia Alta</div>
          <div className="font-display text-4xl font-bold text-rose-400 mt-1">{countAlta}</div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">Activas</div>
          <div className="font-display text-4xl font-bold text-white mt-1">{countPend}</div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">Completadas</div>
          <div className="font-display text-4xl font-bold text-emerald-400 mt-1">{countDone}</div>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['todas', 'Todas'],
            ['alta', 'Alta'],
            ['media', 'Media'],
            ['baja', 'Baja'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFiltroNivel(k)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
              filtroNivel === k
                ? 'bg-white text-black'
                : 'bg-white/[0.05] text-neutral-400 hover:text-white'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="Sin prioridades en esta vista"
          description="Agregá tus focos principales para tenerlos siempre a mano al armar tu semana."
          action={
            <button type="button" onClick={openCreate} className="sx-btn-solid">
              + Nueva prioridad
            </button>
          }
        />
      ) : (
        <div>
          {visible.map((p) => {
            const niv = NIVEL_META[p.nivel];
            const est = ESTADO_PRIO[p.estado];
            return (
              <div
                key={p.id}
                className="sx-row py-4 px-2 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => cycleEstado(p)}
                    title="Cambiar estado"
                    className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition ${
                      p.estado === 'completada'
                        ? 'bg-emerald-500 border-emerald-500 text-black'
                        : p.estado === 'en_progreso'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'border-white/25 hover:border-white'
                    }`}
                  >
                    {p.estado === 'completada' && <Check className="w-3 h-3" />}
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm sm:text-base font-medium ${
                          p.estado === 'completada' ? 'line-through text-neutral-500' : 'text-white'
                        }`}
                      >
                        {p.titulo}
                      </span>
                      <span
                        className={`font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded-full border ${niv.cls}`}
                      >
                        {niv.label}
                      </span>
                      <span
                        className={`font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded-full border ${est.cls}`}
                      >
                        {est.label}
                      </span>
                    </div>
                    {p.descripcion && (
                      <p className="text-xs text-neutral-400 leading-relaxed">{p.descripcion}</p>
                    )}
                    {p.fechaObjetivo && (
                      <div className="font-mono-tech text-[11px] text-neutral-500">
                        Objetivo: {formatDateAR(p.fechaObjetivo)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => {
                      setScheduleDate(p.fechaObjetivo || getTodayArgentina());
                      setScheduling(p);
                    }}
                    title="Agendar en mi semana"
                    className="sx-btn-ghost py-1.5 px-3 text-[10px]"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" /> A mi semana
                  </button>
                  <button
                    type="button"
                    onClick={() => moveOrder(p, -1)}
                    title="Subir prioridad"
                    className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white/15 text-neutral-400 hover:text-white transition"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveOrder(p, 1)}
                    title="Bajar prioridad"
                    className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white/15 text-neutral-400 hover:text-white transition"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    title="Editar"
                    className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white hover:text-black text-neutral-300 transition"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(p)}
                    title="Eliminar"
                    className="p-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Crear / Editar Prioridad */}
      <ModalShell
        open={formOpen}
        title={editing ? 'Editar prioridad' : 'Nueva prioridad'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button type="button" disabled={saving} onClick={handleSave} className="sx-btn-solid">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Título">
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej. Entregar proyecto final, Turno médico..."
              className="sx-input w-full px-3.5 py-2.5"
            />
          </FormField>
          <FormField label="Detalle">
            <textarea
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="sx-input w-full px-3.5 py-2"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label="Nivel de prioridad">
              <select
                value={nivel}
                onChange={(e) => setNivel(e.target.value as 'alta' | 'media' | 'baja')}
                className="sx-input w-full px-3 py-2"
              >
                <option value="alta">Alta (Urgente)</option>
                <option value="media">Media</option>
                <option value="baja">Baja</option>
              </select>
            </FormField>
            <FormField label="Fecha objetivo (opcional)">
              <input
                type="date"
                value={fechaObjetivo}
                onChange={(e) => setFechaObjetivo(e.target.value)}
                className="sx-input w-full px-3 py-2 font-mono-tech"
              />
            </FormField>
          </div>
        </div>
      </ModalShell>

      {/* Modal Enviar a mi semana */}
      <ModalShell
        open={!!scheduling}
        title="Agendar prioridad en tu semana"
        onClose={() => setScheduling(null)}
        footer={
          <>
            <button type="button" onClick={() => setScheduling(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleScheduleToWeek}
              className="sx-btn-solid"
            >
              Agendar
            </button>
          </>
        }
      >
        {scheduling && (
          <div className="space-y-3">
            <p className="text-neutral-300">
              Se creará la actividad <strong>{scheduling.titulo}</strong> en tu planificación semanal:
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <FormField label="Fecha">
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="sx-input w-full px-3 py-2 font-mono-tech"
                />
              </FormField>
              <FormField label="Hora">
                <input
                  type="time"
                  value={scheduleHora}
                  onChange={(e) => setScheduleHora(e.target.value)}
                  className="sx-input w-full px-3 py-2 font-mono-tech"
                />
              </FormField>
            </div>
          </div>
        )}
      </ModalShell>

      <ConfirmDialog
        open={!!deleting}
        title="Eliminar prioridad"
        description={`¿Eliminar «${deleting?.titulo ?? ''}»?`}
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
