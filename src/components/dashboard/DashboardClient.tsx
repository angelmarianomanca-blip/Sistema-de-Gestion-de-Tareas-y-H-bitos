'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardCharts } from './DashboardCharts';
import { ModalShell, StatusBadge } from '@/components/ui-primitives';
import { formatDateAR, formatDuration } from '@/lib/format';
import {
  ANIMO_META,
  ESFUERZO_META,
  ESTADO_META,
  nextTaskStatus,
  TEMATICA_LABELS,
} from '@/lib/ui-meta';

interface CitaDTO {
  id: number;
  referencia: string;
  texto: string;
  tematica: keyof typeof TEMATICA_LABELS;
  esFavorita?: boolean;
}

interface TableroProps {
  initialData: {
    hoyFecha: string;
    citaDelDia: CitaDTO | null;
    esCitaFavorita: boolean;
    favoritasCount: number;
    hoy: {
      tareas: {
        id: number;
        titulo: string;
        horaInicio: string | null;
        duracionMinutos: number;
        tipoEsfuerzo: keyof typeof ESFUERZO_META;
        descansoRecomendadoMin: number;
        estado: keyof typeof ESTADO_META;
        habitoId: number | null;
      }[];
      animo: { animo: keyof typeof ANIMO_META; nota: string | null } | null;
    };
    kpis: {
      completadasHoy: number;
      totalHoy: number;
      porcentajeHoy: number;
      cumplimientoSemanaPct: number;
      cumplimientoHabitosMesPct: number;
      habitosActivosCount: number;
      habitosLogradosCount: number;
      alertas30DiasCount: number;
    };
    alertasProximas30Dias: {
      id: number;
      titulo: string;
      fecha: string;
      diasRestantes: number;
    }[];
    cumplimientoDiario30Dias: { fecha: string; label: string; porcentaje: number }[];
    distribucionEstadosMes: { completada: number; aMedias: number; incompleta: number };
    animoVsCumplimientoSemanal: { label: string; cumplimiento: number; animoScore: number }[];
  };
}

