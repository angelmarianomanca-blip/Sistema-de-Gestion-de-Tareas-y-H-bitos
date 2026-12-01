'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Coffee } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  FormField,
  ModalShell,
  PageHeader,
  StatusBadge,
} from '@/components/ui-primitives';
import { formatDateAR, formatDuration, getTodayArgentina } from '@/lib/format';
import { ESFUERZO_META, ESTADO_META, nextTaskStatus } from '@/lib/ui-meta';
import type { TareaDTO } from '@/services/tareas.service';

export function TareaDetailClient({ initialTarea }: { initialTarea: TareaDTO }) {
  const router = useRouter();
  const [tarea, setTarea] = useState(initialTarea);
  const [editOpen, setEditOpen] = useState(false);
  const [childOpen, setChildOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState(tarea.titulo);
  const [descripcion, setDescripcion] = useState(tarea.descripcion);
  const [fecha, setFecha] = useState(tarea.fecha);
  const [horaInicio, setHoraInicio] = useState(tarea.horaInicio || '10:00');
  const [duracionMinutos, setDuracionMinutos] = useState(tarea.duracionMinutos);
  const [tipoEsfuerzo, setTipoEsfuerzo] = useState(tarea.tipoEsfuerzo);
  const [intensidad, setIntensidad] = useState(tarea.intensidad);

  const [childTitle, setChildTitle] = useState('');
  const [childFecha, setChildFecha] = useState(getTodayArgentina());
  const [childHora, setChildHora] = useState('10:00');

  const reload = async () => {
    const res = await fetch(`/api/tareas/${tarea.id}`);
    if (res.ok) setTarea(await res.json());
    router.refresh();
  };

  const handleCycleStatus = async () => {
    const next = nextTaskStatus(tarea.estado);
    const res = await fetch(`/api/tareas/${tarea.id}/estado`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: next }),
    });
    if (res.ok) {
      toast.success(`Estado → ${ESTADO_META[next].label}`);
      await reload();
    }
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/tareas/${tarea.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo,
          descripcion,
          fecha,
          horaInicio,
          duracionMinutos,
          tipoEsfuerzo,
          intensidad,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.error?.message || 'Error al actualizar');
        return;
      }
      toast.success('Tarea actualizada');
      setEditOpen(false);
      await reload();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateChild = async () => {
    if (!childTitle.trim()) {
      toast.error('Ingresá un título.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/tareas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: childTitle.trim(),
          descripcion: `Tarea dependiente de «${tarea.titulo}».`,
          fecha: childFecha,
          horaInicio: childHora,
          duracionMinutos: 45,
          tipoEsfuerzo: 'mental',
          intensidad: 'media',
          tareaPadreId: tarea.id,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.error?.message || 'No se pudo agregar dependiente');
        return;
      }
      toast.success('Tarea dependiente creada');
      setChildTitle('');
      setChildOpen(false);
      await reload();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/tareas/${tarea.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Tarea eliminada');
        router.push('/tareas');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto animate-reveal">
      <PageHeader
        backHref="/tareas"
        backLabel="Volver a Tareas"
        title={tarea.titulo}
        actions={
          <>
            <StatusBadge estado={tarea.estado} onClick={handleCycleStatus} />
            <button type="button" onClick={() => setEditOpen(true)} className="sx-btn-ghost py-1.5">
              Editar
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="px-3.5 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500 text-rose-400 hover:text-white text-[11px] font-semibold uppercase tracking-wider transition"
            >
              Eliminar
            </button>
          </>
        }
      />

      {tarea.alertaDesfaseDependencia && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{tarea.alertaDesfaseDependencia}</span>
        </div>
      )}

      <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
        {tarea.descripcion || 'Sin descripción adicional.'}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-5 border-y border-white/[0.08]">
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">Fecha</div>
          <div className="text-sm font-medium text-white mt-1">
            {formatDateAR(tarea.fecha)} · {tarea.horaInicio || '--:--'}
          </div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">Duración</div>
          <div className="text-sm font-medium text-white mt-1">
            {formatDuration(tarea.duracionMinutos)}
          </div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">Esfuerzo</div>
          <div className="text-sm font-medium text-white mt-1 capitalize">
            {ESFUERZO_META[tarea.tipoEsfuerzo].label} · {tarea.intensidad}
          </div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">
            Pausa recomendada
          </div>
          <div className="text-sm font-semibold text-emerald-400 mt-1">
            {tarea.descansoRecomendadoMin} min
          </div>
        </div>
      </div>

      <div className="sx-surface p-5 flex items-center gap-3 text-xs text-neutral-300">
        <Coffee className="w-4 h-4 text-neutral-400 shrink-0" />
        <span>{tarea.sugerenciaDescanso}</span>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl uppercase font-semibold text-white">
            Cadena de Dependencias
          </h2>
          <button
            type="button"
            onClick={() => setChildOpen(true)}
            className="sx-btn py-1.5 px-4 text-[10px]"
          >
            + Agregar tarea dependiente
          </button>
        </div>

        {tarea.tareaPadre && (
          <div className="py-3 px-4 rounded-xl bg-white/[0.04] flex items-center justify-between">
            <div>
              <span className="font-mono-tech text-[10px] uppercase text-neutral-500 block">
                Depende de
              </span>
              <Link
                href={`/tareas/${tarea.tareaPadre.id}`}
                className="text-sm font-semibold text-white hover:underline"
              >
                {tarea.tareaPadre.titulo}
              </Link>
              <span className="font-mono-tech text-[11px] text-neutral-500 ml-2">
                ({formatDateAR(tarea.tareaPadre.fecha)})
              </span>
            </div>
            <StatusBadge estado={tarea.tareaPadre.estado} />
          </div>
        )}

        <div className="space-y-2">
          {tarea.dependencias.length === 0 ? (
            <p className="text-xs text-neutral-500">Sin tareas dependientes registradas.</p>
          ) : (
            tarea.dependencias.map((h) => (
              <div key={h.id} className="sx-row py-3 px-2 flex items-center justify-between">
                <div>
                  <Link
                    href={`/tareas/${h.id}`}
                    className="text-sm font-medium text-white hover:underline"
                  >
                    {h.titulo}
                  </Link>
                  <div className="font-mono-tech text-[11px] text-neutral-500">
                    Proyectada en agenda: {formatDateAR(h.fecha)}
                  </div>
                </div>
                <StatusBadge estado={h.estado} />
              </div>
            ))
          )}
        </div>
      </div>

      <ModalShell
        open={editOpen}
        title="Editar tarea"
        onClose={() => setEditOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setEditOpen(false)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button type="button" disabled={saving} onClick={handleSaveEdit} className="sx-btn-solid">
              Guardar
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
              className="sx-input w-full px-3.5 py-2.5"
            />
          </FormField>
          <FormField label="Descripción">
            <textarea
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="sx-input w-full px-3.5 py-2"
            />
          </FormField>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="sx-input px-2.5 py-2 font-mono-tech"
            />
            <input
              type="time"
              value={horaInicio}
              onChange={(e) => setHoraInicio(e.target.value)}
              className="sx-input px-2.5 py-2 font-mono-tech"
            />
            <input
              type="number"
              value={duracionMinutos}
              onChange={(e) => setDuracionMinutos(Number(e.target.value))}
              className="sx-input px-2.5 py-2 font-mono-tech"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={tipoEsfuerzo}
              onChange={(e) => setTipoEsfuerzo(e.target.value as keyof typeof ESFUERZO_META)}
              className="sx-input px-3 py-2"
            >
              <option value="mental">Mental</option>
              <option value="fisico">Físico</option>
              <option value="ligero">Ligero</option>
              <option value="mixto">Mixto</option>
            </select>
            <select
              value={intensidad}
              onChange={(e) => setIntensidad(e.target.value as 'baja' | 'media' | 'alta')}
              className="sx-input px-3 py-2"
            >
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>
        </div>
      </ModalShell>

      <ModalShell
        open={childOpen}
        title="Agregar tarea dependiente"
        onClose={() => setChildOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setChildOpen(false)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleCreateChild}
              className="sx-btn-solid"
            >
              Crear dependiente
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Título">
            <input
              type="text"
              value={childTitle}
              onChange={(e) => setChildTitle(e.target.value)}
              placeholder="Ej. Retirar resultados"
              className="sx-input w-full px-3.5 py-2.5"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label="Fecha destino">
              <input
                type="date"
                value={childFecha}
                onChange={(e) => setChildFecha(e.target.value)}
                className="sx-input w-full px-3 py-2 font-mono-tech"
              />
            </FormField>
            <FormField label="Hora">
              <input
                type="time"
                value={childHora}
                onChange={(e) => setChildHora(e.target.value)}
                className="sx-input w-full px-3 py-2 font-mono-tech"
              />
            </FormField>
          </div>
        </div>
      </ModalShell>

      <ConfirmDialog
        open={deleteOpen}
        title="Eliminar tarea"
        description={`¿Eliminar «${tarea.titulo}»?`}
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
