'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import {
  formatDateAR,
  formatMonthYearAR,
  getDayOfWeekIso,
  getTodayArgentina,
} from '@/lib/format';

interface FechaImpItem {
  id: number;
  titulo: string;
  descripcion: string;
  fecha: string;
  fechaProxima: string;
  categoria: 'personal' | 'salud' | 'laboral' | 'tramite' | 'celebracion' | 'otro';
  recurrenteAnual: boolean;
  diasAnticipacion: number;
  diasRestantes: number;
  enVentanaAlerta: boolean;
}

interface CalendarioData {
  anio: number;
  mes: number;
  diasEnMes: number;
  hoy: string;
  fechasImportantes: FechaImpItem[];
  bloquesLaborales: { id: number; fecha: string; horaInicio: string; horaFin: string; descripcion: string }[];
  tareas: { id: number; titulo: string; fecha: string; horaInicio: string | null; estado: string }[];
  habitosResumen: Record<string, { totalActivos: number; completados: number; aMedias: number; incompletos: number }>;
}

export function CalendarioClient({ initialData }: { initialData: CalendarioData }) {
  const router = useRouter();
  const [cal, setCal] = useState(initialData);
  const [selectedDay, setSelectedDay] = useState(() => Number(initialData.hoy.slice(8, 10)) || 1);
  const [layers, setLayers] = useState({
    fechas: true,
    laboral: true,
    tareas: true,
    habitos: true,
  });

  // Modales CRUD fechas importantes
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FechaImpItem | null>(null);
  const [deleting, setDeleting] = useState<FechaImpItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fecha, setFecha] = useState(getTodayArgentina());
  const [categoria, setCategoria] = useState<FechaImpItem['categoria']>('personal');
  const [recurrenteAnual, setRecurrenteAnual] = useState(false);
  const [diasAnticipacion, setDiasAnticipacion] = useState(30);

  const loadMonth = async (y: number, m: number) => {
    const res = await fetch(`/api/calendario?anio=${y}&mes=${m}`);
    if (res.ok) {
      const json = await res.json();
      setCal(json);
      setSelectedDay(1);
    }
  };

  const changeMonth = (delta: number) => {
    let m = cal.mes + delta;
    let y = cal.anio;
    if (m < 1) {
      m = 12;
      y--;
    } else if (m > 12) {
      m = 1;
      y++;
    }
    loadMonth(y, m);
  };

  const openCreate = () => {
    setEditing(null);
    setTitulo('');
    setDescripcion('');
    setFecha(`${cal.anio}-${String(cal.mes).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`);
    setCategoria('personal');
    setRecurrenteAnual(false);
    setDiasAnticipacion(30);
    setFormOpen(true);
  };

  const openEdit = (f: FechaImpItem) => {
    setEditing(f);
    setTitulo(f.titulo);
    setDescripcion(f.descripcion || '');
    setFecha(f.fecha);
    setCategoria(f.categoria);
    setRecurrenteAnual(f.recurrenteAnual);
    setDiasAnticipacion(f.diasAnticipacion);
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!titulo.trim()) {
      toast.error('Ingresá un título.');
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/fechas-importantes/${editing.id}` : '/api/fechas-importantes';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: titulo.trim(),
          descripcion,
          fecha,
          categoria,
          recurrenteAnual,
          diasAnticipacion,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.error?.message || 'Error al guardar fecha');
        return;
      }
      toast.success(editing ? 'Fecha importante actualizada' : 'Fecha importante agregada (alerta a 30 días activa)');
      setFormOpen(false);
      await loadMonth(cal.anio, cal.mes);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/fechas-importantes/${deleting.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Fecha importante eliminada');
        setDeleting(null);
        await loadMonth(cal.anio, cal.mes);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const monthStr = String(cal.mes).padStart(2, '0');
  const firstDow = getDayOfWeekIso(`${cal.anio}-${monthStr}-01`); // 0=Dom..6=Sab
  const leadingBlanks = firstDow === 0 ? 6 : firstDow - 1;
  const days = Array.from({ length: cal.diasEnMes }, (_, i) => i + 1);
  const selectedIso = `${cal.anio}-${monthStr}-${String(selectedDay).padStart(2, '0')}`;

  const selFechas = cal.fechasImportantes.filter((f) => f.fechaProxima === selectedIso || f.fecha === selectedIso);
  const selBloques = cal.bloquesLaborales.filter((b) => b.fecha === selectedIso);
  const selTareas = cal.tareas.filter((t) => t.fecha === selectedIso);
  const selHabRes = cal.habitosResumen[selectedIso];

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-reveal">
      <PageHeader
        eyebrow="CALENDARIO"
        title={formatMonthYearAR(cal.anio, cal.mes)}
        description="Vista unificada con fechas importantes (alertas automáticas a 30 días), jornadas laborales, tareas y hábitos."
        actions={
          <>
            <div className="inline-flex items-center gap-1 bg-white/[0.05] rounded-full px-2 py-1">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="p-1.5 hover:text-white text-neutral-400"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="p-1.5 hover:text-white text-neutral-400"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <button type="button" onClick={openCreate} className="sx-btn-solid">
              <Plus className="w-3.5 h-3.5" /> Fecha importante
            </button>
          </>
        }
      />

      {/* Capas filtrables */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['fechas', 'Fechas clave', 'bg-rose-500'],
            ['laboral', 'Laboral PDF', 'bg-neutral-400'],
            ['tareas', 'Tareas', 'bg-white'],
            ['habitos', 'Hábitos', 'bg-emerald-400'],
          ] as const
        ).map(([k, lbl, dot]) => (
          <button
            key={k}
            type="button"
            onClick={() => setLayers((prev) => ({ ...prev, [k]: !prev[k] }))}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs transition ${
              layers[k] ? 'bg-white/15 text-white' : 'bg-white/[0.03] text-neutral-500'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${dot}`} /> {lbl}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Grilla mensual abierta (idéntica al mockup) */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-7 gap-2 text-center font-mono-tech text-[10px] uppercase text-neutral-500 mb-3">
            <div>Lun</div>
            <div>Mar</div>
            <div>Mié</div>
            <div>Jue</div>
            <div>Vie</div>
            <div>Sáb</div>
            <div>Dom</div>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} />
            ))}
            {days.map((d) => {
              const iso = `${cal.anio}-${monthStr}-${String(d).padStart(2, '0')}`;
              const hasFecha = cal.fechasImportantes.some(
                (f) => f.fechaProxima === iso || f.fecha === iso
              );
              const hasBloque = cal.bloquesLaborales.some((b) => b.fecha === iso);
              const hasTarea = cal.tareas.some((t) => t.fecha === iso);
              const habInfo = cal.habitosResumen[iso];
              const isSelected = selectedDay === d;
              const isToday = iso === cal.hoy;

              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDay(d)}
                  className={`h-16 sm:h-20 p-2.5 rounded-2xl text-left flex flex-col justify-between transition ${
                    isSelected
                      ? 'bg-white text-black shadow-lg shadow-white/15'
                      : isToday
                        ? 'bg-white/[0.1] ring-1 ring-white/40 text-white'
                        : 'bg-white/[0.03] hover:bg-white/[0.08] text-neutral-300'
                  }`}
                >
                  <span
                    className={`font-mono-tech text-xs font-semibold ${
                      hasFecha && !isSelected ? 'text-rose-400' : ''
                    }`}
                  >
                    {String(d).padStart(2, '0')}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {layers.fechas && hasFecha && (
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    )}
                    {layers.laboral && hasBloque && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-black/40' : 'bg-neutral-500'
                        }`}
                      />
                    )}
                    {layers.tareas && hasTarea && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-black' : 'bg-white'
                        }`}
                      />
                    )}
                    {layers.habitos && habInfo && habInfo.totalActivos > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Columna derecha: Detalle de jornada + CRUD Fechas Importantes */}
        <div className="lg:col-span-4 space-y-6">
          <div className="sx-surface p-5 space-y-3">
            <h2 className="font-display text-2xl uppercase font-semibold text-white">
              {formatDateAR(selectedIso)}
            </h2>
            {selFechas.map((f) => (
              <div key={f.id} className="p-3.5 rounded-xl bg-rose-500/15 text-xs">
                <strong className="text-rose-300 block">{f.titulo}</strong>
                {f.descripcion && <span className="text-neutral-300 mt-1 block">{f.descripcion}</span>}
              </div>
            ))}
            {selBloques.map((b) => (
              <div key={b.id} className="text-xs font-mono-tech text-neutral-300 py-1">
                {b.horaInicio}–{b.horaFin} · {b.descripcion}
              </div>
            ))}
            {selTareas.map((t) => (
              <div key={t.id} className="py-1.5 text-xs text-white border-b border-white/[0.06]">
                {t.horaInicio || '--:--'} · {t.titulo}
              </div>
            ))}
            {selHabRes && (
              <div className="text-xs text-emerald-400 pt-1">
                Hábitos: {selHabRes.completados} completados / {selHabRes.totalActivos} activos
              </div>
            )}
            {selFechas.length === 0 && selBloques.length === 0 && selTareas.length === 0 && (
              <p className="text-xs text-neutral-500">Jornada despejada.</p>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-xl uppercase font-semibold text-white">
              Fechas Importantes (Alerta 30d)
            </h2>
            <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
              {cal.fechasImportantes.map((f) => (
                <div
                  key={f.id}
                  className="sx-row py-2.5 px-2 rounded-lg flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">{f.titulo}</div>
                    <div className="font-mono-tech text-[10px] text-neutral-500">
                      {formatDateAR(f.fechaProxima)} · {f.categoria}
                      {f.recurrenteAnual ? ' · anual' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`font-mono-tech text-[10px] px-2 py-0.5 rounded-full ${
                        f.enVentanaAlerta
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-white/[0.06] text-neutral-400'
                      }`}
                    >
                      {f.diasRestantes >= 0 ? `${f.diasRestantes}d` : 'Pasada'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(f)}
                      title="Editar"
                      className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white hover:text-black text-neutral-300 transition"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(f)}
                      title="Eliminar"
                      className="p-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Crear / Editar Fecha Importante */}
      <ModalShell
        open={formOpen}
        title={editing ? 'Editar fecha importante' : 'Nueva fecha importante'}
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
              placeholder="Ej. Vencimiento Licencia de Conducir"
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
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label="Fecha">
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="sx-input w-full px-3 py-2 font-mono-tech"
              />
            </FormField>
            <FormField label="Categoría">
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as FechaImpItem['categoria'])}
                className="sx-input w-full px-3 py-2"
              >
                <option value="personal">Personal</option>
                <option value="salud">Salud</option>
                <option value="laboral">Laboral</option>
                <option value="tramite">Trámite</option>
                <option value="celebracion">Celebración</option>
                <option value="otro">Otro</option>
              </select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-2.5 items-center">
            <FormField label="Anticipación (días)">
              <input
                type="number"
                min={1}
                max={90}
                value={diasAnticipacion}
                onChange={(e) => setDiasAnticipacion(Number(e.target.value))}
                className="sx-input w-full px-3 py-2 font-mono-tech"
              />
            </FormField>
            <label className="flex items-center gap-2 text-neutral-200 pt-5">
              <input
                type="checkbox"
                checked={recurrenteAnual}
                onChange={(e) => setRecurrenteAnual(e.target.checked)}
                className="accent-white"
              />
              Recurrente anual
            </label>
          </div>
        </div>
      </ModalShell>

      <ConfirmDialog
        open={!!deleting}
        title="Eliminar fecha importante"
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
