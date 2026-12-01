// Metadatos visuales unificados idénticos al mockup (colores semánticos SIGTH)

export const ESTADO_META = {
  completada: {
    label: 'Completada',
    bg: 'bg-emerald-500',
    dot: 'bg-emerald-400',
    soft: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/35',
  },
  a_medias: {
    label: 'A medias',
    bg: 'bg-amber-500',
    dot: 'bg-amber-400',
    soft: 'bg-amber-500/10 text-amber-400 border-amber-500/35',
  },
  incompleta: {
    label: 'Incompleta',
    bg: 'bg-rose-500',
    dot: 'bg-rose-500',
    soft: 'bg-rose-500/10 text-rose-400 border-rose-500/35',
  },
  pendiente: {
    label: 'Pendiente',
    bg: 'bg-neutral-700',
    dot: 'bg-neutral-500',
    soft: 'bg-white/5 text-neutral-400 border-white/15',
  },
} as const;

export const ANIMO_META = {
  excelente: { label: 'Óptimo', code: '05' },
  bien: { label: 'Estable', code: '04' },
  neutral: { label: 'Neutral', code: '03' },
  cansado: { label: 'Fatiga', code: '02' },
  estresado: { label: 'Tensión', code: '01' },
  bajo: { label: 'Bajo', code: '00' },
} as const;

export const ESFUERZO_META = {
  fisico: { label: 'Físico' },
  mental: { label: 'Mental' },
  ligero: { label: 'Ligero' },
  mixto: { label: 'Mixto' },
} as const;

export const TEMATICA_LABELS = {
  prosperidad: 'Prosperidad',
  animo: 'Ánimo',
  aliento: 'Aliento',
  perseverancia: 'Perseverancia',
  fe: 'Fe',
  confianza: 'Confianza',
} as const;

export const STATUS_CYCLE = ['pendiente', 'completada', 'a_medias', 'incompleta'] as const;

export function nextTaskStatus(current: keyof typeof ESTADO_META): keyof typeof ESTADO_META {
  const idx = STATUS_CYCLE.indexOf(current);
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
}

export function nextHabitDayStatus(
  current: 'completada' | 'a_medias' | 'incompleta' | undefined
): 'completada' | 'a_medias' | 'incompleta' {
  if (!current || current === 'incompleta') return 'completada';
  if (current === 'completada') return 'a_medias';
  return 'incompleta';
}