export function DashboardClient({ initialData }: TableroProps) {
  const [data, setData] = useState(initialData);
  const [citasModalOpen, setCitasModalOpen] = useState(false);
  const [citasList, setCitasList] = useState<CitaDTO[]>([]);
  const [editingCita, setEditingCita] = useState<CitaDTO | null>(null);
  const [citaFormOpen, setCitaFormOpen] = useState(false);
  const [citaRef, setCitaRef] = useState('');
  const [citaTxt, setCitaTxt] = useState('');
  const [citaTem, setCitaTem] = useState<keyof typeof TEMATICA_LABELS>('animo');

  const refreshData = async () => {
    const res = await fetch('/api/tablero');
    if (res.ok) setData(await res.json());
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    e.currentTarget.style.setProperty('--mx', `${x}%`);
    e.currentTarget.style.setProperty('--my', `${y}%`);
  };

  const handleCycleTask = async (tareaId: number, current: keyof typeof ESTADO_META, isHabit: boolean) => {
    const next = nextTaskStatus(current);
    const prevData = data;

    setData((curr) => {
      const nextTareas = curr.hoy.tareas.map((t) =>
        t.id === tareaId ? { ...t, estado: next } : t
      );
      const totalHoy = nextTareas.length;
      const completadasHoy = nextTareas.filter((t) => t.estado === 'completada').length;
      const puntos = nextTareas.reduce(
        (acc, t) => acc + (t.estado === 'completada' ? 1 : t.estado === 'a_medias' ? 0.5 : 0),
        0
      );
      const porcentajeHoy = totalHoy > 0 ? Math.round((puntos / totalHoy) * 100) : 0;
      return {
        ...curr,
        hoy: { ...curr.hoy, tareas: nextTareas },
        kpis: { ...curr.kpis, completadasHoy, totalHoy, porcentajeHoy },
      };
    });

    toast.success(
      isHabit
        ? `Sincronizado con Hábitos → ${ESTADO_META[next].label}`
        : `Estado actualizado → ${ESTADO_META[next].label}`
    );

    try {
      const res = await fetch(`/api/tareas/${tareaId}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: next }),
      });
      if (!res.ok) {
        setData(prevData);
        toast.error('No se pudo actualizar el estado.');
      }
    } catch {
      setData(prevData);
      toast.error('Error de conexión al actualizar el estado.');
    }
  };

  const handleSetAnimo = async (animo: keyof typeof ANIMO_META) => {
    const prevData = data;
    setData((curr) => ({
      ...curr,
      hoy: { ...curr.hoy, animo: { animo, nota: curr.hoy.animo?.nota ?? null } },
    }));
    toast.success(`Estado de ánimo: ${ANIMO_META[animo].label}`);

    try {
      const res = await fetch('/api/animo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha: data.hoyFecha, animo }),
      });
      if (!res.ok) {
        setData(prevData);
        toast.error('No se pudo guardar el estado de ánimo.');
      }
    } catch {
      setData(prevData);
      toast.error('Error de conexión.');
    }
  };

  const handleToggleFavorita = async () => {
    if (!data.citaDelDia) return;
    const prevData = data;
    const nextFav = !data.esCitaFavorita;
    setData((curr) => ({
      ...curr,
      esCitaFavorita: nextFav,
      favoritasCount: Math.max(0, curr.favoritasCount + (nextFav ? 1 : -1)),
    }));
    toast.success(nextFav ? 'Cita guardada en favoritas' : 'Cita quitada de favoritas');

    try {
      const res = await fetch(`/api/citas/${data.citaDelDia.id}/favorita`, { method: 'POST' });
      if (!res.ok) {
        setData(prevData);
        toast.error('No se pudo actualizar favoritas.');
      }
    } catch {
      setData(prevData);
      toast.error('Error de conexión.');
    }
  };

  const openManageCitas = async () => {
    const res = await fetch('/api/citas');
    if (res.ok) {
      const json = await res.json();
      setCitasList(json.data || []);
    }
    setCitasModalOpen(true);
  };

  const openCitaForm = (c?: CitaDTO) => {
    setEditingCita(c ?? null);
    setCitaRef(c?.referencia ?? '');
    setCitaTxt(c?.texto ?? '');
    setCitaTem(c?.tematica ?? 'animo');
    setCitaFormOpen(true);
  };

  const saveCita = async () => {
    const url = editingCita ? `/api/citas/${editingCita.id}` : '/api/citas';
    const method = editingCita ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referencia: citaRef, texto: citaTxt, tematica: citaTem }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err?.error?.message || 'Error al guardar cita');
      return;
    }
    toast.success(editingCita ? 'Cita actualizada' : 'Cita agregada');
    setCitaFormOpen(false);
    await openManageCitas();
    await refreshData();
  };

  const deleteCita = async (id: number) => {
    const res = await fetch(`/api/citas/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err?.error?.message || 'No se pudo eliminar');
      return;
    }
    toast.success('Cita eliminada');
    await openManageCitas();
    await refreshData();
  };

  const cita = data.citaDelDia;

  return (
    <div className="space-y-12 max-w-7xl mx-auto">
      {/* HERO EDITORIAL CINEMATOGRÁFICO (Idéntico al mockup) */}
      <section
        onMouseMove={handleMouseMove}
        className="sx-atmosphere rounded-3xl px-6 sm:px-12 py-12 sm:py-16 relative overflow-hidden animate-reveal"
      >
        <div className="sx-orb pointer-events-none absolute right-6 -top-12 w-80 h-80 rounded-full bg-gradient-to-br from-amber-400/20 via-indigo-400/10 to-transparent blur-3xl" />
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-3 font-mono-tech text-[11px] uppercase tracking-[0.2em]">
            <span className="text-gold-300">
              Palabra del día · {cita ? TEMATICA_LABELS[cita.tematica] : 'Aliento'}
            </span>
            <span className="text-white/25">/</span>
            <span className="text-neutral-400">{formatDateAR(data.hoyFecha)}</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-bold uppercase text-white leading-[0.98]">
            {cita?.referencia ?? 'SIGTH'}
          </h1>

          <p className="text-base sm:text-lg text-neutral-200/95 leading-relaxed max-w-2xl font-light">
            {cita ? `“${cita.texto}”` : 'Comenzá tu jornada con claridad y constancia.'}
          </p>

          <div className="pt-3 flex flex-wrap items-center gap-3">
            <Link href="/planificacion" className="sx-btn-solid">
              Abrir semana <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/planificacion/importar-pdf" className="sx-btn">
              Horarios (PDF / Foto)
            </Link>
            {cita && (
              <button
                type="button"
                onClick={handleToggleFavorita}
                className={`sx-btn-ghost ${data.esCitaFavorita ? 'text-gold-300 bg-gold-400/10' : ''}`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${data.esCitaFavorita ? 'fill-current' : ''}`} />
                {data.esCitaFavorita ? 'Guardada' : 'Guardar'} ({data.favoritasCount})
              </button>
            )}
            <button type="button" onClick={openManageCitas} className="sx-btn-ghost">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Citas
            </button>
          </div>
        </div>
      </section>

      {/* MÉTRICAS ABIERTAS SIN CAJAS RÍGIDAS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-8 px-2 animate-reveal delay-1">
        <div className="space-y-1.5">
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500">
            Progreso de hoy
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-5xl font-bold text-white">
              {data.kpis.porcentajeHoy}%
            </span>
            <span className="font-mono-tech text-xs text-emerald-400">
              {data.kpis.completadasHoy}/{data.kpis.totalHoy}
            </span>
          </div>
          <div className="h-1 w-full bg-white/[0.07] rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-emerald-400 rounded-full transition-all duration-700"
              style={{ width: `${data.kpis.porcentajeHoy}%` }}
            />
          </div>
        </div>

        <Link href="/habitos" className="space-y-1.5 group">
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500 group-hover:text-white transition">
            Hábitos del mes →
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-5xl font-bold text-white">
              {data.kpis.cumplimientoHabitosMesPct}%
            </span>
            <span className="font-mono-tech text-xs text-neutral-400">
              {data.kpis.habitosActivosCount} activos
            </span>
          </div>
          <div className="h-1 w-full bg-white/[0.07] rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-white rounded-full transition-all duration-700"
              style={{ width: `${data.kpis.cumplimientoHabitosMesPct}%` }}
            />
          </div>
        </Link>

        <Link href="/habitos/logrados" className="space-y-1.5 group">
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500 group-hover:text-gold-300 transition">
            Hábitos Logrados →
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-5xl font-bold text-gold-300">
              {data.kpis.habitosLogradosCount}
            </span>
            <span className="font-mono-tech text-xs text-neutral-400">
              Sem. {data.kpis.cumplimientoSemanaPct}%
            </span>
          </div>
          <p className="text-xs text-neutral-500">Ver galería histórica</p>
        </Link>

        <Link href="/calendario" className="space-y-1.5 group">
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500 group-hover:text-rose-400 transition">
            Alertas 30 días →
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-5xl font-bold text-white">
              {data.kpis.alertas30DiasCount}
            </span>
            {data.alertasProximas30Dias[0] && (
              <span className="font-mono-tech text-xs text-rose-400">
                En {data.alertasProximas30Dias[0].diasRestantes} d
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 truncate">
            {data.alertasProximas30Dias[0]?.titulo ?? 'Sin vencimientos próximos'}
          </p>
        </Link>
      </section>

      {/* AGENDA ABIERTA + ÁNIMO + PRÓXIMAS FECHAS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-reveal delay-2">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-end justify-between pb-3 border-b border-white/[0.08]">
            <div>
              <h2 className="font-display text-2xl uppercase font-semibold text-white">
                Hoy — {formatDateAR(data.hoyFecha)}
              </h2>
              <p className="text-xs text-neutral-500">
                Tocá el indicador para ciclar estado. Se sincroniza al instante con Hábitos.
              </p>
            </div>
            <Link href="/tareas" className="text-xs text-neutral-400 hover:text-white transition">
              Ver todas →
            </Link>
          </div>

          {data.hoy.tareas.length === 0 ? (
            <div className="py-10 text-center text-sm text-neutral-500">
              No tenés tareas agendadas para hoy.{' '}
              <Link href="/tareas" className="text-white underline">
                Crear una tarea
              </Link>
            </div>
          ) : (
            <div>
              {[...data.hoy.tareas]
                .sort((a, b) => (a.horaInicio || '99:99').localeCompare(b.horaInicio || '99:99'))
                .map((t) => {
                const meta = ESTADO_META[t.estado];
                const esf = ESFUERZO_META[t.tipoEsfuerzo];
                return (
                  <div
                    key={t.id}
                    className="sx-row py-3.5 px-2 rounded-lg flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleCycleTask(t.id, t.estado, t.habitoId !== null)}
                        title="Cambiar estado"
                        className={`w-4 h-4 rounded-full ${meta.bg} shrink-0 transition-transform hover:scale-125`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            href={`/tareas/${t.id}`}
                            className={`text-sm font-medium transition hover:underline ${
                              t.estado === 'completada' ? 'line-through text-neutral-500' : 'text-white'
                            }`}
                          >
                            {t.titulo}
                          </Link>
                          {t.habitoId && (
                            <span className="font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-neutral-300">
                              Hábito
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 font-mono-tech text-[11px] text-neutral-500 mt-0.5">
                          <span>{t.horaInicio || '--:--'}</span>
                          <span>{formatDuration(t.duracionMinutos)}</span>
                          <span>{esf.label}</span>
                          <span className="hidden sm:inline">
                            Pausa {t.descansoRecomendadoMin}m
                          </span>
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      estado={t.estado}
                      onClick={() => handleCycleTask(t.id, t.estado, t.habitoId !== null)}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-8">
          <div className="space-y-3">
            <h2 className="font-display text-xl uppercase font-semibold text-white">
              Estado de Ánimo
            </h2>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(ANIMO_META) as (keyof typeof ANIMO_META)[]).map((key) => {
                const active = data.hoy.animo?.animo === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSetAnimo(key)}
                    className={`px-3.5 py-2 rounded-full text-xs font-medium transition ${
                      active
                        ? 'bg-white text-black shadow-lg shadow-white/15'
                        : 'bg-white/[0.05] text-neutral-300 hover:bg-white/[0.12]'
                    }`}
                  >
                    {ANIMO_META[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/[0.07]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl uppercase font-semibold text-white">
                Próximas Fechas
              </h2>
              <Link href="/calendario" className="text-xs text-neutral-400 hover:text-white">
                Calendario →
              </Link>
            </div>
            <div className="space-y-2">
              {data.alertasProximas30Dias.length === 0 ? (
                <p className="text-xs text-neutral-500">Sin fechas clave en los próximos 30 días.</p>
              ) : (
                data.alertasProximas30Dias.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-2 py-2 border-b border-white/[0.05]"
                  >
                    <div>
                      <div className="text-sm text-white font-medium">{a.titulo}</div>
                      <div className="font-mono-tech text-[11px] text-neutral-500">
                        {formatDateAR(a.fecha)}
                      </div>
                    </div>
                    <span className="font-mono-tech text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full shrink-0">
                      En {a.diasRestantes} d
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      <DashboardCharts
        cumplimientoDiario30Dias={data.cumplimientoDiario30Dias}
        distribucionEstadosMes={data.distribucionEstadosMes}
        animoVsCumplimientoSemanal={data.animoVsCumplimientoSemanal}
      />

      {/* Modal CRUD de Citas Bíblicas */}
      <ModalShell
        open={citasModalOpen}
        title="Gestionar Citas Bíblicas"
        onClose={() => setCitasModalOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setCitasModalOpen(false)} className="sx-btn-ghost">
              Cerrar
            </button>
            <button type="button" onClick={() => openCitaForm()} className="sx-btn-solid">
              + Nueva cita
            </button>
          </>
        }
      >
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {citasList.map((c) => (
            <div
              key={c.id}
              className="p-3 rounded-xl bg-white/[0.04] flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-semibold text-white">
                  {c.referencia}{' '}
                  <span className="text-[10px] text-gold-300 font-mono-tech ml-1">
                    {TEMATICA_LABELS[c.tematica]}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">{c.texto}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openCitaForm(c)}
                  className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 transition"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteCita(c.id)}
                  className="p-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </ModalShell>

      <ModalShell
        open={citaFormOpen}
        title={editingCita ? 'Editar cita' : 'Nueva cita bíblica'}
        onClose={() => setCitaFormOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setCitaFormOpen(false)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button type="button" onClick={saveCita} className="sx-btn-solid">
              Guardar
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <input
            type="text"
            value={citaRef}
            onChange={(e) => setCitaRef(e.target.value)}
            placeholder="Ej. Filipenses 4:13"
            className="sx-input w-full px-3.5 py-2.5"
          />
          <select
            value={citaTem}
            onChange={(e) => setCitaTem(e.target.value as keyof typeof TEMATICA_LABELS)}
            className="sx-input w-full px-3 py-2.5"
          >
            {(Object.keys(TEMATICA_LABELS) as (keyof typeof TEMATICA_LABELS)[]).map((k) => (
              <option key={k} value={k}>
                {TEMATICA_LABELS[k]}
              </option>
            ))}
          </select>
          <textarea
            rows={3}
            value={citaTxt}
            onChange={(e) => setCitaTxt(e.target.value)}
            placeholder="Texto de la cita..."
            className="sx-input w-full px-3.5 py-2"
          />
        </div>
      </ModalShell>
    </div>
  );
}
