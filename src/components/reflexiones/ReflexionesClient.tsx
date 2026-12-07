'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  FileDown,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  EmptyState,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import {
  formatDateAR,
  formatFullDateAR,
  getNowTimeArgentina,
  getTodayArgentina,
} from '@/lib/format';
import type { ReflexionDTO } from '@/services/reflexiones.service';

interface GrupoFecha {
  fecha: string;
  labelCompleta: string;
  items: ReflexionDTO[];
}

export function ReflexionesClient({
  initialReflexiones,
}: {
  initialReflexiones: ReflexionDTO[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<ReflexionDTO[]>(initialReflexiones);

  useEffect(() => {
    setItems(initialReflexiones);
  }, [initialReflexiones]);
  const [selectedFecha, setSelectedFecha] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Modal Crear / Editar
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ReflexionDTO | null>(null);
  const [deleting, setDeleting] = useState<ReflexionDTO | null>(null);
  const [saving, setSaving] = useState(false);

  const [fecha, setFecha] = useState(getTodayArgentina());
  const [hora, setHora] = useState(getNowTimeArgentina());
  const [titulo, setTitulo] = useState('');
  const [contenido, setContenido] = useState('');

  // Agrupación instantánea por fecha (más reciente primero; dentro del día por hora asc)
  const grupos = useMemo<GrupoFecha[]>(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? items.filter(
          (r) =>
            r.titulo.toLowerCase().includes(q) ||
            r.contenido.toLowerCase().includes(q) ||
            formatDateAR(r.fecha).includes(q) ||
            formatFullDateAR(r.fecha).toLowerCase().includes(q)
        )
      : items;

    const map = new Map<string, ReflexionDTO[]>();
    for (const r of filtered) {
      const list = map.get(r.fecha) ?? [];
      list.push(r);
      map.set(r.fecha, list);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([f, list]) => ({
        fecha: f,
        labelCompleta: formatFullDateAR(f),
        items: [...list].sort(
          (a, b) => (a.hora || '99:99').localeCompare(b.hora || '99:99') || a.id - b.id
        ),
      }));
  }, [items, search]);

  const totalDias = useMemo(() => new Set(items.map((i) => i.fecha)).size, [items]);
  const ultimaFecha = useMemo(
    () => (items.length > 0 ? items.reduce((m, i) => (i.fecha > m ? i.fecha : m), items[0].fecha) : null),
    [items]
  );

  const selectedGroup = useMemo(
    () => (selectedFecha ? grupos.find((g) => g.fecha === selectedFecha) ?? null : null),
    [grupos, selectedFecha]
  );

  const openCreate = (presetFecha?: string) => {
    setEditing(null);
    setFecha(presetFecha ?? selectedFecha ?? getTodayArgentina());
    setHora(getNowTimeArgentina());
    setTitulo('');
    setContenido('');
    setFormOpen(true);
  };

  const openEdit = (r: ReflexionDTO) => {
    setEditing(r);
    setFecha(r.fecha);
    setHora(r.hora || getNowTimeArgentina());
    setTitulo(r.titulo);
    setContenido(r.contenido);
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!titulo.trim()) {
      toast.error('Escribí un título para la reflexión.');
      return;
    }
    if (!contenido.trim()) {
      toast.error('Escribí el contenido de tu reflexión.');
      return;
    }

    setSaving(true);
    try {
      const url = editing ? `/api/reflexiones/${editing.id}` : '/api/reflexiones';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha,
          hora,
          titulo: titulo.trim(),
          contenido: contenido.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo guardar la reflexión.');
        return;
      }

      const saved = json as ReflexionDTO;
      if (editing) {
        setItems((prev) => prev.map((x) => (x.id === editing.id ? saved : x)));
        toast.success('Reflexión actualizada');
      } else {
        setItems((prev) => [saved, ...prev]);
        toast.success(`Reflexión guardada en ${formatDateAR(saved.fecha)}`);
      }
      setFormOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    const prevItems = items;
    setDeleting(null);
    setItems((curr) => curr.filter((x) => x.id !== target.id));

    // Si era la última reflexión de la fecha abierta, volver al listado
    const remainingInDay = prevItems.filter(
      (x) => x.fecha === target.fecha && x.id !== target.id
    ).length;
    if (selectedFecha === target.fecha && remainingInDay === 0) {
      setSelectedFecha(null);
    }

    try {
      const res = await fetch(`/api/reflexiones/${target.id}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 404) {
        setItems(prevItems);
        toast.error('No se pudo eliminar la reflexión.');
        return;
      }
      toast.success('Reflexión eliminada');
      router.refresh();
    } catch {
      setItems(prevItems);
      toast.error('Error de conexión.');
    }
  };

  const handleExportPdf = (fechaFiltro?: string) => {
    const url = fechaFiltro
      ? `/api/reflexiones/exportar-pdf?fecha=${encodeURIComponent(fechaFiltro)}`
      : '/api/reflexiones/exportar-pdf';
    toast.success(fechaFiltro ? `Generando PDF del ${formatDateAR(fechaFiltro)}...` : 'Generando PDF de todas tus reflexiones...');
    window.location.assign(url);
  };

  // =========================================================================
  // VISTA DETALLE DE UNA FECHA (al entrar en el título del día)
  // =========================================================================
  if (selectedFecha) {
    const dayItems = selectedGroup?.items ?? [];
    return (
      <div className="space-y-8 max-w-5xl mx-auto animate-reveal">
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedFecha(null)}
            className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-neutral-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Todas las fechas
          </button>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
            <div>
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-gold-300">
                DIARIO DEL DÍA · {formatDateAR(selectedFecha)}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase text-white mt-1 leading-tight">
                {formatFullDateAR(selectedFecha)}
              </h1>
              <p className="text-sm text-neutral-400 mt-1.5">
                {dayItems.length}{' '}
                {dayItems.length === 1 ? 'reflexión anotada' : 'reflexiones anotadas'} en esta jornada.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleExportPdf(selectedFecha)}
                className="sx-btn-ghost"
              >
                <FileDown className="w-3.5 h-3.5" /> PDF del día
              </button>
              <button
                type="button"
                onClick={() => openCreate(selectedFecha)}
                className="sx-btn-solid"
              >
                <Plus className="w-3.5 h-3.5" /> Sumar reflexión
              </button>
            </div>
          </div>
        </div>

        {dayItems.length === 0 ? (
          <EmptyState
            title="Sin reflexiones en esta fecha"
            description="Podés agregar una nueva anotación para este día."
            action={
              <button
                type="button"
                onClick={() => openCreate(selectedFecha)}
                className="sx-btn-solid"
              >
                + Nueva reflexión
              </button>
            }
          />
        ) : (
          <div className="space-y-5">
            {dayItems.map((r, index) => (
              <article
                key={r.id}
                className="sx-surface p-6 sm:p-7 relative overflow-hidden space-y-4"
              >
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gold-400/80" />
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pl-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2.5 font-mono-tech text-[10px] uppercase tracking-[0.16em] text-gold-300">
                      <span>Reflexión #{index + 1}</span>
                      {r.hora && (
                        <>
                          <span className="text-white/20">·</span>
                          <span className="inline-flex items-center gap-1 text-neutral-400">
                            <Clock className="w-3 h-3" /> {r.hora}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white leading-snug">
                      {r.titulo}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <Pencil className="w-3 h-3" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(r)}
                      className="px-3 py-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3 h-3" /> Eliminar
                    </button>
                  </div>
                </div>

                <div className="pl-2 pt-3 border-t border-white/[0.07]">
                  <p className="text-sm sm:text-base text-neutral-200 leading-relaxed whitespace-pre-wrap">
                    {r.contenido}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        {renderModals()}
      </div>
    );
  }

  // =========================================================================
  // VISTA PRINCIPAL (AGRUPADA POR FECHAS CON TÍTULO CLICKEABLE PARA ENTRAR)
  // =========================================================================
  function renderModals() {
    return (
      <>
        <ModalShell
          open={formOpen}
          title={editing ? 'Editar reflexión' : 'Nueva reflexión'}
          onClose={() => setFormOpen(false)}
          footer={
            <>
              <button type="button" onClick={() => setFormOpen(false)} className="sx-btn-ghost">
                Cancelar
              </button>
              <button type="button" disabled={saving} onClick={handleSave} className="sx-btn-solid">
                {saving ? 'Guardando...' : 'Guardar reflexión'}
              </button>
            </>
          }
        >
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <FormField label="Fecha">
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="sx-input w-full px-3 py-2 font-mono-tech"
                />
              </FormField>
              <FormField label="Hora">
                <input
                  type="time"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  className="sx-input w-full px-3 py-2 font-mono-tech"
                />
              </FormField>
            </div>
            <FormField label="Título">
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej. Aprendizaje del día, Gratitud, Idea importante..."
                className="sx-input w-full px-3.5 py-2.5"
              />
            </FormField>
            <FormField label="Reflexión">
              <textarea
                rows={7}
                value={contenido}
                onChange={(e) => setContenido(e.target.value)}
                placeholder="Escribí libremente todo lo que reflexionaste hoy..."
                className="sx-input w-full px-3.5 py-2.5 leading-relaxed"
              />
            </FormField>
          </div>
        </ModalShell>

        <ConfirmDialog
          open={!!deleting}
          title="Eliminar reflexión"
          description={`¿Seguro que querés eliminar «${deleting?.titulo ?? ''}»?`}
          confirmLabel="Eliminar"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      </>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-reveal">
      <PageHeader
        eyebrow="DIARIO PERSONAL"
        title="Reflexiones del Día"
        description="Anotá todas las reflexiones que tuviste en el día ordenadas por fecha. Tocá cualquier fecha para entrar y leer todo lo que escribiste."
        actions={
          <>
            <button
              type="button"
              onClick={() => handleExportPdf()}
              className="sx-btn-ghost"
            >
              <FileDown className="w-3.5 h-3.5" /> Exportar PDF
            </button>
            <button type="button" onClick={() => openCreate()} className="sx-btn-solid">
              <Plus className="w-3.5 h-3.5" /> Nueva reflexión
            </button>
          </>
        }
      />

      {/* Resumen limpio */}
      <div className="grid grid-cols-3 gap-6 py-4 border-y border-white/[0.08]">
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">
            Días registrados
          </div>
          <div className="font-display text-4xl font-bold text-white mt-1">{totalDias}</div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">
            Total reflexiones
          </div>
          <div className="font-display text-4xl font-bold text-gold-300 mt-1">{items.length}</div>
        </div>
        <div>
          <div className="font-mono-tech text-[10px] uppercase text-neutral-500">
            Última anotación
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-white mt-2">
            {ultimaFecha ? formatDateAR(ultimaFecha) : '—'}
          </div>
        </div>
      </div>

      {/* Buscador instantáneo */}
      <div className="relative">
        <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por título, reflexión o fecha..."
          className="sx-input w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-full"
        />
      </div>

      {grupos.length === 0 ? (
        <EmptyState
          title={search ? 'Sin coincidencias' : 'Tu diario de reflexiones está listo'}
          description={
            search
              ? 'Probá con otra palabra o limpiá el buscador.'
              : 'Escribí tu primera reflexión del día. Cada fecha agrupa todas las anotaciones que hagas.'
          }
          action={
            !search ? (
              <button type="button" onClick={() => openCreate()} className="sx-btn-solid">
                + Escribir primera reflexión
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {grupos.map((g) => (
            <div
              key={g.fecha}
              className="sx-surface sx-surface-hover p-6 flex flex-col justify-between gap-5 relative overflow-hidden group"
            >
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-gold-400/70 group-hover:bg-gold-300 transition" />

              <div className="space-y-4 pl-2">
                {/* Título clickeable del día para entrar y ver todo */}
                <button
                  type="button"
                  onClick={() => setSelectedFecha(g.fecha)}
                  className="w-full text-left space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.16em] text-gold-300">
                      <Calendar className="w-3 h-3" /> {formatDateAR(g.fecha)}
                    </span>
                    <span className="font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-white/[0.06] text-neutral-300">
                      {g.items.length} {g.items.length === 1 ? 'reflexión' : 'reflexiones'}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white group-hover:text-gold-200 transition leading-tight">
                    {g.labelCompleta}
                  </h2>
                </button>

                {/* Lista de títulos anotados en ese día */}
                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                  {g.items.map((ref) => (
                    <button
                      key={ref.id}
                      type="button"
                      onClick={() => setSelectedFecha(g.fecha)}
                      className="w-full text-left flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] transition"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <BookOpen className="w-3.5 h-3.5 text-gold-300 shrink-0" />
                        <span className="text-xs sm:text-sm font-medium text-white truncate">
                          {ref.titulo}
                        </span>
                      </span>
                      {ref.hora && (
                        <span className="font-mono-tech text-[10px] text-neutral-500 shrink-0">
                          {ref.hora}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 pl-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => openCreate(g.fecha)}
                  className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 font-mono-tech text-[10px] uppercase transition inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Sumar al día
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedFecha(g.fecha)}
                  className="px-3.5 py-1.5 rounded-full bg-white text-black font-mono-tech text-[10px] uppercase font-semibold inline-flex items-center gap-1 hover:opacity-90 transition"
                >
                  Ver todo el día <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {renderModals()}
    </div>
  );
}
