'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { FormField, PageHeader } from '@/components/ui-primitives';
import type { SessionUser } from '@/lib/session';

export function PerfilClient({ initialUser }: { initialUser: SessionUser }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(initialUser.nombre);
  const [aliasPdf, setAliasPdf] = useState<string[]>(initialUser.aliasPdf);
  const [newAlias, setNewAlias] = useState('');
  const [refuerzo7, setRefuerzo7] = useState(
    initialUser.preferenciasAlertas.diasRefuerzo.includes(7)
  );
  const [refuerzo1, setRefuerzo1] = useState(
    initialUser.preferenciasAlertas.diasRefuerzo.includes(1)
  );
  const [pushHabilitado, setPushHabilitado] = useState(
    initialUser.preferenciasAlertas.pushHabilitado
  );

  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const addAlias = () => {
    const val = newAlias.trim();
    if (!val || aliasPdf.includes(val)) return;
    setAliasPdf((prev) => [...prev, val]);
    setNewAlias('');
  };

  const removeAlias = (idx: number) => {
    setAliasPdf((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleTogglePush = async (checked: boolean) => {
    if (checked && typeof window !== 'undefined' && 'Notification' in window) {
      const perm = await Notification.requestPermission().catch(() => 'denied');
      if (perm !== 'granted') {
        toast.error('El navegador no otorgó permiso para notificaciones.');
        setPushHabilitado(false);
        return;
      }
    }
    setPushHabilitado(checked);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const diasRefuerzo: number[] = [];
      if (refuerzo7) diasRefuerzo.push(7);
      if (refuerzo1) diasRefuerzo.push(1);

      const res = await fetch('/api/auth/perfil', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          aliasPdf,
          preferenciasAlertas: { diasRefuerzo, pushHabilitado },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'Error al guardar perfil');
        return;
      }
      toast.success('Perfil y preferencias actualizados');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordNueva !== passwordConfirm) {
      toast.error('La confirmación no coincide con la nueva contraseña.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passwordActual, passwordNueva }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo cambiar la contraseña');
        return;
      }
      toast.success('Contraseña actualizada');
      setPasswordActual('');
      setPasswordNueva('');
      setPasswordConfirm('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10 max-w-3xl mx-auto animate-reveal">
      <PageHeader
        eyebrow="CUENTA"
        title="Mi Perfil"
        description="Configurá tus alias para reconocimiento en PDFs con Google Gemini, alertas y contraseña."
      />

      <section className="space-y-5 pb-8 border-b border-white/[0.08]">
        <h2 className="font-display text-2xl uppercase font-semibold text-white">
          Datos y Alias PDF
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Nombre">
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="sx-input w-full px-4 py-2.5 text-sm"
            />
          </FormField>
          <FormField label="Correo electrónico">
            <input
              type="email"
              value={initialUser.email}
              disabled
              className="sx-input w-full px-4 py-2.5 text-sm opacity-50"
            />
          </FormField>
        </div>

        <div>
          <label className="block font-mono-tech text-[10px] uppercase text-neutral-500 mb-2">
            Variantes de nombre en planillas PDF laborales
          </label>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {aliasPdf.map((alias, idx) => (
              <span
                key={`${alias}-${idx}`}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.07] text-xs text-white"
              >
                {alias}
                <button
                  type="button"
                  onClick={() => removeAlias(idx)}
                  className="text-neutral-400 hover:text-rose-400"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newAlias}
              onChange={(e) => setNewAlias(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addAlias();
                }
              }}
              placeholder="Ej. L. Méndez"
              className="sx-input flex-1 px-4 py-2 text-xs"
            />
            <button type="button" onClick={addAlias} className="sx-btn py-1.5">
              Agregar
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-4 pb-8 border-b border-white/[0.08]">
        <h2 className="font-display text-2xl uppercase font-semibold text-white">Alertas</h2>
        <div className="space-y-2.5 text-xs text-neutral-300">
          <label className="flex items-center gap-2.5">
            <input type="checkbox" checked disabled className="accent-white" /> Alerta principal
            automática a <strong>30 días (1 mes)</strong> — obligatoria
          </label>
          <label className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={refuerzo7}
              onChange={(e) => setRefuerzo7(e.target.checked)}
              className="accent-white"
            />
            Recordatorio de refuerzo a <strong>7 días</strong>
          </label>
          <label className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={refuerzo1}
              onChange={(e) => setRefuerzo1(e.target.checked)}
              className="accent-white"
            />
            Aviso final <strong>1 día antes</strong>
          </label>
          <label className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={pushHabilitado}
              onChange={(e) => handleTogglePush(e.target.checked)}
              className="accent-white"
            />
            Notificaciones del navegador / PWA
          </label>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveProfile}
          className="sx-btn-solid"
        >
          {saving ? 'Guardando...' : 'Guardar preferencias'}
        </button>
      </section>

      <form onSubmit={handleChangePassword} className="space-y-4">
        <h2 className="font-display text-2xl uppercase font-semibold text-white">Contraseña</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="password"
            value={passwordActual}
            onChange={(e) => setPasswordActual(e.target.value)}
            placeholder="Contraseña actual"
            required
            className="sx-input px-3.5 py-2.5 text-xs"
          />
          <input
            type="password"
            value={passwordNueva}
            onChange={(e) => setPasswordNueva(e.target.value)}
            placeholder="Nueva (mín. 8 car.)"
            required
            className="sx-input px-3.5 py-2.5 text-xs"
          />
          <input
            type="password"
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            placeholder="Confirmar nueva"
            required
            className="sx-input px-3.5 py-2.5 text-xs"
          />
        </div>
        <button type="submit" disabled={saving} className="sx-btn">
          Actualizar contraseña
        </button>
      </form>
    </div>
  );
}
