'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, FileDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  EmptyState,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import { formatMonthYearAR, getTodayArgentina } from '@/lib/format';
import { ESFUERZO_META, ESTADO_META, nextHabitDayStatus } from '@/lib/ui-meta';
import type { HabitoConMesDTO } from '@/services/habitos.service';

export function HabitosClient({
  initialAnio,
  initialMes,
  initialDiasEnMes,
  initialHabitos,
  logradosCount,
}: {
  initialAnio: number;
  initialMes: number;
  initialDiasEnMes: number;
  initialHabitos: HabitoConMesDTO[];
  logradosCount: number;
}) {
  const router = useRouter();
  const [anio, setAnio] = useState(initialAnio);
  const [mes, setMes] = useState(initialMes);
  const [diasEnMes, setDiasEnMes] = useState(initialDiasEnMes);
  const [habitos, setHabitos] = useState(initialHabitos);
  const [viewMode, setViewMode] = useState<'mes' | 'semana'>('mes');

  // Modales CRUD + Graduar
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HabitoConMesDTO | null>(null);
  const [graduating, setGraduating] = useState<HabitoConMesDTO | null>(null);
  const [deleting, setDeleting] = useState<HabitoConMesDTO | null>(null);
  const [keepInTasks, setKeepInTasks] = useState(true);
  const [saving, setSaving] = useState(false);

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [duracionObjetivoDias, setDuracionObjetivoDias] = useState(30);
  const [horaSugerida, setHoraSugerida] = useState('08:00');
  const [duracionMinutos, setDuracionMinutos] = useState(30);
  const [tipoEsfuerzo, setTipoEsfuerzo] = useState<keyof typeof ESFUERZO_META>('ligero');
  const [intensidad, setIntensidad] = useState<'baja' | 'media' | 'alta'>('media');

  const hoy = getTodayArgentina();
  const hoyDay = Number(hoy.slice(8, 10));
  const monthStr = String(mes).padStart(2, '0');

  const loadMonth = async (nextY: number, nextM: number) => {
    const res = await fetch(`/api/habitos?anio=${nextY}&mes=${nextM}`);
    if (res.ok) {
      const json = await res.json();
      setAnio(json.anio);
      setMes(json.mes);
      setDiasEnMes(json.diasEnMes);
      setHabitos(json.habitos || []);
    }
  };

  const changeMonth = (delta: number) => {
    let m = mes + delta;
    let y = anio;
    if (m < 1) {
      m = 12;
      y--;
    } else if (m > 12) {
      m = 1;
      y++;
    }
    loadMonth(y, m);
  };

  const handleToggleDay = async (h: HabitoConMesDTO, dayNum: number) => {
    const fecha = `${anio}-${monthStr}-${String(dayNum).padStart(2, '0')}`;
    const cur = h.registrosMes[fecha];
    const next = nextHabitDayStatus(cur);
    const prevHabitos = habitos;

    const delta =
      (next === 'completada' ? 1 : next === 'a_medias' ? 0.5 : 0) -
      (cur === 'completada' ? 1 : cur === 'a_medias' ? 0.5 : 0);

    setHabitos((curr) =>
      curr.map((item) => {
        if (item.id !== h.id) return item;
        const nextReg = { ...item.registrosMes, [fecha]: next };
        const nextDiasCumplidos = Math.max(0, Math.round((item.progreso.diasCumplidos + delta) * 10) / 10);
        const pct = Math.min(
          100,
          Math.round((nextDiasCumplidos / Math.max(1, item.progreso.duracionObjetivoDias)) * 100)
        );
        return {
          ...item,
          registrosMes: nextReg,
          progreso: {
            ...item.progreso,
            diasCumplidos: nextDiasCumplidos,
            porcentaje: pct,
            puedeGraduar: pct >= 80,
            puedeForzarGraduacion: pct >= 50,
          },
        };
      })
    );

    toast.success(`${h.nombre} (${dayNum}/${monthStr}) → ${ESTADO_META[next].label}`);

    try {
      const res = await fetch(`/api/habitos/${h.id}/registro`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha, estado: next }),
      });
      if (!res.ok) {
        setHabitos(prevHabitos);
        toast.error('No se pudo actualizar el día.');
      }
    } catch {
      setHabitos(prevHabitos);
      toast.error('Error de conexión al guardar hábito.');
    }
  };

  const openCreate = () => {
    setEditing(null);
    setNombre('');
    setDescripcion('');
    setDuracionObjetivoDias(30);
    setHoraSugerida('08:00');
    setDuracionMinutos(30);
    setTipoEsfuerzo('ligero');
    setIntensidad('media');
    setFormOpen(true);
  };

  const openEdit = (h: HabitoConMesDTO) => {
    setEditing(h);
    setNombre(h.nombre);
    setDescripcion(h.descripcion || '');
    setDuracionObjetivoDias(h.duracionObjetivoDias);
    setHoraSugerida(h.horaSugerida || '08:00');
    setDuracionMinutos(h.duracionMinutos);
    setTipoEsfuerzo(h.tipoEsfuerzo);
    setIntensidad(h.intensidad);
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!nombre.trim()) {
      toast.error('Ingresá el nombre del hábito.');
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/habitos/${editing.id}` : '/api/habitos';
      const method = editing ? 'PATCH' : 'POST';
      const payload = editing
        ? {
            nombre: nombre.trim(),
            descripcion,
            duracionObjetivoDias,
            horaSugerida,
            duracionMinutos,
            tipoEsfuerzo,
            intensidad,
          }
        : {
            nombre: nombre.trim(),
            descripcion,
            duracionObjetivoDias,
            fechaInicio: hoy,
            frecuenciaTipo: 'diaria',
            diasSemana: [0, 1, 2, 3, 4, 5, 6],
            horaSugerida,
            duracionMinutos,
            tipoEsfuerzo,
            intensidad,
            mantenerEnTareas: true,
          };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.error?.message || 'Error al guardar hábito');
        return;
      }
      toast.success(editing ? 'Hábito actualizado' : 'Hábito creado (disponible en Armar mi semana)');
      setFormOpen(false);
      await loadMonth(anio, mes);
    } finally {
      setSaving(false);
    }
  };

  const handleGraduate = async (forzar: boolean) => {
    if (!graduating) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/habitos/${graduating.id}/lograr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mantenerEnTareas: keepInTasks, forzar }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'Aún no cumple el criterio mínimo de graduación.');
        return;
      }
      toast.success(`¡«${graduating.nombre}» pasó a Hábitos Logrados!`);
      setGraduating(null);
      router.push('/habitos/logrados');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    const prevHabitos = habitos;
    setDeleting(null);
    setHabitos((curr) => curr.filter((x) => x.id !== target.id));

    try {
      const res = await fetch(`/api/habitos/${target.id}`, { method: 'DELETE' });
      if (!res.ok) {
        setHabitos(prevHabitos);
        toast.error('No se pudo eliminar el hábito.');
        return;
      }
      toast.success('Hábito eliminado');
    } catch {
      setHabitos(prevHabitos);
      toast.error('Error de conexión.');
    }
  };

  const weekStart = Math.max(1, Math.min(diasEnMes - 6, hoyDay - 6));
  const visibleDays =
    viewMode === 'semana'
      ? Array.from({ length: 7 }, (_, i) => weekStart + i)
      : Array.from({ length: diasEnMes }, (_, i) => i + 1);

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-reveal">
      <PageHeader
        eyebrow={`HÁBITOS // ${formatMonthYearAR(anio, mes).toUpperCase()}`}
        title="Control de Hábitos"
        description="Módulo independiente de hábitos. Tocá cualquier día para ciclar Verde / Naranja / Rojo y sumalos a tu semana cuando elijas."
        actions={
          <>
            <Link href="/habitos/logrados" className="sx-btn-ghost text-gold-300">
              Logrados ({logradosCount})
            </Link>
            <a
              href={`/api/habitos/exportar-pdf?anio=${anio}&mes=${mes}`}
              className="sx-btn-ghost"
            >
              <FileDown className="w-3.5 h-3.5" /> PDF
            </a>
            <button type="button" onClick={openCreate} className="sx-btn-solid">
              <Plus className="w-3.5 h-3.5" /> Nuevo hábito
            </button>
          </>
        }
      />

      {/* Controles de mes, leyenda e interruptor Mes / Semana (RF-HA2) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex items-center gap-1 bg-white/[0.05] rounded-full px-2 py-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="p-1 hover:text-white text-neutral-400"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono-tech text-[11px] uppercase px-2 text-white">
              {formatMonthYearAR(anio, mes)}
            </span>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="p-1 hover:text-white text-neutral-400"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono-tech text-[10px] uppercase text-neutral-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Completada
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> A medias
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Incompleta
            </span>
          </div>
        </div>

        <div className="flex items-center bg-white/[0.05] rounded-full p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('mes')}
            className={`px-3 py-1 rounded-full font-mono-tech text-[10px] uppercase transition ${
              viewMode === 'mes' ? 'bg-white text-black font-semibold' : 'text-neutral-400'
            }`}
          >
            Mes
          </button>
          <button
            type="button"
            onClick={() => setViewMode('semana')}
            className={`px-3 py-1 rounded-full font-mono-tech text-[10px] uppercase transition ${
              viewMode === 'semana' ? 'bg-white text-black font-semibold' : 'text-neutral-400'
            }`}
          >
            Semana
          </button>
        </div>
      </div>

      {habitos.length === 0 ? (
        <EmptyState
          title="Todavía no tenés hábitos activos"
          description="Creá tu primer hábito para seguirlo día a día en la barra horizontal y proyectarlo en tu agenda."
          action={
            <button type="button" onClick={openCreate} className="sx-btn-solid">
              + Nuevo hábito
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto pb-2">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="font-mono-tech text-[10px] text-neutral-500">
                <th className="sticky left-0 z-20 bg-[#050608] pr-4 py-3 uppercase min-w-[200px]">
                  Hábito
                </th>
                {visibleDays.map((d) => {
                  const isToday = `${anio}-${monthStr}-${String(d).padStart(2, '0')}` === hoy;
                  return (
                    <th
                      key={d}
                      className={`px-0.5 py-2 text-center min-w-[26px] ${
                        isToday ? 'text-white font-bold' : ''
                      }`}
                    >
                      {String(d).padStart(2, '0')}
                    </th>
                  );
                })}
                <th className="pl-4 py-2 text-right uppercase min-w-[140px]">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {habitos.map((h) => {
                const pct = h.progreso.porcentaje;
                const puedeGraduar = h.progreso.puedeGraduar;
                return (
                  <tr key={h.id} className="sx-row">
                    <td className="sticky left-0 z-10 bg-[#050608] pr-4 py-4">
                      <div className="text-sm font-medium text-white">{h.nombre}</div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1 bg-white/[0.08] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              puedeGraduar ? 'bg-gold-400' : 'bg-white'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span
                          className={`font-mono-tech text-[10px] ${
                            puedeGraduar ? 'text-gold-300' : 'text-neutral-500'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                    </td>
                    {visibleDays.map((d) => {
                      const iso = `${anio}-${monthStr}-${String(d).padStart(2, '0')}`;
                      const st = h.registrosMes[iso];
                      const cellBg =
                        st === 'completada'
                          ? 'bg-emerald-400'
                          : st === 'a_medias'
                            ? 'bg-amber-400'
                            : st === 'incompleta'
                              ? 'bg-rose-500'
                              : 'bg-white/[0.12]';
                      return (
                        <td key={d} className="px-0.5 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleDay(h, d)}
                            title={`${h.nombre} — ${String(d).padStart(2, '0')}/${monthStr} (${st ? ESTADO_META[st].label : 'Sin registro'})`}
                            className={`habit-dot w-3.5 h-3.5 rounded-full ${cellBg} inline-block align-middle cursor-pointer`}
                          />
                        </td>
                      );
                    })}
                    <td className="pl-4 py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setKeepInTasks(h.mantenerEnTareas);
                            setGraduating(h);
                          }}
                          className={`px-2.5 py-1 rounded-full font-mono-tech text-[10px] uppercase transition ${
                            puedeGraduar
                              ? 'bg-gold-400 text-black font-semibold hover:bg-gold-300'
                              : 'bg-white/[0.05] text-neutral-400 hover:text-white'
                          }`}
                        >
                          {puedeGraduar ? 'Graduar' : 'Meta'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(h)}
                          title="Editar hábito"
                          className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white hover:text-black text-neutral-300 transition"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(h)}
                          title="Eliminar hábito"
                          className="p-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Crear / Editar Hábito */}
      <ModalShell
        open={formOpen}
        title={editing ? 'Editar hábito' : 'Nuevo hábito'}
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
          <FormField label="Nombre">
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Hacer gimnasia, Leer 30 minutos..."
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
            <FormField label="Obj. días">
              <input
                type="number"
                min={7}
                max={365}
                value={duracionObjetivoDias}
                onChange={(e) => setDuracionObjetivoDias(Number(e.target.value))}
                className="sx-input w-full px-2.5 py-2 font-mono-tech"
              />
            </FormField>
            <FormField label="Hora">
              <input
                type="time"
                value={horaSugerida}
                onChange={(e) => setHoraSugerida(e.target.value)}
                className="sx-input w-full px-2.5 py-2 font-mono-tech"
              />
            </FormField>
            <FormField label="Minutos">
              <input
                type="number"
                min={5}
                step={5}
                value={duracionMinutos}
                onChange={(e) => setDuracionMinutos(Number(e.target.value))}
                className="sx-input w-full px-2.5 py-2 font-mono-tech"
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label="Esfuerzo">
              <select
                value={tipoEsfuerzo}
                onChange={(e) => setTipoEsfuerzo(e.target.value as keyof typeof ESFUERZO_META)}
                className="sx-input w-full px-3 py-2"
              >
                <option value="ligero">Ligero</option>
                <option value="fisico">Físico</option>
                <option value="mental">Mental</option>
                <option value="mixto">Mixto</option>
              </select>
            </FormField>
            <FormField label="Intensidad">
              <select
                value={intensidad}
                onChange={(e) => setIntensidad(e.target.value as 'baja' | 'media' | 'alta')}
                className="sx-input w-full px-3 py-2"
              >
                <option value="baja">Baja</option>
                <option value="media">Media</option>
                <option value="alta">Alta</option>
              </select>
            </FormField>
          </div>
        </div>
      </ModalShell>

      {/* Modal Graduar a Hábito Logrado (RF-HA5 / Regla 5) */}
      <ModalShell
        open={!!graduating}
        title="Graduar como «Hábito Logrado»"
        onClose={() => setGraduating(null)}
        footer={
          <>
            <button type="button" onClick={() => setGraduating(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            {graduating && !graduating.progreso.puedeGraduar && graduating.progreso.puedeForzarGraduacion && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleGraduate(true)}
                className="sx-btn"
              >
                Graduar anticipado
              </button>
            )}
            <button
              type="button"
              disabled={saving || !graduating?.progreso.puedeGraduar}
              onClick={() => handleGraduate(false)}
              className="sx-btn-solid"
            >
              Confirmar logro
            </button>
          </>
        }
      >
        {graduating && (
          <div className="space-y-3">
            <p className="text-sm text-neutral-200">
              <strong>{graduating.nombre}</strong> — Avance actual:{' '}
              <span className="text-gold-300 font-semibold">
                {graduating.progreso.diasCumplidos}/{graduating.progreso.duracionObjetivoDias} días (
                {graduating.progreso.porcentaje}%)
              </span>
            </p>
            {!graduating.progreso.puedeGraduar && (
              <p className="text-xs text-amber-300 bg-amber-500/10 p-3 rounded-xl">
                Necesitás completar el ciclo objetivo o alcanzar al menos el 80% (con 50%+ podés confirmar graduación anticipada).
              </p>
            )}
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.04] text-neutral-200">
              <input
                type="checkbox"
                checked={keepInTasks}
                onChange={(e) => setKeepInTasks(e.target.checked)}
                className="accent-white"
              />
              Mantener proyectado como tarea de mantenimiento en la agenda
            </label>
          </div>
        )}
      </ModalShell>

      <ConfirmDialog
        open={!!deleting}
        title="Eliminar hábito"
        description={`¿Desactivar «${deleting?.nombre ?? ''}»?`}
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
