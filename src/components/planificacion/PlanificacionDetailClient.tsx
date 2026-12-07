'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Briefcase, Check, Clock, FileDown, FileUp, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import { formatDateAR, formatDuration } from '@/lib/format';
import { ANIMO_META, ESFUERZO_META, ESTADO_META } from '@/lib/ui-meta';
import type { PrioridadItem } from '@/components/prioridades/PrioridadesClient';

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

interface SolapamientoItem {
  id: string;
  fecha: string;
  tipo: string;
  mensaje: string;
}

interface PlanDetalle {
  id: number;
  semanaInicio: string;
  semanaFin: string;
  estado: 'borrador' | 'aceptada';
  observaciones: string | null;
  horasLaborales: number;
  cumplimientoPct: number;
  solapamientos: SolapamientoItem[];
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

const DISMISSED_WARNINGS_KEY = 'sigth-dismissed-warnings';

function calcCumplimiento(dias: DiaDetalle[]): number {
  const all = dias.flatMap((d) => d.tareas);
  if (all.length === 0) return 0;
  const puntos = all.reduce(
    (acc, t) => acc + (t.estado === 'completada' ? 1 : t.estado === 'a_medias' ? 0.5 : 0),
    0
  );
  return Math.round((puntos / all.length) * 100);
}

function calcHorasLaborales(dias: DiaDetalle[]): number {
  const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const totalMin = dias
    .flatMap((d) => d.bloquesLaborales)
    .reduce((acc, b) => acc + Math.max(0, toMin(b.horaFin) - toMin(b.horaInicio)), 0);
  return Math.round((totalMin / 60) * 10) / 10;
}

export function PlanificacionDetailClient({
  initialPlan,
  tareasDisponibles,
  habitosActivos,
  prioridadesIniciales,
  aliasPdf,
}: {
  initialPlan: PlanDetalle;
  tareasDisponibles: TareaItem[];
  habitosActivos: HabitoSimple[];
  prioridadesIniciales: PrioridadItem[];
  aliasPdf: string[];
}) {
  const [plan, setPlan] = useState(initialPlan);
  const [prioridades, setPrioridades] = useState(prioridadesIniciales);
  const [tareasList, setTareasList] = useState(tareasDisponibles);
  const [selectedDate, setSelectedDate] = useState(
    initialPlan.dias[0]?.fecha ?? initialPlan.semanaInicio
  );
  const [showAllDays, setShowAllDays] = useState(false);

  // Advertencias ignoradas (persistidas en localStorage)
  const [dismissedWarnings, setDismissedWarnings] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DISMISSED_WARNINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setDismissedWarnings(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistDismissed = (next: string[]) => {
    setDismissedWarnings(next);
    try {
      localStorage.setItem(DISMISSED_WARNINGS_KEY, JSON.stringify(next.slice(-300)));
    } catch {
      // ignore storage errors
    }
  };

  const dismissWarning = (warningId: string) => {
    if (dismissedWarnings.includes(warningId)) return;
    persistDismissed([...dismissedWarnings, warningId]);
  };

  const dismissManyWarnings = (ids: string[]) => {
    const merged = Array.from(new Set([...dismissedWarnings, ...ids]));
    persistDismissed(merged);
  };

  // Panel lateral "Armar mi semana" (Prioridades / Tareas / Hábitos siempre visibles)
  const [drawerTab, setDrawerTab] = useState<'prioridades' | 'tareas' | 'habitos'>('prioridades');
  const [quickPrioTitle, setQuickPrioTitle] = useState('');
  const [quickPrioNivel, setQuickPrioNivel] = useState<'alta' | 'media' | 'baja'>('alta');

  // Modal subir PDF o Foto laboral directo en la semana
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [nombreBuscarPdf, setNombreBuscarPdf] = useState(aliasPdf.join(', '));
  const [uploadingPdf, setUploadingPdf] = useState(false);

  // Modal + Actividad nueva
  const [newActivityDay, setNewActivityDay] = useState<{ fecha: string; label: string } | null>(null);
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

  const reloadPlanOnly = async () => {
    const pRes = await fetch(`/api/planificaciones/${plan.id}`);
    if (pRes.ok) setPlan(await pRes.json());
  };

  const activeDayObj = plan.dias.find((d) => d.fecha === selectedDate) ?? plan.dias[0];
  const idsEnDia = new Set(activeDayObj?.tareas.map((t) => t.id) ?? []);
  const habIdsEnDia = new Set(
    activeDayObj?.tareas.map((t) => t.habitoId).filter((v): v is number => v !== null) ?? []
  );

  // Optimistic UI: cambio de estado instantáneo
  const handleSetTaskStatus = async (
    taskId: number,
    estado: keyof typeof ESTADO_META,
    isHabit: boolean
  ) => {
    const prevPlan = plan;
    setPlan((curr) => {
      const nextDias = curr.dias.map((d) => ({
        ...d,
        tareas: d.tareas.map((t) => (t.id === taskId ? { ...t, estado } : t)),
      }));
      return { ...curr, dias: nextDias, cumplimientoPct: calcCumplimiento(nextDias) };
    });
    toast.success(
      isHabit
        ? `Sincronizado con Hábitos → ${ESTADO_META[estado].label}`
        : `Estado → ${ESTADO_META[estado].label}`
    );

    try {
      const res = await fetch(`/api/tareas/${taskId}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      });
      if (!res.ok) {
        setPlan(prevPlan);
        toast.error('No se pudo guardar el estado.');
      }
    } catch {
      setPlan(prevPlan);
      toast.error('Error de conexión al guardar estado.');
    }
  };

  // Optimistic UI: registro de ánimo instantáneo
  const handleSetAnimo = async (fecha: string, animo: keyof typeof ANIMO_META) => {
    const prevPlan = plan;
    setPlan((curr) => ({
      ...curr,
      dias: curr.dias.map((d) =>
        d.fecha === fecha ? { ...d, animo: { animo, nota: d.animo?.nota ?? null } } : d
      ),
    }));
    toast.success(`Ánimo registrado: ${ANIMO_META[animo].label}`);

    try {
      const res = await fetch('/api/animo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha, animo, planificacionId: plan.id }),
      });
      if (!res.ok) {
        setPlan(prevPlan);
        toast.error('No se pudo guardar el estado de ánimo.');
      }
    } catch {
      setPlan(prevPlan);
      toast.error('Error de conexión al guardar ánimo.');
    }
  };

  const addTaskIntoPlanState = (created: TareaItem) => {
    setPlan((curr) => {
      const nextDias = curr.dias.map((d) =>
        d.fecha === created.fecha
          ? {
              ...d,
              tareas: [...d.tareas.filter((x) => x.id !== created.id), created].sort((a, b) =>
                (a.horaInicio || '99:99').localeCompare(b.horaInicio || '99:99')
              ),
            }
          : d
      );
      return { ...curr, dias: nextDias, cumplimientoPct: calcCumplimiento(nextDias) };
    });
  };

  const handleCreateActivity = async () => {
    if (!newActivityDay || !newTitle.trim()) {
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
          fecha: newActivityDay.fecha,
          horaInicio: newHora,
          duracionMinutos: newDur,
          tipoEsfuerzo: newEsf,
          intensidad: newInt,
          planificacionId: plan.id,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'Error al crear actividad');
        return;
      }
      if (json.tarea) {
        addTaskIntoPlanState(json.tarea as TareaItem);
        setTareasList((prev) => [json.tarea as TareaItem, ...prev]);
      }
      toast.success('Actividad agregada a la jornada');
      setNewTitle('');
      setNewActivityDay(null);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddPrioridad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrioTitle.trim()) return;
    const titleToAdd = quickPrioTitle.trim();
    setQuickPrioTitle('');
    const res = await fetch('/api/prioridades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        titulo: titleToAdd,
        nivel: quickPrioNivel,
        fechaObjetivo: selectedDate,
      }),
    });
    if (res.ok) {
      const created = (await res.json()) as PrioridadItem;
      setPrioridades((prev) => [created, ...prev]);
      toast.success('Prioridad agregada');
    } else {
      toast.error('No se pudo agregar la prioridad.');
    }
  };

  const handleAddPrioridadToDay = async (p: PrioridadItem) => {
    // Actualizar estado local de prioridad al instante
    setPrioridades((prev) =>
      prev.map((item) => (item.id === p.id ? { ...item, estado: 'en_progreso' } : item))
    );

    const [taskRes] = await Promise.all([
      fetch('/api/tareas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: p.titulo,
          descripcion: p.descripcion || 'Agendada desde Lista de Prioridades.',
          fecha: selectedDate,
          horaInicio: '10:00',
          duracionMinutos: 45,
          tipoEsfuerzo: 'mental',
          intensidad: p.nivel === 'alta' ? 'alta' : p.nivel === 'media' ? 'media' : 'baja',
          planificacionId: plan.id,
        }),
      }),
      fetch(`/api/prioridades/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: 'en_progreso' }),
      }),
    ]);

    if (taskRes.ok) {
      const json = await taskRes.json().catch(() => ({}));
      if (json.tarea) {
        addTaskIntoPlanState(json.tarea as TareaItem);
      }
      toast.success(`Prioridad «${p.titulo}» sumada al ${formatDateAR(selectedDate)}`);
    } else {
      toast.error('No se pudo sumar la prioridad al día.');
    }
  };

  const handleAssignExistingTask = async (task: TareaItem) => {
    const prevPlan = plan;
    const prevTareas = tareasList;
    const movedTask: TareaItem = { ...task, fecha: selectedDate };

    // Optimistic UI: quitar de otro día si estaba y mover a selectedDate
    setPlan((curr) => {
      const nextDias = curr.dias.map((d) => {
        const filtered = d.tareas.filter((t) => t.id !== task.id);
        if (d.fecha !== selectedDate) return { ...d, tareas: filtered };
        return {
          ...d,
          tareas: [...filtered, movedTask].sort((a, b) =>
            (a.horaInicio || '99:99').localeCompare(b.horaInicio || '99:99')
          ),
        };
      });
      return { ...curr, dias: nextDias, cumplimientoPct: calcCumplimiento(nextDias) };
    });
    setTareasList((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, fecha: selectedDate } : t))
    );
    toast.success(`Tarea asignada al ${formatDateAR(selectedDate)}`);

    try {
      const res = await fetch(`/api/tareas/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha: selectedDate, planificacionId: plan.id }),
      });
      if (!res.ok) {
        setPlan(prevPlan);
        setTareasList(prevTareas);
        toast.error('No se pudo mover la tarea.');
      }
    } catch {
      setPlan(prevPlan);
      setTareasList(prevTareas);
      toast.error('Error de conexión.');
    }
  };

  const handleIncludeHabit = async (h: HabitoSimple) => {
    const res = await fetch('/api/tareas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        titulo: h.nombre,
        descripcion: 'Hábito colocado manualmente en la planificación semanal.',
        fecha: selectedDate,
        horaInicio: h.horaSugerida || '18:00',
        duracionMinutos: h.duracionMinutos,
        tipoEsfuerzo: h.tipoEsfuerzo,
        intensidad: h.intensidad,
        habitoId: h.id,
        planificacionId: plan.id,
      }),
    });
    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      if (json.tarea) {
        addTaskIntoPlanState(json.tarea as TareaItem);
      }
      toast.success(`Hábito «${h.nombre}» incluido en ${formatDateAR(selectedDate)}`);
    } else {
      toast.error('No se pudo incluir el hábito.');
    }
  };

  const handleUploadPdfDirect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    try {
      const form = new FormData();
      form.append('archivo', file);
      form.append('semanaInicio', plan.semanaInicio);
      form.append('permitirActualizarAceptada', 'true');
      if (nombreBuscarPdf.trim()) form.append('nombreBuscar', nombreBuscarPdf.trim());

      const res = await fetch('/api/planificaciones/importar-pdf', {
        method: 'POST',
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.error?.message || 'No se pudo procesar el archivo.');
        return;
      }
      toast.success(`Horarios laborales extraídos de ${file.name}`);
      setPdfModalOpen(false);
      await reloadPlanOnly();
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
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
      if (res.ok) {
        const saved = (await res.json()) as BloqueItem;
        setPlan((curr) => {
          const nextDias = curr.dias.map((d) => {
            if (d.fecha !== blockModal.fecha) return d;
            const list = blockModal.editing
              ? d.bloquesLaborales.map((b) => (b.id === saved.id ? saved : b))
              : [...d.bloquesLaborales, saved];
            return {
              ...d,
              bloquesLaborales: list.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)),
            };
          });
          return { ...curr, dias: nextDias, horasLaborales: calcHorasLaborales(nextDias) };
        });
        toast.success('Horario laboral guardado');
        setBlockModal(null);
      } else {
        toast.error('No se pudo guardar el horario laboral.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBlock = async (bloqueId: number) => {
    const prevPlan = plan;
    setPlan((curr) => {
      const nextDias = curr.dias.map((d) => ({
        ...d,
        bloquesLaborales: d.bloquesLaborales.filter((b) => b.id !== bloqueId),
      }));
      return {
        ...curr,
        dias: nextDias,
        horasLaborales: calcHorasLaborales(nextDias),
        solapamientos: curr.solapamientos.filter((s) => !s.id.endsWith(`:${bloqueId}`)),
      };
    });
    toast.success('Bloque laboral eliminado');

    try {
      const res = await fetch(`/api/planificaciones/${plan.id}/bloques?bloqueId=${bloqueId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setPlan(prevPlan);
        toast.error('No se pudo eliminar el bloque laboral.');
      }
    } catch {
      setPlan(prevPlan);
      toast.error('Error de conexión.');
    }
  };

  const handleAcceptDraft = async () => {
    const prevEstado = plan.estado;
    setPlan((curr) => ({ ...curr, estado: 'aceptada' }));
    const res = await fetch(`/api/planificaciones/${plan.id}/aceptar`, { method: 'POST' });
    if (res.ok) {
      toast.success('Planificación aceptada');
    } else {
      setPlan((curr) => ({ ...curr, estado: prevEstado }));
      toast.error('No se pudo aceptar la planificación.');
    }
  };

  const handleSaveTaskEdit = async () => {
    if (!editingTask) return;
    const target = editingTask;
    const prevPlan = plan;
    setEditingTask(null);

    // Optimistic update en plan.dias
    setPlan((curr) => {
      const nextDias = curr.dias.map((d) => {
        const without = d.tareas.filter((t) => t.id !== target.id);
        if (d.fecha !== target.fecha) return { ...d, tareas: without };
        return {
          ...d,
          tareas: [...without, target].sort((a, b) =>
            (a.horaInicio || '99:99').localeCompare(b.horaInicio || '99:99')
          ),
        };
      });
      return { ...curr, dias: nextDias, cumplimientoPct: calcCumplimiento(nextDias) };
    });
    setTareasList((prev) => prev.map((t) => (t.id === target.id ? { ...t, ...target } : t)));
    toast.success('Actividad actualizada');

    try {
      const res = await fetch(`/api/tareas/${target.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: target.titulo,
          fecha: target.fecha,
          horaInicio: target.horaInicio,
          duracionMinutos: target.duracionMinutos,
          tipoEsfuerzo: target.tipoEsfuerzo,
          intensidad: target.intensidad,
        }),
      });
      if (!res.ok) {
        setPlan(prevPlan);
        toast.error('No se pudo guardar la edición.');
      }
    } catch {
      setPlan(prevPlan);
      toast.error('Error de conexión.');
    }
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;
    const target = deletingTask;
    const prevPlan = plan;
    const prevTareas = tareasList;
    setDeletingTask(null);

    setPlan((curr) => {
      const nextDias = curr.dias.map((d) => ({
        ...d,
        tareas: d.tareas.filter((t) => t.id !== target.id),
      }));
      return {
        ...curr,
        dias: nextDias,
        cumplimientoPct: calcCumplimiento(nextDias),
        solapamientos: curr.solapamientos.filter((s) => !s.id.includes(`:${target.id}:`) && !s.id.endsWith(`:${target.id}`)),
      };
    });
    setTareasList((prev) => prev.filter((t) => t.id !== target.id));
    toast.success('Actividad eliminada');

    try {
      const res = await fetch(`/api/tareas/${target.id}`, { method: 'DELETE' });
      if (!res.ok) {
        setPlan(prevPlan);
        setTareasList(prevTareas);
        toast.error('No se pudo eliminar la actividad.');
      }
    } catch {
      setPlan(prevPlan);
      setTareasList(prevTareas);
      toast.error('Error de conexión.');
    }
  };

  const visibleDays = showAllDays
    ? plan.dias
    : plan.dias.filter((d) => d.fecha === selectedDate);

  const visibleSolapamientos = (
    showAllDays ? plan.solapamientos : plan.solapamientos.filter((s) => s.fecha === selectedDate)
  ).filter((s) => !dismissedWarnings.includes(s.id));

  const prioridadesActivas = prioridades.filter((p) => p.estado !== 'completada');

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-reveal">
      <PageHeader
        backHref="/planificacion"
        backLabel="Historial semanal"
        title={`Semana ${formatDateAR(plan.semanaInicio)} al ${formatDateAR(plan.semanaFin)}`}
        description={`Cumplimiento ${plan.cumplimientoPct}% · ${plan.horasLaborales} h laborales · Colocá manualmente prioridades, tareas y hábitos`}
        actions={
          <>
            {plan.estado === 'borrador' && (
              <button type="button" onClick={handleAcceptDraft} className="sx-btn-solid">
                <Check className="w-3.5 h-3.5" /> Aceptar semana
              </button>
            )}
            <button type="button" onClick={() => setPdfModalOpen(true)} className="sx-btn">
              <FileUp className="w-3.5 h-3.5" /> Horarios (PDF / Foto)
            </button>
            <button
              type="button"
              onClick={() => setShowAllDays((v) => !v)}
              className="sx-btn-ghost"
            >
              {showAllDays ? 'Enfocar 1 día' : 'Ver 7 días'}
            </button>
            <a href={`/api/planificaciones/${plan.id}/exportar-pdf`} className="sx-btn-ghost">
              <FileDown className="w-3.5 h-3.5" /> Exportar
            </a>
          </>
        }
      />

      {/* Tira horizontal interactiva Lun–Dom */}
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

      {/* Solapamientos horarios con botón "Ignorar advertencia" */}
      {visibleSolapamientos.length > 0 && (
        <div className="space-y-2">
          {visibleSolapamientos.length > 1 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => dismissManyWarnings(visibleSolapamientos.map((s) => s.id))}
                className="font-mono-tech text-[10px] uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/15 hover:bg-amber-500/30 text-amber-200 transition"
              >
                Ignorar todas ({visibleSolapamientos.length})
              </button>
            </div>
          )}
          {visibleSolapamientos.map((s) => (
            <div
              key={s.id}
              className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong>{formatDateAR(s.fecha)}:</strong> {s.mensaje}
                </span>
              </div>
              <button
                type="button"
                onClick={() => dismissWarning(s.id)}
                className="inline-flex items-center gap-1.5 self-end sm:self-center shrink-0 px-3 py-1.5 rounded-full bg-amber-400/15 hover:bg-amber-400 hover:text-black text-amber-200 font-mono-tech text-[10px] uppercase tracking-wider transition"
              >
                <X className="w-3 h-3" /> Ignorar advertencia
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Layout 2 columnas: Izquierda Jornada + Derecha Centro de Recursos (Prioridades, Tareas, Hábitos) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Columna izquierda: Día(s) de la semana */}
        <div className="lg:col-span-8 space-y-10">
          {visibleDays.map((d) => (
            <div key={d.fecha} className="space-y-5 animate-reveal">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                <h2 className="font-display text-2xl uppercase font-semibold text-white">
                  {d.label}
                </h2>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setNewActivityDay({ fecha: d.fecha, label: d.label })}
                    className="sx-btn-solid py-1.5 px-4 text-[10px]"
                  >
                    + Nueva actividad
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
                    <option value="">Ánimo...</option>
                    {(Object.keys(ANIMO_META) as (keyof typeof ANIMO_META)[]).map((k) => (
                      <option key={k} value={k}>
                        Ánimo: {ANIMO_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {d.bloquesLaborales.length === 0 && d.tareas.length === 0 ? (
                <div className="py-10 text-center space-y-2 sx-surface">
                  <p className="text-sm text-neutral-400">
                    Jornada libre. Sumá Prioridades, Tareas o Hábitos desde el panel derecho.
                  </p>
                </div>
              ) : (
                <div className="relative space-y-2.5">
                  {(() => {
                    // Línea de tiempo cronológica unificada: tareas + bloques laborales ordenados por hora (00:00 → 23:59)
                    type TimelineEntry =
                      | { kind: 'bloque'; sortKey: string; item: BloqueItem }
                      | { kind: 'tarea'; sortKey: string; item: TareaItem };

                    const entries: TimelineEntry[] = [
                      ...d.bloquesLaborales.map((b) => ({
                        kind: 'bloque' as const,
                        sortKey: b.horaInicio || '99:99',
                        item: b,
                      })),
                      ...d.tareas.map((t) => ({
                        kind: 'tarea' as const,
                        sortKey: t.horaInicio || '99:99',
                        item: t,
                      })),
                    ].sort((a, b) => a.sortKey.localeCompare(b.sortKey));

                    return entries.map((entry) => {
                      if (entry.kind === 'bloque') {
                        const b = entry.item;
                        return (
                          <div
                            key={`bloque-${b.id}`}
                            className="rounded-2xl border border-sky-400/40 bg-gradient-to-r from-sky-500/18 via-sky-500/10 to-transparent px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative overflow-hidden"
                          >
                            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-sky-400" />
                            <div className="flex items-start sm:items-center gap-3.5 pl-2 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-sky-400/20 text-sky-300 flex items-center justify-center shrink-0">
                                <Briefcase className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-300 font-semibold">
                                    Horario Laboral
                                  </span>
                                  <span className="font-mono-tech text-sm font-bold text-white flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5 text-sky-300" />
                                    {b.horaInicio} – {b.horaFin}
                                  </span>
                                </div>
                                <div className="text-sm font-medium text-sky-100 mt-1">
                                  {b.descripcion}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => openBlockEditor(d.fecha, d.label, b)}
                                className="w-7 h-7 rounded-full bg-sky-400/15 hover:bg-sky-400 hover:text-black text-sky-200 flex items-center justify-center transition"
                                title="Editar horario laboral"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBlock(b.id)}
                                className="w-7 h-7 rounded-full bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white flex items-center justify-center transition"
                                title="Eliminar horario laboral"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      }

                      const t = entry.item;
                      const st = ESTADO_META[t.estado];
                      return (
                        <div
                          key={`tarea-${t.id}`}
                          className="sx-row py-3.5 px-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="flex flex-col items-center shrink-0 w-12 pt-0.5">
                              <span className="font-mono-tech text-xs font-semibold text-white">
                                {t.horaInicio || '--:--'}
                              </span>
                              <span className="font-mono-tech text-[10px] text-neutral-500">
                                {formatDuration(t.duracionMinutos)}
                              </span>
                            </div>

                            <span className={`w-2.5 h-2.5 rounded-full ${st.dot} shrink-0 mt-1.5`} />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-sm font-medium leading-snug ${
                                    t.estado === 'completada'
                                      ? 'line-through text-neutral-500'
                                      : 'text-white'
                                  }`}
                                >
                                  {t.titulo}
                                </span>
                                {t.habitoId && (
                                  <span className="font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded-full bg-white/[0.07] text-neutral-300">
                                    Hábito
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleSetTaskStatus(t.id, 'completada', t.habitoId !== null)
                              }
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
                              className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white hover:text-black text-neutral-300 flex items-center justify-center transition"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTask(t)}
                              className="w-7 h-7 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white flex items-center justify-center transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Columna derecha: Panel "Armar mi semana" con Prioridades, Tareas y Hábitos en 1 clic */}
        <aside className="lg:col-span-4 sx-surface p-5 space-y-4 lg:sticky lg:top-20">
          <div>
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500">
              ARMAR MI SEMANA
            </div>
            <h3 className="font-display text-2xl uppercase font-semibold text-white mt-0.5">
              Sumar al {formatDateAR(selectedDate)}
            </h3>
          </div>

          <div className="flex bg-white/[0.05] p-1 rounded-full">
            {(
              [
                ['prioridades', `Prioridades (${prioridadesActivas.length})`],
                ['tareas', 'Tareas'],
                ['habitos', 'Hábitos'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setDrawerTab(k)}
                className={`flex-1 py-1.5 px-2 rounded-full text-[11px] font-medium transition ${
                  drawerTab === k ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {drawerTab === 'prioridades' && (
            <div className="space-y-3">
              <form onSubmit={handleQuickAddPrioridad} className="flex gap-1.5">
                <input
                  type="text"
                  value={quickPrioTitle}
                  onChange={(e) => setQuickPrioTitle(e.target.value)}
                  placeholder="+ Nueva prioridad rápida..."
                  className="sx-input flex-1 px-3 py-1.5 text-xs"
                />
                <select
                  value={quickPrioNivel}
                  onChange={(e) => setQuickPrioNivel(e.target.value as 'alta' | 'media' | 'baja')}
                  className="sx-input px-2 py-1.5 text-[11px]"
                >
                  <option value="alta">Alta</option>
                  <option value="media">Media</option>
                  <option value="baja">Baja</option>
                </select>
                <button type="submit" className="sx-btn-solid py-1.5 px-3 text-[10px]">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {prioridadesActivas.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-4 text-center">
                    No hay prioridades pendientes.
                  </p>
                ) : (
                  prioridadesActivas.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl bg-white/[0.04] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              p.nivel === 'alta'
                                ? 'bg-rose-400'
                                : p.nivel === 'media'
                                  ? 'bg-amber-400'
                                  : 'bg-sky-400'
                            }`}
                          />
                          <span className="text-xs font-medium text-white truncate">{p.titulo}</span>
                        </div>
                        {p.fechaObjetivo && (
                          <div className="font-mono-tech text-[10px] text-neutral-500 mt-0.5 pl-3.5">
                            Obj: {formatDateAR(p.fechaObjetivo)}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddPrioridadToDay(p)}
                        className="sx-btn py-1 px-2.5 text-[10px] shrink-0"
                      >
                        + Día
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {drawerTab === 'tareas' && (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {tareasList
                .filter((t) => !t.habitoId)
                .map((t) => {
                  const ya = idsEnDia.has(t.id);
                  return (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl bg-white/[0.04] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">{t.titulo}</div>
                        <div className="font-mono-tech text-[10px] text-neutral-500">
                          {formatDateAR(t.fecha)} · {t.horaInicio || '--:--'}
                        </div>
                      </div>
                      {ya ? (
                        <span className="font-mono-tech text-[10px] text-emerald-400 shrink-0">
                          EN DÍA
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAssignExistingTask(t)}
                          className="sx-btn py-1 px-2.5 text-[10px] shrink-0"
                        >
                          + Día
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          )}

          {drawerTab === 'habitos' && (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {habitosActivos.map((h) => {
                const ya = habIdsEnDia.has(h.id);
                return (
                  <div
                    key={h.id}
                    className="p-3 rounded-xl bg-white/[0.04] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">{h.nombre}</div>
                      <div className="font-mono-tech text-[10px] text-neutral-500">
                        {h.horaSugerida || '--:--'} · {formatDuration(h.duracionMinutos)}
                      </div>
                    </div>
                    {ya ? (
                      <span className="font-mono-tech text-[10px] text-emerald-400 shrink-0">
                        INCLUIDO
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleIncludeHabit(h)}
                        className="sx-btn py-1 px-2.5 text-[10px] shrink-0"
                      >
                        + Día
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {/* Modal Cargar Horarios (PDF o Foto) directo en esta semana */}
      <ModalShell
        open={pdfModalOpen}
        title="Cargar horarios laborales (PDF o Foto)"
        onClose={() => setPdfModalOpen(false)}
        footer={
          <button type="button" onClick={() => setPdfModalOpen(false)} className="sx-btn-ghost">
            Cerrar
          </button>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-neutral-400">
            Subí un <strong className="text-white">PDF o una foto (JPG, PNG, WEBP, HEIC)</strong> con tus turnos para la semana del{' '}
            <strong className="text-white">{formatDateAR(plan.semanaInicio)}</strong>. Gemini leerá tus días y horarios automáticamente.
          </p>
          <FormField label="Nombre / Alias a buscar en el archivo">
            <input
              type="text"
              value={nombreBuscarPdf}
              onChange={(e) => setNombreBuscarPdf(e.target.value)}
              placeholder="Ej. ANGEL MARIANO MANCA"
              className="sx-input w-full px-3.5 py-2.5 text-xs"
            />
          </FormField>
          <label className="sx-btn-solid w-full cursor-pointer py-3">
            <Upload className="w-4 h-4" />
            {uploadingPdf ? 'Leyendo archivo con Gemini...' : 'Seleccionar PDF o Foto'}
            <input
              type="file"
              accept="application/pdf,.pdf,image/*"
              disabled={uploadingPdf}
              onChange={handleUploadPdfDirect}
              className="hidden"
            />
          </label>
        </div>
      </ModalShell>

      {/* Modal Nueva Actividad */}
      <ModalShell
        open={!!newActivityDay}
        title={`Nueva actividad — ${newActivityDay?.label ?? ''}`}
        onClose={() => setNewActivityDay(null)}
        footer={
          <>
            <button type="button" onClick={() => setNewActivityDay(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleCreateActivity}
              className="sx-btn-solid"
            >
              Agregar
            </button>
          </>
        }
      >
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
      </ModalShell>

      {/* Modal Bloque laboral */}
      <ModalShell
        open={!!blockModal}
        title={blockModal?.editing ? 'Editar horario laboral' : 'Nuevo horario laboral'}
        onClose={() => setBlockModal(null)}
        footer={
          <>
            <button type="button" onClick={() => setBlockModal(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button type="button" disabled={saving} onClick={handleSaveBlock} className="sx-btn-solid">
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
              placeholder="Ej. Turno Mañana — Oficina"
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
