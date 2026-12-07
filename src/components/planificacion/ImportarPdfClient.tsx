'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Check, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog, FormField, PageHeader } from '@/components/ui-primitives';
import { addDaysIso, formatDayLabelAR, getMondayOfWeek, getTodayArgentina } from '@/lib/format';

interface BloqueEditable {
  fecha: string;
  horaInicio: string;
  horaFin: string;
  descripcion: string;
  origenIa: boolean;
  confianzaIa: number | null;
}

export function ImportarPdfClient({
  aliasPdf,
  initialDraft,
}: {
  aliasPdf: string[];
  initialDraft?: {
    id: number;
    semanaInicio: string;
    origenPdfNombre: string | null;
    bloquesLaborales: BloqueEditable[];
  } | null;
}) {
  const router = useRouter();
  const [planId, setPlanId] = useState<number | null>(initialDraft?.id ?? null);
  const [semanaInicio, setSemanaInicio] = useState(
    initialDraft?.semanaInicio ?? addDaysIso(getMondayOfWeek(getTodayArgentina()), 7)
  );
  const [archivoNombre, setArchivoNombre] = useState<string | null>(
    initialDraft?.origenPdfNombre ?? null
  );
  const [nombreReconocido, setNombreReconocido] = useState<string | null>(null);
  const [nombreBuscar, setNombreBuscar] = useState(aliasPdf.join(', '));
  const [advertencias, setAdvertencias] = useState<string[]>([]);
  const [bloques, setBloques] = useState<BloqueEditable[]>(
    initialDraft?.bloquesLaborales ?? []
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmAcceptOpen, setConfirmAcceptOpen] = useState(false);
  const [iaErrorNotice, setIaErrorNotice] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setIaErrorNotice(null);
    try {
      const form = new FormData();
      form.append('archivo', file);
      form.append('semanaInicio', semanaInicio);
      if (nombreBuscar.trim()) {
        form.append('nombreBuscar', nombreBuscar.trim());
      }

      const res = await fetch('/api/planificaciones/importar-pdf', {
        method: 'POST',
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error?.message || 'No se pudo interpretar el archivo.';
        setIaErrorNotice(msg);
        toast.error(msg);
        return;
      }

      setPlanId(data.planificacion.id);
      setSemanaInicio(data.planificacion.semanaInicio);
      setArchivoNombre(file.name);
      setNombreReconocido(data.nombreReconocido || null);
      setAdvertencias(data.advertencias || []);
      setBloques(data.planificacion.bloquesLaborales || []);
      toast.success('Borrador semanal generado desde el archivo. Revisá antes de aceptar.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addEmptyBlock = (fecha: string) => {
    setBloques((prev) => [
      ...prev,
      {
        fecha,
        horaInicio: '09:00',
        horaFin: '17:00',
        descripcion: 'Jornada laboral',
        origenIa: false,
        confianzaIa: null,
      },
    ]);
  };

  const updateBlock = (index: number, patch: Partial<BloqueEditable>) => {
    setBloques((prev) => prev.map((b, i) => (i === index ? { ...b, ...patch } : b)));
  };

  const removeBlock = (index: number) => {
    setBloques((prev) => prev.filter((_, i) => i !== index));
  };

  const saveDraftAndOptionallyAccept = async (accept: boolean) => {
    setSaving(true);
    try {
      let targetId = planId;
      if (targetId) {
        const res = await fetch(`/api/planificaciones/${targetId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bloques }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          toast.error(err?.error?.message || 'No se pudo guardar el borrador.');
          return;
        }
      } else {
        const res = await fetch('/api/planificaciones', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            semanaInicio,
            estado: 'borrador',
            origenPdfNombre: archivoNombre,
            observaciones: 'Borrador creado manualmente.',
            bloques,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error(data?.error?.message || 'No se pudo crear el borrador.');
          return;
        }
        targetId = data.id;
        setPlanId(targetId);
      }

      if (accept && targetId) {
        const accRes = await fetch(`/api/planificaciones/${targetId}/aceptar`, {
          method: 'POST',
        });
        if (!accRes.ok) {
          toast.error('No se pudo confirmar la planificación.');
          return;
        }
        toast.success('Planificación semanal aceptada. Ya podés sumar tus tareas, prioridades y hábitos.');
        router.push(`/planificacion/${targetId}`);
      } else {
        toast.success('Borrador guardado');
      }
    } finally {
      setSaving(false);
      setConfirmAcceptOpen(false);
    }
  };

  const lunes = getMondayOfWeek(semanaInicio);
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const fecha = addDaysIso(lunes, i);
    return { fecha, label: formatDayLabelAR(fecha) };
  });

  const bloquesBajaConfianza = bloques.filter(
    (b) => b.confianzaIa !== null && b.confianzaIa < 0.8
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-reveal">
      <PageHeader
        backHref="/planificacion"
        backLabel="Historial"
        title="Importar Horarios (PDF o Foto)"
        description="Subí tu cronograma en PDF o foto (JPG, PNG, WEBP, HEIC — máx. 10 MB) para extraer tus turnos con Google Gemini, o editá el borrador manualmente."
        actions={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveDraftAndOptionallyAccept(false)}
              className="sx-btn-ghost"
            >
              Guardar borrador
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmAcceptOpen(true)}
              className="sx-btn-solid"
            >
              Aceptar planificación <Check className="w-3.5 h-3.5" />
            </button>
          </>
        }
      />

      {/* Carga PDF + semana */}
      <div className="sx-surface p-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4 flex-1">
          <FormField label="Semana de referencia (Lunes)">
            <input
              type="date"
              value={lunes}
              onChange={(e) => setSemanaInicio(getMondayOfWeek(e.target.value))}
              className="sx-input px-3.5 py-2 text-xs font-mono-tech"
            />
          </FormField>
          <FormField label="Nombre / Alias a buscar en el archivo">
            <input
              type="text"
              value={nombreBuscar}
              onChange={(e) => setNombreBuscar(e.target.value)}
              placeholder="Ej. ANGEL MARIANO MANCA"
              className="sx-input px-3.5 py-2 text-xs min-w-[240px]"
            />
          </FormField>
          {archivoNombre && (
            <div className="font-mono-tech text-[11px] text-emerald-400 pb-2">
              Archivo: {archivoNombre}{' '}
              {nombreReconocido ? `· Reconocido: ${nombreReconocido}` : ''}
            </div>
          )}
        </div>

        <label className="sx-btn cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          {uploading ? 'Analizando archivo...' : 'Seleccionar PDF o Foto'}
          <input
            type="file"
            accept="application/pdf,.pdf,image/*"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {/* Degradación elegante si Gemini no está disponible (RF-PL2) */}
      {iaErrorNotice && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-amber-300">Modo manual habilitado</div>
            <p>{iaErrorNotice}</p>
          </div>
        </div>
      )}

      {advertencias.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 text-xs text-amber-300 space-y-1">
          {advertencias.map((adv, idx) => (
            <div key={idx}>• {adv}</div>
          ))}
        </div>
      )}

      {/* Vista dividida (RF-PL3): Izquierda resumen IA / Derecha 7 días editables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl uppercase font-semibold text-white">
              Resumen de Bloques
            </h2>
            {bloquesBajaConfianza.length > 0 && (
              <span className="font-mono-tech text-[10px] text-amber-400">
                {bloquesBajaConfianza.length} con confianza &lt; 80%
              </span>
            )}
          </div>

          {bloques.length === 0 ? (
            <div className="sx-surface p-6 text-xs text-neutral-400 leading-relaxed">
              Subí un PDF o una foto de tu cronograma para extraer automáticamente tus bloques laborales, o usá el botón{' '}
              <strong className="text-white">+ Bloque</strong> en el panel derecho para armar tu borrador manualmente.
            </div>
          ) : (
            <div className="space-y-2">
              {bloques.map((b, idx) => {
                const low = b.confianzaIa !== null && b.confianzaIa < 0.8;
                return (
                  <div
                    key={`${b.fecha}-${idx}`}
                    className={`p-4 rounded-xl ${
                      low ? 'bg-amber-500/10 border border-amber-500/35' : 'bg-white/[0.025]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">{formatDayLabelAR(b.fecha)}</span>
                      {b.confianzaIa !== null && (
                        <span
                          className={`font-mono-tech text-[10px] ${
                            low ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {Math.round(b.confianzaIa * 100)}%
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech text-xs text-neutral-300 mt-1">
                      {b.horaInicio} – {b.horaFin}
                    </div>
                    <div className="text-xs text-neutral-400 mt-0.5">{b.descripcion}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-xl uppercase font-semibold text-white">
            Borrador Semanal Editable (7 días)
          </h2>

          <div className="space-y-2.5">
            {diasSemana.map((dia) => {
              const bloquesDia = bloques
                .map((b, idx) => ({ b, idx }))
                .filter((x) => x.b.fecha === dia.fecha);

              return (
                <div key={dia.fecha} className="sx-surface p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{dia.label}</span>
                    <button
                      type="button"
                      onClick={() => addEmptyBlock(dia.fecha)}
                      className="sx-btn-ghost py-1 px-3 text-[10px]"
                    >
                      <Plus className="w-3 h-3" /> Bloque laboral
                    </button>
                  </div>

                  {bloquesDia.length === 0 ? (
                    <p className="text-xs text-neutral-500">Sin bloque laboral (jornada libre).</p>
                  ) : (
                    <div className="space-y-2">
                      {bloquesDia.map(({ b, idx }) => (
                        <div
                          key={idx}
                          className="flex flex-wrap items-center gap-2 bg-black/40 p-2.5 rounded-xl"
                        >
                          <input
                            type="time"
                            value={b.horaInicio}
                            onChange={(e) => updateBlock(idx, { horaInicio: e.target.value })}
                            className="sx-input px-2 py-1 text-xs font-mono-tech"
                          />
                          <span className="text-neutral-500 text-xs">–</span>
                          <input
                            type="time"
                            value={b.horaFin}
                            onChange={(e) => updateBlock(idx, { horaFin: e.target.value })}
                            className="sx-input px-2 py-1 text-xs font-mono-tech"
                          />
                          <input
                            type="text"
                            value={b.descripcion}
                            onChange={(e) => updateBlock(idx, { descripcion: e.target.value })}
                            className="sx-input flex-1 min-w-[140px] px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => removeBlock(idx)}
                            className="p-1.5 rounded-full bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmAcceptOpen}
        title="Aceptar planificación semanal"
        description="Al aceptar, esta semana se consolidará en tu historial y podrás colocar manualmente las prioridades, tareas y hábitos que elijas en cada día."
        confirmLabel="Aceptar definitivamente"
        loading={saving}
        onCancel={() => setConfirmAcceptOpen(false)}
        onConfirm={() => saveDraftAndOptionallyAccept(true)}
      />
    </div>
  );
}
