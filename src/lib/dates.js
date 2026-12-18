// Date helpers. All dates are stored as local "YYYY-MM-DD" keys (never UTC ISO strings,
// which shift the day in negative-offset time zones such as Argentina at night).

export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
export const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const pad = (n) => String(n).padStart(2, '0');

export function toKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayKey = () => toKey(new Date());

export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export const weekdayOf = (key) => fromKey(key).getDay();

export const isValidKey = (key) => typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key);

export function nowTime() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Section title in the 7-day agenda: "Hoy", "Mañana", "Lunes 21". */
export function sectionLabel(key, today) {
  if (key === today) return 'Hoy';
  if (key === addDays(today, 1)) return 'Mañana';
  const d = fromKey(key);
  return `${DAY_NAMES[d.getDay()]} ${d.getDate()}`;
}

/** "viernes 18 de diciembre" (+ year when not the current one). */
export function longDate(key) {
  const d = fromKey(key);
  const base = `${DAY_NAMES[d.getDay()].toLowerCase()} ${d.getDate()} de ${MONTH_NAMES[d.getMonth()]}`;
  return d.getFullYear() === new Date().getFullYear() ? base : `${base} de ${d.getFullYear()}`;
}

/** Compact label for chips and badges: "Hoy", "Mañana", "Ayer", "lun 21 dic". */
export function shortDate(key, today) {
  if (!key) return 'Cuando sea';
  if (key === today) return 'Hoy';
  if (key === addDays(today, 1)) return 'Mañana';
  if (key === addDays(today, -1)) return 'Ayer';
  const d = fromKey(key);
  const base = `${DAY_SHORT[d.getDay()].toLowerCase()} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
  return d.getFullYear() === fromKey(today).getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

/** Group title for lists grouped by date: "Hoy", "Mañana", "Ayer", "lunes 21 de diciembre". */
export function groupLabel(key, today) {
  if (key === today) return 'Hoy';
  if (key === addDays(today, 1)) return 'Mañana';
  if (key === addDays(today, -1)) return 'Ayer';
  const label = longDate(key);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Month grid (weeks start on Monday). Cells outside the month are null. */
export function monthMatrix(year, month) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toKey(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
