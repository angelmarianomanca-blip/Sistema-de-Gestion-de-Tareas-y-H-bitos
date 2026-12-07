// Módulo centralizado de formatos locales (Regla 12 — America/Argentina/Buenos_Aires)

export const AR_TIMEZONE = 'America/Argentina/Buenos_Aires';

/**
 * Devuelve la fecha actual en Argentina en formato AAAA-MM-DD.
 */
export function getTodayArgentina(baseDate: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: AR_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(baseDate);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Convierte AAAA-MM-DD a formato argentino dd/mm/aaaa.
 */
export function formatDateAR(isoDate: string | null | undefined): string {
  if (!isoDate) return '-';
  const clean = isoDate.slice(0, 10);
  const [y, m, d] = clean.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

/**
 * Formatea una duración en minutos de forma legible ("1 h 30 min", "45 min").
 */
export function formatDuration(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return '0 min';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

/**
 * Suma días a una fecha ISO AAAA-MM-DD sin problemas de DST.
 */
export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Diferencia entera en días (target - from) entre dos fechas ISO AAAA-MM-DD.
 */
export function diffDaysIso(fromIso: string, targetIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = targetIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

/**
 * Devuelve el día de la semana (0 = domingo, 1 = lunes ... 6 = sábado) de una fecha ISO.
 */
export function getDayOfWeekIso(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Devuelve el lunes de la semana a la que pertenece `isoDate`.
 */
export function getMondayOfWeek(isoDate: string): string {
  const dow = getDayOfWeekIso(isoDate);
  const offset = dow === 0 ? -6 : 1 - dow;
  return addDaysIso(isoDate, offset);
}

/**
 * Cantidad de días en un mes (1..12).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Convierte HH:mm a minutos desde medianoche.
 */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const DIAS_SEMANA_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const DIAS_SEMANA_LARGOS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export function formatMonthYearAR(year: number, month: number): string {
  return `${MESES_ES[(month - 1) % 12] ?? 'Mes'} ${year}`;
}

export function formatDayLabelAR(isoDate: string): string {
  const dow = getDayOfWeekIso(isoDate);
  const [, m, d] = isoDate.split('-');
  return `${DIAS_SEMANA_LARGOS[dow]} ${d}/${m}`;
}

export function formatFullDateAR(isoDate: string): string {
  const dow = getDayOfWeekIso(isoDate);
  const [y, m, d] = isoDate.split('-');
  const mesNombre = MESES_ES[Number(m) - 1] ?? m;
  return `${DIAS_SEMANA_LARGOS[dow]} ${Number(d)} de ${mesNombre} de ${y}`;
}

export function getNowTimeArgentina(baseDate: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('es-AR', {
    timeZone: AR_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(baseDate);
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '09';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour}:${minute}`;
}
