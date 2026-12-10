'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CalendarDays,
  CalendarRange,
  ChevronDown,
  Flame,
  Home,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { SessionUser } from '@/lib/session';
import { ThemeAndPwaControls } from './ThemeAndPwaControls';

interface NotificacionItem {
  id: number;
  titulo: string;
  mensaje: string;
  leida: boolean;
  fechaEvento: string;
  diasRestantes: number;
}

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotificacionItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const lastFetchedRef = useRef(0);

  const loadNotifs = useCallback(async () => {
    try {
      const res = await fetch('/api/notificaciones');
      if (!res.ok) return;
      const data = await res.json();
      setNotifs(data.notificaciones || []);
      setUnreadCount(data.noLeidasCount || 0);
      lastFetchedRef.current = Date.now();
    } catch {
      // silencioso
    }
  }, []);

  useEffect(() => {
    loadNotifs();
  }, [loadNotifs]);

  const toggleNotifPopover = () => {
    setNotifOpen((v) => {
      const next = !v;
      if (next && Date.now() - lastFetchedRef.current > 60_000) {
        loadNotifs();
      }
      return next;
    });
  };

  const markRead = async (id: number) => {
    const target = notifs.find((n) => n.id === id);
    if (!target || target.leida) return;
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, leida: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    fetch(`/api/notificaciones/${id}/leer`, { method: 'PATCH' }).catch(() => {});
  };

  const markAllRead = async () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, leida: true })));
    setUnreadCount(0);
    toast.success('Alertas marcadas como leídas');
    fetch('/api/notificaciones/leer-todas', { method: 'POST' }).catch(() => {});
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    toast.success('Sesión cerrada');
    router.push('/login');
    router.refresh();
  };

  const navItems = [
    { href: '/', label: 'Inicio', match: (r: string) => r === '/' },
    { href: '/planificacion', label: 'Planificación', match: (r: string) => r.startsWith('/planificacion') },
    { href: '/prioridades', label: 'Prioridades', match: (r: string) => r.startsWith('/prioridades') },
    { href: '/tareas', label: 'Tareas', match: (r: string) => r.startsWith('/tareas') },
    { href: '/habitos', label: 'Hábitos', match: (r: string) => r.startsWith('/habitos') },
    { href: '/reflexiones', label: 'Reflexiones', match: (r: string) => r.startsWith('/reflexiones') },
    { href: '/calendario', label: 'Calendario', match: (r: string) => r.startsWith('/calendario') },
    ...(user.rol === 'admin'
      ? [{ href: '/usuarios', label: 'Usuarios', match: (r: string) => r.startsWith('/usuarios') }]
      : []),
    { href: '/perfil', label: 'Perfil', match: (r: string) => r.startsWith('/perfil') },
  ];

  const bottomItems = [
    { href: '/', label: 'Inicio', icon: Home, match: (r: string) => r === '/' },
    { href: '/planificacion', label: 'Semana', icon: CalendarRange, match: (r: string) => r.startsWith('/planificacion') },
    { href: '/habitos', label: 'Hábitos', icon: Flame, match: (r: string) => r.startsWith('/habitos') },
    { href: '/calendario', label: 'Calendario', icon: CalendarDays, match: (r: string) => r.startsWith('/calendario') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#050608] text-white">
      {/* Header translúcido minimalista estilo SpaceX (idéntico al mockup) */}
      <header className="sticky top-0 z-40 h-16 bg-[#050608]/80 backdrop-blur-xl border-b border-white/[0.06] px-4 sm:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-9">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-1.5 text-neutral-300 hover:text-white"
            aria-label="Menú"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link
            href="/"
            className="font-display text-2xl font-bold tracking-[0.3em] text-white hover:opacity-80 transition"
          >
            SIGTH
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`font-mono-tech text-[11px] uppercase tracking-[0.14em] py-1 transition relative ${
                    active ? 'text-white font-semibold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-1 h-[2px] bg-white rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Derecha: Instalar App + Temas + PRÓXIMAS ALERTAS ▾ + Salir */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeAndPwaControls />
          <div className="relative">
            <button
              type="button"
              onClick={toggleNotifPopover}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.11] text-white font-mono-tech text-[10px] uppercase tracking-[0.14em] transition"
            >
              <span className="hidden sm:inline">Próximas Alertas</span>
              <span className="sm:hidden">Alertas</span>
              {unreadCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-24px)] sx-glass rounded-2xl shadow-2xl z-50 overflow-hidden animate-reveal">
                <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase text-neutral-300">
                    Alertas ({unreadCount})
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] text-neutral-400 hover:text-white"
                    >
                      Marcar todas
                    </button>
                  )}
                </div>
                <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
                  {notifs.length === 0 ? (
                    <div className="p-5 text-center text-xs text-neutral-500">
                      No hay alertas pendientes.
                    </div>
                  ) : (
                    notifs.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => markRead(n.id)}
                        className={`p-3.5 cursor-pointer hover:bg-white/[0.05] transition ${
                          n.leida ? 'opacity-45' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{n.titulo}</span>
                          {!n.leida && (
                            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1" />
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-1">{n.mensaje}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title={`Cerrar sesión (${user.nombre})`}
            className="hidden sm:inline-flex items-center gap-1.5 text-neutral-400 hover:text-white text-xs transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 px-4 sm:px-8 py-6 sm:py-10 pb-24 md:pb-14">
        {children}
      </main>

      {/* Menú móvil desplegable desde la barra inferior */}
      {mobileMenuOpen && (
        <>
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-[2px] z-40"
          />
          <div className="md:hidden fixed bottom-16 left-3 right-3 sx-glass border border-white/[0.12] rounded-2xl shadow-2xl px-3 py-3 space-y-1 z-50 max-h-[70vh] overflow-y-auto animate-reveal">
            <div className="px-3 py-1.5 flex items-center justify-between border-b border-white/[0.08] mb-1">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400">
                Menú · {user.nombre}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-neutral-400 hover:text-white"
                aria-label="Cerrar menú"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {navItems.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2.5 rounded-xl font-mono-tech text-xs uppercase tracking-wider transition ${
                    active ? 'bg-white text-black font-semibold' : 'text-neutral-200 hover:bg-white/[0.08]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="w-full text-left px-3 py-2.5 rounded-xl font-mono-tech text-xs uppercase tracking-wider text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Cerrar sesión
            </button>
          </div>
        </>
      )}

      {/* Bottom Bar Móvil PWA (accesos directos + Menú desplegable a la derecha) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#050608]/92 backdrop-blur-xl border-t border-white/[0.08] flex items-center justify-around px-2 z-50">
        {bottomItems.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl font-mono-tech text-[9px] uppercase tracking-wider transition ${
                active ? 'text-white' : 'text-neutral-500'
              }`}
            >
              <Icon className="w-4 h-4 mb-1" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Abrir menú"
          aria-expanded={mobileMenuOpen}
          className={`flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl font-mono-tech text-[9px] uppercase tracking-wider transition ${
            mobileMenuOpen ? 'text-white' : 'text-neutral-500'
          }`}
        >
          {mobileMenuOpen ? <X className="w-4 h-4 mb-1" /> : <Menu className="w-4 h-4 mb-1" />}
          <span>Menú</span>
        </button>
      </nav>
    </div>
  );
}
