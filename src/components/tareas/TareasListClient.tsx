'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ChevronUp, GitBranch, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  EmptyState,
  FormField,
  ModalShell,
  PageHeader,
  Pagination,
  StatusBadge,
} from '@/components/ui-primitives';
import { formatDateAR, formatDuration, getTodayArgentina } from '@/lib/format';
import { ESFUERZO_META, ESTADO_META, nextTaskStatus } from '@/lib/ui-meta';
import type { TareaDTO } from '@/services/tareas.service';

export function TareasListClient({
  initialData,
  initialTotal,
  initialPage,
  pageSize,
  initialQ,
}: {
  initialData: TareaDTO[];
  initialTotal: number;
  initialPage: number;
  pageSize: number;
  initialQ: string;
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState<TareaDTO[]>(initialData);
  const [total, setTotal] = useState<number>(initialTotal);
  const [search, setSearch] = useState(initialQ);
  const [filterMode, setFilterMode] = useState<'todas' | 'dependencias'>('todas');
  const [expandedIds, setExpandedIds] = useState<number[]>(() =>
    initialData.filter((t) => t.dependenciasCount > 0).slice(0, 2).map((t) => t.id)
  );

  useEffect(() => {
    setTasks(initialData);
    setTotal(initialTotal);
  }, [initialData, initialTotal]);

  // Modales CRUD
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TareaDTO | null>(null);
  const [parentForNew, setParentForNew] = useState<TareaDTO | null>(null);
  const [deleting, setDeleting] = useState<TareaDTO | null>(null);
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fecha, setFecha] = useState(getTodayArgentina());
  const [horaInicio, setHoraInicio] = useState('10:00');
  const [duracionMinutos, setDuracionMinutos] = useState(45);
  const [tipoEsfuerzo, setTipoEsfuerzo] = useState<keyof typeof ESFUERZO_META>('mental');
  const [intensidad, setIntensidad] = useState<'baja' | 'media' | 'alta'>('media');
  const [duracionDias, setDuracionDias] = useState(1);

  const applyUrlQuery = (nextQ: string, nextPage = 1) => {
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set('q', nextQ.trim());
    if (nextPage > 1) sp.set('page', String(nextPage));
    router.push(`/tareas${sp.toString() ? `?${sp.toString()}` : ''}`);
  };

  const openCreate = (padre?: TareaDTO) => {
    setEditing(null);
    setParentForNew(padre ?? null);
    setTitulo('');
    setDescripcion('');
    setFecha(getTodayArgentina());
    setHoraInicio('10:00');
    setDuracionMinutos(45);
    setTipoEsfuerzo('mental');
    setIntensidad('media');
    setDuracionDias(1);
    setFormOpen(true);
  };

  const openEdit = (t: TareaDTO) => {
    setEditing(t);
    setParentForNew(null);
    setTitulo(t.titulo);
    setDescripcion(t.descripcion || '');
    setFecha(t.fecha);
    setHoraInicio(t.horaInicio || '10:00');
    setDuracionMinutos(t.duracionMinutos);
    setTipoEsfuerzo(t.tipoEsfuerzo);
    setIntensidad(t.intensidad);
    setDuracionDias(1);
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!titulo.trim()) {
      toast.error('El título es obligatorio.');
      return;
    }
    const diasValidos = Math.max(1, Math.min(90, Math.round(Number(duracionDias) || 1)));
    setSaving(true);
    try {
      const url = editing ? `/api/tareas/${editing.id}` : '/api/tareas';
      const method = editing ? 'PATCH' : 'POST';
      const body = editing
        ? {
            titulo: titulo.trim(),
            descripcion,
            fecha,
            horaInicio: horaInicio || null,
            duracionMinutos,
            tipoEsfuerzo,
            intensidad,
          }
        : {
            titulo: titulo.trim(),
            descripcion,
            fecha,
            horaInicio: horaInicio || null,
            duracionMinutos,
            tipoEsfuerzo,
            intensidad,
            tareaPadreId: parentForNew?.id ?? null,
            duracionDias: parentForNew ? 1 : diasValidos,
          };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo guardar la tarea.');
        return;
      }

      if (editing) {
        setTasks((prev) => prev.map((item) => (item.id === editing.id ? { ...item, ...json } : item)));
        toast.success('Tarea actualizada');
      } else {
        const creadas = Number(json.ocurrenciasCreadas || 1);
        toast.success(
          creadas > 1 ? `Tarea creada para ${creadas} días consecutivos` : 'Tarea creada'
        );
        if (parentForNew) {
          if (!expandedIds.includes(parentForNew.id)) {
            setExpandedIds((prev) => [...prev, parentForNew.id]);
          }
          if (json.tarea) {
            setTasks((prev) =>
              prev.map((item) =>
                item.id === parentForNew.id
                  ? {
                      ...item,
                      dependenciasCount: item.dependenciasCount + 1,
                      dependencias: [...item.dependencias, json.tarea],
                    }
                  : item
              )
            );
          }
        } else if (creadas === 1 && json.tarea) {
          setTasks((prev) => [json.tarea as TareaDTO, ...prev]);
          setTotal((prev) => prev + 1);
        } else {
          // Si se crearon múltiples días, recargar el listado en una sola llamada rápida
          const sp = new URLSearchParams({
            soloIndependientes: 'true',
            page: String(initialPage),
            pageSize: String(pageSize),
          });
          if (search.trim()) sp.set('q', search.trim());
          const listRes = await fetch(`/api/tareas?${sp.toString()}`);
          if (listRes.ok) {
            const listJson = await listRes.json();
            setTasks(listJson.data || []);
            setTotal(listJson.total ?? total + creadas);
          }
        }
      }
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    const prevTasks = tasks;
    const prevTotal = total;
    setDeleting(null);
    setTasks((prev) => prev.filter((item) => item.id !== target.id));
    setTotal((prev) => Math.max(0, prev - 1));

    try {
      const res = await fetch(`/api/tareas/${target.id}`, { method: 'DELETE' });
      if (!res.ok) {
        setTasks(prevTasks);
        setTotal(prevTotal);
        toast.error('No se pudo eliminar la tarea.');
        return;
      }
      toast.success('Tarea eliminada');
    } catch {
      setTasks(prevTasks);
      setTotal(prevTotal);
      toast.error('Error de conexión al eliminar.');
    }
  };

  const handleCycleStatus = async (t: TareaDTO) => {
    const next = nextTaskStatus(t.estado);
    const prevEstado = t.estado;
    setTasks((prev) =>
      prev.map((item) => (item.id === t.id ? { ...item, estado: next } : item))
    );
    toast.success(`${t.titulo} → ${ESTADO_META[next].label}`);

    try {
      const res = await fetch(`/api/tareas/${t.id}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: next }),
      });
      if (!res.ok) {
        setTasks((prev) =>
          prev.map((item) => (item.id === t.id ? { ...item, estado: prevEstado } : item))
        );
        toast.error('No se pudo guardar el cambio de estado.');
      }
    } catch {
      setTasks((prev) =>
        prev.map((item) => (item.id === t.id ? { ...item, estado: prevEstado } : item))
      );
      toast.error('Error de conexión al actualizar estado.');
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const visibleItems =
    filterMode === 'dependencias'
      ? tasks.filter((t) => t.dependenciasCount > 0 || t.tareaPadreId !== null)
      : tasks;

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-reveal">
      <PageHeader
        eyebrow="EJECUCIÓN"
        title="Tareas Independientes"
        description="Creá tareas puntuales o de varios días consecutivos. Cada módulo (Tareas, Hábitos y Prioridades) funciona por separado y los colocás a elección al armar tu semana."
        actions={
          <button type="button" onClick={() => openCreate()} className="sx-btn-solid">
            <Plus className="w-3.5 h-3.5" /> Nueva tarea
          </button>
        }
      />

      {/* Búsqueda y filtros flotantes */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyUrlQuery(search, 1);
        }}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pb-4 border-b border-white/[0.08]"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar tarea (Enter para filtrar)..."
            className="sx-input w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-full"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              ['todas', 'Todas'],
              ['dependencias', 'Dependencias'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilterMode(k)}
              className={`px-3.5 py-2 rounded-full text-xs font-medium transition ${
                filterMode === k
                  ? 'bg-white text-black'
                  : 'bg-white/[0.05] text-neutral-400 hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </form>

      {visibleItems.length === 0 ? (
        <EmptyState
          title="No se encontraron tareas"
          description="Ajustá los filtros o creá una nueva tarea independiente eligiendo cuántos días dura."
          action={
            <button type="button" onClick={() => openCreate()} className="sx-btn-solid">
              + Crear tarea
            </button>
          }
        />
      ) : (
        <div>
          {visibleItems.map((t) => {
            const expanded = expandedIds.includes(t.id);
            const st = ESTADO_META[t.estado];
            const esf = ESFUERZO_META[t.tipoEsfuerzo];
            return (
              <div key={t.id} className="sx-row py-4 px-2 rounded-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleCycleStatus(t)}
                      title="Cambiar estado"
                      className={`mt-1 w-4 h-4 rounded-full ${st.bg} shrink-0 transition-transform hover:scale-125`}
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/tareas/${t.id}`}
                          className="text-sm sm:text-base font-medium text-white hover:underline underline-offset-4"
                        >
                          {t.titulo}
                        </Link>
                        {t.tareaPadre && (
                          <span className="text-[11px] text-neutral-400">
                            ↳ de {t.tareaPadre.titulo}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 font-mono-tech text-[11px] text-neutral-500">
                        <span className="text-neutral-300">
                          {formatDateAR(t.fecha)} · {t.horaInicio || '--:--'}
                        </span>
                        <span>{formatDuration(t.duracionMinutos)}</span>
                        <span>{esf.label}</span>
                        <span>Pausa {t.descansoRecomendadoMin}m</span>
                      </div>
                      {t.alertaDesfaseDependencia && (
                        <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-rose-400">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.alertaDesfaseDependencia}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {t.dependenciasCount > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(t.id)}
                        className="sx-btn-ghost py-1.5 px-3 text-[10px]"
                      >
                        {expanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <GitBranch className="w-3.5 h-3.5" />
                        )}
                        {t.dependenciasCount}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 text-[11px] transition"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(t)}
                      className="px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-[11px] transition"
                    >
                      Eliminar
                    </button>
                    <Link
                      href={`/tareas/${t.id}`}
                      className="text-xs text-neutral-400 hover:text-white px-2"
                    >
                      Ver →
                    </Link>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-3 ml-7 pl-4 border-l border-white/15 space-y-2 animate-reveal">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tech text-[10px] uppercase tracking-wider text-neutral-500">
                        Tareas dependientes
                      </span>
                      <button
                        type="button"
                        onClick={() => openCreate(t)}
                        className="text-xs text-white/80 hover:text-white"
                      >
                        + Agregar tarea dependiente
                      </button>
                    </div>
                    {t.dependencias.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-2 py-2 px-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] transition"
                      >
                        <div>
                          <Link
                            href={`/tareas/${h.id}`}
                            className="text-xs font-medium text-white hover:underline"
                          >
                            {h.titulo}
                          </Link>
                          <div className="font-mono-tech text-[10px] text-neutral-500">
                            {formatDateAR(h.fecha)} · {h.horaInicio || '--:--'}
                          </div>
                        </div>
                        <StatusBadge estado={h.estado} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={initialPage}
        pageSize={pageSize}
        total={total}
        onPageChange={(nextP) => applyUrlQuery(search, nextP)}
      />

      {/* Modal Crear / Editar Tarea */}
      <ModalShell
        open={formOpen}
        title={
          editing
            ? 'Editar tarea'
            : parentForNew
              ? `Dependiente de: ${parentForNew.titulo}`
              : 'Nueva tarea'
        }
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
              placeholder="Ej. Turno médico, Estudio de laboratorio..."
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
            <FormField label="Fecha inicio">
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="sx-input w-full px-2.5 py-2 font-mono-tech"
              />
            </FormField>
            <FormField label="Hora">
              <input
                type="time"
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                className="sx-input w-full px-2.5 py-2 font-mono-tech"
              />
            </FormField>
            <FormField label="Minutos">
              <input
                type="number"
                value={duracionMinutos}
                min={5}
                step={5}
                onChange={(e) => setDuracionMinutos(Number(e.target.value))}
                className="sx-input w-full px-2.5 py-2 font-mono-tech"
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label="Tipo de esfuerzo">
              <select
                value={tipoEsfuerzo}
                onChange={(e) => setTipoEsfuerzo(e.target.value as keyof typeof ESFUERZO_META)}
                className="sx-input w-full px-3 py-2"
              >
                <option value="mental">Mental</option>
                <option value="fisico">Físico</option>
                <option value="ligero">Ligero</option>
                <option value="mixto">Mixto</option>
              </select>
            </FormField>
            <FormField label="Intensidad">
              <select
                value={intensidad}
                onChange={(e) => setIntensidad(e.target.value as 'baja' | 'media' | 'alta')}
                className="sx-input w-full px-3 py-2"
              >
                <option value="baja">Baja (10m desc.)</option>
                <option value="media">Media (15m desc.)</option>
                <option value="alta">Alta (25–30m desc.)</option>
              </select>
            </FormField>
          </div>
          {!editing && !parentForNew && (
            <FormField label="Cantidad de días que dura esta tarea">
              <input
                type="number"
                min={1}
                max={90}
                value={duracionDias}
                onChange={(e) => setDuracionDias(Math.max(1, Math.min(90, Number(e.target.value) || 1)))}
                className="sx-input w-full px-3 py-2 font-mono-tech"
              />
              <p className="text-[11px] text-neutral-500 mt-1">
                1 = solo ese día. Más de 1 crea la tarea independiente para esa cantidad de días consecutivos.
              </p>
            </FormField>
          )}
        </div>
      </ModalShell>

      <ConfirmDialog
        open={!!deleting}
        title="Eliminar tarea"
        description={`¿Desactivar «${deleting?.titulo ?? ''}»? Se conservará trazabilidad histórica.`}
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
