'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Check, FileDown, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import { formatDateAR, formatDuration } from '@/lib/format';
import { ANIMO_META, ESFUERZO_META, ESTADO_META } from '@/lib/ui-meta';

interface BloqueItem {
  id: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  descripcion: string;
}

interface TareaItem {
  id: number;
  titulo: string;
  descripcion: string;
  fecha: string;
  horaInicio: string | null;
  duracionMinutos: number;
  tipoEsfuerzo: keyof typeof ESFUERZO_META;
  intensidad: 'baja' | 'media' | 'alta';
  descansoRecomendadoMin: number;
  estado: keyof typeof ESTADO_META;
  habitoId: number | null;
  tareaPadreId: number | null;
}

interface DiaDetalle {
  fecha: string;
  label: string;
  bloquesLaborales: BloqueItem[];
  tareas: TareaItem[];
  animo: { animo: keyof typeof ANIMO_META; nota: string | null } | null;
}

interface PlanDetalle {
  id: number;
  semanaInicio: string;
  semanaFin: string;
  estado: 'borrador' | 'aceptada';
  observaciones: string | null;
  horasLaborales: number;
  cumplimientoPct: number;
  solapamientos: { fecha: string; tipo: string; mensaje: string }[];
  dias: DiaDetalle[];
}

interface HabitoSimple {
  id: number;
  nombre: string;
  horaSugerida: string | null;
  duracionMinutos: number;
  tipoEsfuerzo: keyof typeof ESFUERZO_META;
  intensidad: 'baja' | 'media' | 'alta';
}

