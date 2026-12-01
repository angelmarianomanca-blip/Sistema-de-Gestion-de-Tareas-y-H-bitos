'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useFormAction } from '@/hooks/use-form-action';
import { forgotPasswordSchema, loginSchema, registerSchema } from '@/schemas/auth.schema';

type AuthMode = 'login' | 'register' | 'forgot';

export function LoginClient() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  const loginAction = useFormAction({ schema: loginSchema });
  const registerAction = useFormAction({ schema: registerSchema });
  const forgotAction = useFormAction<unknown, { mensaje: string }>({
    schema: forgotPasswordSchema,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    e.currentTarget.style.setProperty('--mx', `${x}%`);
    e.currentTarget.style.setProperty('--my', `${y}%`);
  };

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await loginAction.execute(
      '/api/auth/login',
      'POST',
      { email, password },
      'Bienvenido/a a SIGTH'
    );
    if (res) {
      router.push('/');
      router.refresh();
    }
  };

  const onRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPass) {
      toast.error('Las contraseñas no coinciden.');
      return;
    }
    const res = await registerAction.execute(
      '/api/auth/register',
      'POST',
      { nombre, email, password },
      'Cuenta creada correctamente'
    );
    if (res) {
      router.push('/');
      router.refresh();
    }
  };

  const onForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await forgotAction.execute(
      '/api/auth/forgot-password',
      'POST',
      { email }
    );
    if (res) {
      toast.success(res.mensaje);
      setMode('login');
    }
  };

  const errors =
    mode === 'login'
      ? loginAction.fieldErrors
      : mode === 'register'
        ? registerAction.fieldErrors
        : forgotAction.fieldErrors;

  const loading = loginAction.loading || registerAction.loading || forgotAction.loading;

  return (
    <div
      onMouseMove={handleMouseMove}
      className="min-h-screen w-full sx-atmosphere flex items-center justify-center p-6 sm:p-12 overflow-hidden relative"
    >
      <div className="sx-orb pointer-events-none absolute -right-24 top-10 w-[440px] h-[440px] rounded-full bg-gradient-to-tr from-amber-500/15 via-purple-400/10 to-transparent blur-3xl" />

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16 items-center relative z-10">
        {/* Manifiesto abierto idéntico al mockup */}
        <div className="md:col-span-7 space-y-6 animate-reveal">
          <div className="font-display text-2xl font-bold tracking-[0.34em] text-white">SIGTH</div>
          <h1 className="font-display text-5xl sm:text-7xl font-bold uppercase text-white leading-[0.94]">
            ORDEN DIARIO.
            <br />
            <span className="text-white/55">PROPÓSITO CLARO.</span>
          </h1>
          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-md font-light">
            Tu agenda semanal, tus tareas con dependencias y tus hábitos diarios en un solo espacio fluido, listo para escritorio y móvil.
          </p>
        </div>

        {/* Tarjeta flotante glassmorphism (sin cuentas demo) */}
        <div className="md:col-span-5 sx-glass rounded-2xl p-7 sm:p-8 shadow-2xl animate-reveal delay-1">
          <div className="mb-6">
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500">
              {mode === 'login' ? 'ACCESO PERSONAL' : mode === 'register' ? 'NUEVA CUENTA' : 'RECUPERACIÓN'}
            </div>
            <h2 className="font-display text-3xl uppercase font-semibold text-white mt-1">
              {mode === 'login'
                ? 'Iniciar sesión'
                : mode === 'register'
                  ? 'Registrarse'
                  : 'Recuperar clave'}
            </h2>
          </div>

          {mode === 'login' && (
            <form onSubmit={onLogin} className="space-y-5">
              <div>
                <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-2">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@dominio.com"
                  required
                  className="sx-input w-full px-4 py-3 text-sm"
                />
                {errors.email && <p className="text-[11px] text-rose-400 mt-1">{errors.email}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-[11px] text-neutral-400 hover:text-white transition"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="sx-input w-full px-4 py-3 text-sm"
                />
                {errors.password && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.password}</p>
                )}
              </div>

              <button type="submit" disabled={loading} className="sx-btn-solid w-full py-3.5">
                {loading ? 'Ingresando...' : 'Iniciar sesión'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-4 flex items-center justify-between text-xs text-neutral-400">
                <span>¿Primera vez en SIGTH?</span>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-white font-medium hover:underline underline-offset-4"
                >
                  Crear cuenta →
                </button>
              </div>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={onRegister} className="space-y-4">
              <div>
                <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                  Nombre completo
                </label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Laura Méndez"
                  required
                  className="sx-input w-full px-4 py-2.5 text-sm"
                />
                {errors.nombre && <p className="text-[11px] text-rose-400 mt-1">{errors.nombre}</p>}
              </div>
              <div>
                <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@dominio.com"
                  required
                  className="sx-input w-full px-4 py-2.5 text-sm"
                />
                {errors.email && <p className="text-[11px] text-rose-400 mt-1">{errors.email}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mín. 8 car."
                    required
                    className="sx-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                    Confirmar
                  </label>
                  <input
                    type="password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Repetí clave"
                    required
                    className="sx-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              {errors.password && <p className="text-[11px] text-rose-400">{errors.password}</p>}

              <button type="submit" disabled={loading} className="sx-btn-solid w-full py-3">
                {loading ? 'Creando cuenta...' : 'Crear cuenta'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  ← Volver al acceso
                </button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={onForgot} className="space-y-5">
              <p className="text-xs text-neutral-400 leading-relaxed">
                Ingresá tu correo electrónico para recibir instrucciones de restablecimiento de acceso.
              </p>
              <div>
                <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-2">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@dominio.com"
                  required
                  className="sx-input w-full px-4 py-3 text-sm"
                />
                {errors.email && <p className="text-[11px] text-rose-400 mt-1">{errors.email}</p>}
              </div>
              <button type="submit" disabled={loading} className="sx-btn-solid w-full py-3">
                {loading ? 'Enviando...' : 'Enviar enlace'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  ← Volver al acceso
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
