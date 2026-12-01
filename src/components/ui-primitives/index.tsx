'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ESTADO_META } from '@/lib/ui-meta';

// Primitivas de maquetación propias (Sección 10.5)
export function Stack({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn('flex flex-col gap-6', className)}>{children}</div>;
}

export function Row({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn('flex flex-wrap items-center gap-3', className)}>{children}</div>;
}

export function Grid({
  children,
  cols = 3,
  className,
}: {
  children: React.ReactNode;
  cols?: 1 | 2 | 3 | 4;
  className?: string;
}) {
  const map = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-3',
    4: 'grid-cols-2 lg:grid-cols-4',
  };
  return <div className={cn('grid gap-5', map[cols], className)}>{children}</div>;
}

export function Heading({
  children,
  as: Tag = 'h1',
  className,
}: {
  children: React.ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}) {
  const sizes = {
    h1: 'font-display text-4xl sm:text-5xl font-bold uppercase text-white',
    h2: 'font-display text-2xl uppercase font-semibold text-white',
    h3: 'font-display text-xl uppercase font-semibold text-white',
  };
  return <Tag className={cn(sizes[Tag], className)}>{children}</Tag>;
}

export function Text({
  children,
  muted,
  mono,
  className,
}: {
  children: React.ReactNode;
  muted?: boolean;
  mono?: boolean;
  className?: string;
}) {
  return (
    <p
      className={cn(
        'text-xs sm:text-sm',
        muted ? 'text-neutral-400' : 'text-neutral-200',
        mono && 'font-mono-tech',
        className
      )}
    >
      {children}
    </p>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  backHref,
  backLabel,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div>
        {backHref && (
          <a
            href={backHref}
            className="text-xs text-neutral-500 hover:text-white mb-2 inline-block transition"
          >
            ← {backLabel || 'Volver'}
          </a>
        )}
        {eyebrow && (
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-neutral-500">
            {eyebrow}
          </div>
        )}
        <Heading as="h1" className="mt-1">
          {title}
        </Heading>
        {description && <Text muted className="mt-1">{description}</Text>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-14 px-6 text-center space-y-3 sx-surface">
      <Inbox className="w-8 h-8 text-neutral-600 mx-auto" />
      <h3 className="font-display text-2xl uppercase text-white">{title}</h3>
      <p className="text-xs text-neutral-400 max-w-md mx-auto">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'No pudimos cargar los datos',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="py-12 px-6 text-center space-y-3 sx-surface border-rose-500/30">
      <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
      <h3 className="font-display text-2xl uppercase text-white">{title}</h3>
      <p className="text-xs text-rose-300 max-w-md mx-auto">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="sx-btn mt-2">
          Reintentar
        </button>
      )}
    </div>
  );
}

export function LoadingState({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-white/[0.04]" />
      ))}
    </div>
  );
}

export function StatusBadge({
  estado,
  onClick,
}: {
  estado: keyof typeof ESTADO_META;
  onClick?: () => void;
}) {
  const meta = ESTADO_META[estado] ?? ESTADO_META.pendiente;
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'font-mono-tech text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border transition shrink-0',
          meta.soft
        )}
      >
        {meta.label}
      </button>
    );
  }
  return (
    <span
      className={cn(
        'font-mono-tech text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border shrink-0',
        meta.soft
      )}
    >
      {meta.label}
    </span>
  );
}

export function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400">
        {label}
      </label>
      {children}
      {error && <p className="text-[11px] text-rose-400">{error}</p>}
    </div>
  );
}

export function ModalShell({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sx-glass rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-reveal">
        <div className="px-6 py-4 border-b border-white/[0.1] flex items-center justify-between">
          <h3 className="font-display text-xl uppercase font-semibold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-white transition"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 text-xs text-neutral-300 space-y-3 max-h-[72vh] overflow-y-auto">
          {children}
        </div>
        {footer && (
          <div className="px-6 py-4 bg-white/[0.02] border-t border-white/[0.08] flex justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ModalShell
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" onClick={onCancel} className="sx-btn-ghost" disabled={loading}>
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={
              danger
                ? 'px-4 py-2 rounded-full bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold uppercase tracking-wider transition disabled:opacity-50'
                : 'sx-btn-solid'
            }
          >
            {loading ? 'Procesando...' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-neutral-300 leading-relaxed">{description}</p>
    </ModalShell>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4 border-t border-white/[0.07] font-mono-tech text-xs text-neutral-400">
      <span>
        Página {page} de {totalPages} ({total} registros)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="sx-btn-ghost py-1 px-3 disabled:opacity-30"
        >
          ← Anterior
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="sx-btn-ghost py-1 px-3 disabled:opacity-30"
        >
          Siguiente →
        </button>
      </div>
    </div>
  );
}