export function PlanificacionDetailClient({
  initialPlan,
  tareasDisponibles,
  habitosActivos,
}: {
  initialPlan: PlanDetalle;
  tareasDisponibles: TareaItem[];
  habitosActivos: HabitoSimple[];
}) {
  const router = useRouter();
  const [plan, setPlan] = useState(initialPlan);
  const [selectedDate, setSelectedDate] = useState(initialPlan.dias[0]?.fecha ?? initialPlan.semanaInicio);
  const [showAllDays, setShowAllDays] = useState(false);

  // Modal + Actividad / Tarea / Hábito (3 pestañas idénticas al mockup)
  const [activityModalDay, setActivityModalDay] = useState<{ fecha: string; label: string } | null>(null);
  const [activityTab, setActivityTab] = useState<'nueva' | 'tareas' | 'habitos'>('nueva');
  const [newTitle, setNewTitle] = useState('');
  const [newHora, setNewHora] = useState('17:30');
  const [newDur, setNewDur] = useState(45);
  const [newEsf, setNewEsf] = useState<keyof typeof ESFUERZO_META>('mental');
  const [newInt, setNewInt] = useState<'baja' | 'media' | 'alta'>('media');

  // Modal CRUD Bloque laboral
  const [blockModal, setBlockModal] = useState<{ fecha: string; label: string; editing?: BloqueItem } | null>(null);
  const [blDesc, setBlDesc] = useState('');
  const [blIni, setBlIni] = useState('09:00');
  const [blFin, setBlFin] = useState('17:00');

  // Modal Editar / Eliminar tarea
  const [editingTask, setEditingTask] = useState<TareaItem | null>(null);
  const [deletingTask, setDeletingTask] = useState<TareaItem | null>(null);
  const [saving, setSaving] = useState(false);

  const reloadPlan = async () => {
    const res = await fetch(`/api/planificaciones/${plan.id}`);
    if (res.ok) setPlan(await res.json());
    router.refresh();
  };

  const handleSetTaskStatus = async (
    taskId: number,
    estado: keyof typeof ESTADO_META,
    isHabit: boolean
  ) => {
    const res = await fetch(`/api/tareas/${taskId}/estado`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado }),
    });
    if (!res.ok) {
      toast.error('Error al cambiar estado');
      return;
    }
    toast.success(
      isHabit
        ? `Sincronizado Tareas ↔ Hábitos → ${ESTADO_META[estado].label}`
        : `Estado → ${ESTADO_META[estado].label}`
    );
    await reloadPlan();
  };

  const handleSetAnimo = async (fecha: string, animo: keyof typeof ANIMO_META) => {
    const res = await fetch('/api/animo', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fecha, animo, planificacionId: plan.id }),
    });
    if (res.ok) {
      toast.success(`Ánimo registrado: ${ANIMO_META[animo].label}`);
      await reloadPlan();
    }
  };

  const handleCreateActivity = async () => {
    if (!activityModalDay || !newTitle.trim()) {
      toast.error('Ingresá un título para la actividad.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/tareas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: newTitle.trim(),
          descripcion: 'Actividad agregada en planificación semanal.',
          fecha: activityModalDay.fecha,
          horaInicio: newHora,
          duracionMinutos: newDur,
          tipoEsfuerzo: newEsf,
          intensidad: newInt,
          planificacionId: plan.id,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.error?.message || 'Error al crear actividad');
        return;
      }
      toast.success('Actividad agregada a la jornada');
      setNewTitle('');
      setActivityModalDay(null);
      await reloadPlan();
    } finally {
      setSaving(false);
    }
  };

  const handleAssignExistingTask = async (taskId: number, fecha: string) => {
    const res = await fetch(`/api/tareas/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fecha, planificacionId: plan.id }),
    });
    if (res.ok) {
      toast.success('Tarea asignada al día');
      await reloadPlan();
    }
  };

  const handleIncludeHabit = async (h: HabitoSimple, fecha: string) => {
    const res = await fetch('/api/tareas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        titulo: h.nombre,
        descripcion: 'Hábito proyectado en planificación semanal.',
        fecha,
        horaInicio: h.horaSugerida || '18:00',
        duracionMinutos: h.duracionMinutos,
        tipoEsfuerzo: h.tipoEsfuerzo,
        intensidad: h.intensidad,
        habitoId: h.id,
        planificacionId: plan.id,
      }),
    });
    if (res.ok) {
      toast.success(`Hábito «${h.nombre}» incluido`);
      await reloadPlan();
    }
  };

  const openBlockEditor = (fecha: string, label: string, editing?: BloqueItem) => {
    setBlockModal({ fecha, label, editing });
    setBlDesc(editing?.descripcion ?? '');
    setBlIni(editing?.horaInicio ?? '09:00');
    setBlFin(editing?.horaFin ?? '17:00');
  };

  const handleSaveBlock = async () => {
    if (!blockModal) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/planificaciones/${plan.id}/bloques`, {
        method: blockModal.editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          blockModal.editing
            ? {
                bloqueId: blockModal.editing.id,
                fecha: blockModal.fecha,
                horaInicio: blIni,
                horaFin: blFin,
                descripcion: blDesc || 'Jornada laboral',
              }
            : {
                fecha: blockModal.fecha,
                horaInicio: blIni,
                horaFin: blFin,
                descripcion: blDesc || 'Jornada laboral',
              }
        ),
      });
      if (!res.ok) {
        toast.error('No se pudo guardar el bloque laboral.');
        return;
      }
      toast.success('Horario laboral guardado');
      setBlockModal(null);
      await reloadPlan();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBlock = async (bloqueId: number) => {
    const res = await fetch(`/api/planificaciones/${plan.id}/bloques?bloqueId=${bloqueId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast.success('Bloque laboral eliminado');
      await reloadPlan();
    }
  };

  const handleAcceptDraft = async () => {
    const res = await fetch(`/api/planificaciones/${plan.id}/aceptar`, { method: 'POST' });
    if (res.ok) {
      toast.success('Planificación aceptada');
      await reloadPlan();
    }
  };

  const handleSaveTaskEdit = async () => {
    if (!editingTask) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/tareas/${editingTask.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: editingTask.titulo,
          fecha: editingTask.fecha,
          horaInicio: editingTask.horaInicio,
          duracionMinutos: editingTask.duracionMinutos,
          tipoEsfuerzo: editingTask.tipoEsfuerzo,
          intensidad: editingTask.intensidad,
        }),
      });
      if (res.ok) {
        toast.success('Actividad actualizada');
        setEditingTask(null);
        await reloadPlan();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;
    const res = await fetch(`/api/tareas/${deletingTask.id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Actividad eliminada');
      setDeletingTask(null);
      await reloadPlan();
    }
  };

  const visibleDays = showAllDays
    ? plan.dias
    : plan.dias.filter((d) => d.fecha === selectedDate);

  const visibleSolapamientos = showAllDays
    ? plan.solapamientos
    : plan.solapamientos.filter((s) => s.fecha === selectedDate);

  const currentModalDayObj = activityModalDay
    ? plan.dias.find((d) => d.fecha === activityModalDay.fecha)
    : null;
  const idsEnDia = new Set(currentModalDayObj?.tareas.map((t) => t.id) ?? []);
  const habIdsEnDia = new Set(
    currentModalDayObj?.tareas.map((t) => t.habitoId).filter((v): v is number => v !== null) ?? []
  );

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-reveal">
      <PageHeader
        backHref="/planificacion"
        backLabel="Historial semanal"
        title={`Semana ${formatDateAR(plan.semanaInicio)} al ${formatDateAR(plan.semanaFin)}`}
        description={`Cumplimiento ${plan.cumplimientoPct}% · ${plan.horasLaborales} h laborales · Estado: ${plan.estado.toUpperCase()}`}
        actions={
          <>
            {plan.estado === 'borrador' && (
              <button type="button" onClick={handleAcceptDraft} className="sx-btn-solid">
                <Check className="w-3.5 h-3.5" /> Aceptar semana
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAllDays((v) => !v)}
              className="sx-btn-ghost"
            >
              {showAllDays ? 'Enfocar 1 día' : 'Ver 7 días'}
            </button>
            <a
              href={`/api/planificaciones/${plan.id}/exportar-pdf`}
              className="sx-btn"
            >
              <FileDown className="w-3.5 h-3.5" /> Exportar PDF
            </a>
          </>
        }
      />

      {/* Tira horizontal interactiva Lun–Dom (idéntica al mockup) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {plan.dias.map((d) => {
          const active = !showAllDays && selectedDate === d.fecha;
          const [shortDay] = d.label.split(' ');
          const dayNum = d.fecha.slice(8, 10);
          return (
            <button
              key={d.fecha}
              type="button"
              onClick={() => {
                setShowAllDays(false);
                setSelectedDate(d.fecha);
              }}
              className={`flex-1 min-w-[78px] py-3 px-3 rounded-2xl text-center transition ${
                active
                  ? 'bg-white text-black shadow-lg shadow-white/15'
                  : 'bg-white/[0.04] text-neutral-300 hover:bg-white/[0.09]'
              }`}
            >
              <div
                className={`font-mono-tech text-[10px] uppercase ${
                  active ? 'text-black/60' : 'text-neutral-500'
                }`}
              >
                {shortDay.slice(0, 3)}
              </div>
              <div className="font-display text-2xl font-bold leading-tight">{dayNum}</div>
              <div
                className={`font-mono-tech text-[10px] mt-0.5 ${
                  active ? 'text-black/70' : 'text-neutral-500'
                }`}
              >
                {d.tareas.length} act.
              </div>
            </button>
          );
        })}
      </div>

      {/* Solapamientos horarios (RF-TA7) */}
      {visibleSolapamientos.length > 0 && (
        <div className="space-y-2">
          {visibleSolapamientos.map((s, idx) => (
            <div
              key={idx}
              className="px-4 py-3 rounded-xl bg-amber-500/10 text-amber-300 text-xs flex items-center gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                <strong>{formatDateAR(s.fecha)}:</strong> {s.mensaje}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Detalle por día */}
      <div className="space-y-10">
        {visibleDays.map((d) => (
          <div key={d.fecha} className="space-y-5 animate-reveal">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <h2 className="font-display text-2xl uppercase font-semibold text-white">
                {d.label}
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setActivityTab('nueva');
                    setActivityModalDay({ fecha: d.fecha, label: d.label });
                  }}
                  className="sx-btn-solid py-1.5 px-4 text-[10px]"
                >
                  + Actividad / Tarea / Hábito
                </button>
                <button
                  type="button"
                  onClick={() => openBlockEditor(d.fecha, d.label)}
                  className="sx-btn-ghost py-1.5 px-3 text-[10px]"
                >
                  + Horario laboral
                </button>
                <select
                  value={d.animo?.animo ?? ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      handleSetAnimo(d.fecha, e.target.value as keyof typeof ANIMO_META);
                    }
                  }}
                  className="sx-input text-xs px-3 py-1.5 font-mono-tech"
                >
                  <option value="">Ánimo del día...</option>
                  {(Object.keys(ANIMO_META) as (keyof typeof ANIMO_META)[]).map((k) => (
                    <option key={k} value={k}>
                      Ánimo: {ANIMO_META[k].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bloques laborales con CRUD inline */}
            {d.bloquesLaborales.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {d.bloquesLaborales.map((b) => (
                  <div
                    key={b.id}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] font-mono-tech text-[11px] text-neutral-300"
                  >
                    <span className="text-white font-semibold">
                      {b.horaInicio}–{b.horaFin}
                    </span>
                    <span className="text-white/25">·</span>
                    <span>{b.descripcion}</span>
                    <button
                      type="button"
                      onClick={() => openBlockEditor(d.fecha, d.label, b)}
                      className="text-neutral-400 hover:text-white ml-1"
                      title="Editar bloque"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlock(b.id)}
                      className="text-neutral-500 hover:text-rose-400"
                      title="Eliminar bloque"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Tareas y hábitos del día */}
            {d.tareas.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-neutral-500">
                  Todavía no hay actividades cargadas para este día.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActivityTab('nueva');
                    setActivityModalDay({ fecha: d.fecha, label: d.label });
                  }}
                  className="sx-btn"
                >
                  Agregar actividad, tarea o hábito
                </button>
              </div>
            ) : (
              <div>
                {d.tareas.map((t) => {
                  const st = ESTADO_META[t.estado];
                  return (
                    <div
                      key={t.id}
                      className="sx-row py-3.5 px-2 rounded-lg flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full ${st.dot} shrink-0`} />
                        <span className="text-sm text-white truncate">{t.titulo}</span>
                        <span className="font-mono-tech text-[11px] text-neutral-500 shrink-0">
                          {t.horaInicio || '--:--'} · {formatDuration(t.duracionMinutos)}
                        </span>
                        {t.habitoId && (
                          <span className="font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-neutral-300">
                            Hábito
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleSetTaskStatus(t.id, 'completada', t.habitoId !== null)
                          }
                          title="Completada"
                          className={`w-7 h-7 rounded-full text-xs transition ${
                            t.estado === 'completada'
                              ? 'bg-emerald-500 text-black font-bold'
                              : 'bg-white/[0.05] text-emerald-400 hover:bg-emerald-500/20'
                          }`}
                        >
                          ✓
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSetTaskStatus(t.id, 'a_medias', t.habitoId !== null)
                          }
                          title="A medias"
                          className={`w-7 h-7 rounded-full text-xs transition ${
                            t.estado === 'a_medias'
                              ? 'bg-amber-500 text-black font-bold'
                              : 'bg-white/[0.05] text-amber-400 hover:bg-amber-500/20'
                          }`}
                        >
                          ~
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSetTaskStatus(t.id, 'incompleta', t.habitoId !== null)
                          }
                          title="Incompleta"
                          className={`w-7 h-7 rounded-full text-xs transition ${
                            t.estado === 'incompleta'
                              ? 'bg-rose-500 text-black font-bold'
                              : 'bg-white/[0.05] text-rose-400 hover:bg-rose-500/20'
                          }`}
                        >
                          ✕
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTask({ ...t })}
                          title="Editar"
                          className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white hover:text-black text-neutral-300 flex items-center justify-center transition"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTask(t)}
                          title="Eliminar"
                          className="w-7 h-7 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white flex items-center justify-center transition"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal 3 pestañas: Crear nueva / Seleccionar Tareas / Incluir Hábitos */}
      <ModalShell
        open={!!activityModalDay}
        title={`Agregar a ${activityModalDay?.label ?? ''}`}
        onClose={() => setActivityModalDay(null)}
        footer={
          activityTab === 'nueva' ? (
            <>
              <button
                type="button"
                onClick={() => setActivityModalDay(null)}
                className="sx-btn-ghost"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleCreateActivity}
                className="sx-btn-solid"
              >
                {saving ? 'Agregando...' : 'Agregar'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setActivityModalDay(null)}
              className="sx-btn-ghost"
            >
              Cerrar
            </button>
          )
        }
      >
        <div className="flex bg-white/[0.05] p-1 rounded-full mb-3">
          {(
            [
              ['nueva', '+ Nueva'],
              ['tareas', 'Tareas'],
              ['habitos', 'Hábitos'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setActivityTab(k)}
              className={`flex-1 py-1.5 rounded-full text-xs font-medium transition ${
                activityTab === k ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {activityTab === 'nueva' && (
          <div className="space-y-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Actividad o tarea nueva..."
              className="sx-input w-full px-3.5 py-2.5"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="time"
                value={newHora}
                onChange={(e) => setNewHora(e.target.value)}
                className="sx-input px-3 py-2 font-mono-tech"
              />
              <input
                type="number"
                value={newDur}
                min={5}
                step={5}
                onChange={(e) => setNewDur(Number(e.target.value))}
                className="sx-input px-3 py-2 font-mono-tech"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={newEsf}
                onChange={(e) => setNewEsf(e.target.value as keyof typeof ESFUERZO_META)}
                className="sx-input px-3 py-2"
              >
                <option value="mental">Mental</option>
                <option value="fisico">Físico</option>
                <option value="ligero">Ligero</option>
                <option value="mixto">Mixto</option>
              </select>
              <select
                value={newInt}
                onChange={(e) => setNewInt(e.target.value as 'baja' | 'media' | 'alta')}
                className="sx-input px-3 py-2"
              >
                <option value="baja">Baja (10m desc.)</option>
                <option value="media">Media (15m desc.)</option>
                <option value="alta">Alta (25–30m desc.)</option>
              </select>
            </div>
          </div>
        )}

        {activityTab === 'tareas' && activityModalDay && (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {tareasDisponibles.filter((t) => !t.habitoId).map((t) => {
              const ya = idsEnDia.has(t.id);
              return (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-white/[0.04] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-white font-medium truncate">{t.titulo}</div>
                    <div className="font-mono-tech text-[10px] text-neutral-500">
                      {formatDateAR(t.fecha)} · {t.horaInicio || '--:--'}
                    </div>
                  </div>
                  {ya ? (
                    <span className="text-emerald-400 text-[10px] font-mono-tech">EN DÍA</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAssignExistingTask(t.id, activityModalDay.fecha)}
                      className="sx-btn py-1 px-3 text-[10px]"
                    >
                      Sumar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activityTab === 'habitos' && activityModalDay && (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {habitosActivos.map((h) => {
              const ya = habIdsEnDia.has(h.id);
              return (
                <div
                  key={h.id}
                  className="p-3 rounded-xl bg-white/[0.04] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-white font-medium truncate">{h.nombre}</div>
                    <div className="font-mono-tech text-[10px] text-neutral-500">
                      {h.horaSugerida || '--:--'} · {formatDuration(h.duracionMinutos)}
                    </div>
                  </div>
                  {ya ? (
                    <span className="text-emerald-400 text-[10px] font-mono-tech">INCLUIDO</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleIncludeHabit(h, activityModalDay.fecha)}
                      className="sx-btn py-1 px-3 text-[10px]"
                    >
                      Incluir
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ModalShell>

      {/* Modal Bloque laboral CRUD */}
      <ModalShell
        open={!!blockModal}
        title={blockModal?.editing ? 'Editar horario laboral' : 'Nuevo horario laboral'}
        onClose={() => setBlockModal(null)}
        footer={
          <>
            <button type="button" onClick={() => setBlockModal(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveBlock}
              className="sx-btn-solid"
            >
              Guardar
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Descripción / Sede">
            <input
              type="text"
              value={blDesc}
              onChange={(e) => setBlDesc(e.target.value)}
              placeholder="Ej. Turno Mañana — Oficina Central"
              className="sx-input w-full px-3.5 py-2.5"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label="Desde">
              <input
                type="time"
                value={blIni}
                onChange={(e) => setBlIni(e.target.value)}
                className="sx-input w-full px-3 py-2 font-mono-tech"
              />
            </FormField>
            <FormField label="Hasta">
              <input
                type="time"
                value={blFin}
                onChange={(e) => setBlFin(e.target.value)}
                className="sx-input w-full px-3 py-2 font-mono-tech"
              />
            </FormField>
          </div>
        </div>
      </ModalShell>

      {/* Modal Editar Actividad */}
      <ModalShell
        open={!!editingTask}
        title="Editar actividad"
        onClose={() => setEditingTask(null)}
        footer={
          <>
            <button type="button" onClick={() => setEditingTask(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveTaskEdit}
              className="sx-btn-solid"
            >
              Guardar
            </button>
          </>
        }
      >
        {editingTask && (
          <div className="space-y-3">
            <input
              type="text"
              value={editingTask.titulo}
              onChange={(e) => setEditingTask({ ...editingTask, titulo: e.target.value })}
              className="sx-input w-full px-3.5 py-2.5"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="date"
                value={editingTask.fecha}
                onChange={(e) => setEditingTask({ ...editingTask, fecha: e.target.value })}
                className="sx-input px-2.5 py-2 font-mono-tech"
              />
              <input
                type="time"
                value={editingTask.horaInicio || '10:00'}
                onChange={(e) => setEditingTask({ ...editingTask, horaInicio: e.target.value })}
                className="sx-input px-2.5 py-2 font-mono-tech"
              />
              <input
                type="number"
                value={editingTask.duracionMinutos}
                onChange={(e) =>
                  setEditingTask({ ...editingTask, duracionMinutos: Number(e.target.value) })
                }
                className="sx-input px-2.5 py-2 font-mono-tech"
              />
            </div>
          </div>
        )}
      </ModalShell>

      <ConfirmDialog
        open={!!deletingTask}
        title="Eliminar actividad"
        description={`¿Eliminar «${deletingTask?.titulo ?? ''}»?`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeletingTask(null)}
        onConfirm={handleDeleteTask}
      />
    </div>
  );
}
