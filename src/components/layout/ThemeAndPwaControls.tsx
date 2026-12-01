'use client';

import React, { useEffect, useState } from 'react';
import { Download, Palette } from 'lucide-react';
import { toast } from 'sonner';
import { ModalShell } from '@/components/ui-primitives';

type ThemeId = 'obsidian' | 'midnight' | 'forest' | 'light';

const THEMES: { id: ThemeId; label: string; swatch: string }[] = [
  { id: 'obsidian', label: 'Obsidiana (Principal)', swatch: 'bg-[#050608] border-white/40' },
  { id: 'midnight', label: 'Medianoche Azul', swatch: 'bg-[#0a1936] border-sky-400/60' },
  { id: 'forest', label: 'Bosque Oscuro', swatch: 'bg-[#082219] border-emerald-400/60' },
  { id: 'light', label: 'Claro Editorial', swatch: 'bg-[#f5f6f8] border-slate-400' },
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function ThemeAndPwaControls() {
  const [theme, setTheme] = useState<ThemeId>('obsidian');
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  useEffect(() => {
    const saved = (localStorage.getItem('sigth-theme') as ThemeId | null) || 'obsidian';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const applyTheme = (next: ThemeId) => {
    setTheme(next);
    localStorage.setItem('sigth-theme', next);
    document.documentElement.setAttribute('data-theme', next);
    setThemeMenuOpen(false);
    const label = THEMES.find((t) => t.id === next)?.label ?? next;
    toast.success(`Tema: ${label}`);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        toast.success('SIGTH se instaló en tu dispositivo');
      }
      setDeferredPrompt(null);
    } else {
      setInstallHelpOpen(true);
    }
  };

  return (
    <div className="flex items-center gap-1.5 relative">
      {/* Botón Instalar App PWA */}
      <button
        type="button"
        onClick={handleInstallClick}
        title="Instalar App en teléfono o PC"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-neutral-300 hover:text-white font-mono-tech text-[10px] uppercase tracking-wider transition"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden lg:inline">App</span>
      </button>

      {/* Selector de Temática de Colores */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setThemeMenuOpen((v) => !v)}
          title="Cambiar temática de colores"
          className="p-2 rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-neutral-300 hover:text-white transition"
        >
          <Palette className="w-4 h-4" />
        </button>

        {themeMenuOpen && (
          <div className="absolute right-0 mt-2 w-56 sx-glass rounded-2xl shadow-2xl z-50 p-2 space-y-1 animate-reveal">
            <div className="px-2.5 py-1.5 font-mono-tech text-[10px] uppercase tracking-wider text-neutral-400">
              Temática visual
            </div>
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTheme(t.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition ${
                  theme === t.id
                    ? 'bg-white/15 text-white font-semibold'
                    : 'text-neutral-300 hover:bg-white/[0.06]'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full border ${t.swatch} shrink-0`} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Modal guía instalación móvil PWA */}
      <ModalShell
        open={installHelpOpen}
        title="Instalar SIGTH en tu teléfono"
        onClose={() => setInstallHelpOpen(false)}
        footer={
          <button
            type="button"
            onClick={() => setInstallHelpOpen(false)}
            className="sx-btn-solid"
          >
            Entendido
          </button>
        }
      >
        <div className="space-y-3 text-xs text-neutral-300 leading-relaxed">
          <p>
            SIGTH es una <strong>PWA instalable</strong> con ícono propio en tu pantalla de inicio:
          </p>
          <div className="p-3 rounded-xl bg-white/[0.04] space-y-1">
            <div className="font-semibold text-white">Android (Chrome / Edge):</div>
            <p>Tocá el menú <strong>⋮</strong> arriba a la derecha → <strong>«Instalar aplicación»</strong> o <strong>«Agregar a la pantalla principal»</strong>.</p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] space-y-1">
            <div className="font-semibold text-white">iPhone / iPad (Safari):</div>
            <p>Tocá el botón <strong>Compartir (↑)</strong> abajo → <strong>«Agregar a inicio»</strong>.</p>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
