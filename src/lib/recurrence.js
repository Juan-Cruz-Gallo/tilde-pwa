import { weekdayOf, DAY_SHORT } from './dates';

export const RECURRENCE_OPTIONS = [
  { id: 'daily', label: 'Diaria' },
  { id: 'weekdays', label: 'Lun a Vie' },
  { id: 'weekends', label: 'Fin de semana' },
  { id: 'weekly', label: 'Semanal' },
  { id: 'custom', label: 'Días específicos' },
];

/** Monday-first order with the usual Spanish single-letter initials. */
export const WEEK_ORDER = [
  { day: 1, letter: 'L' },
  { day: 2, letter: 'M' },
  { day: 3, letter: 'X' },
  { day: 4, letter: 'J' },
  { day: 5, letter: 'V' },
  { day: 6, letter: 'S' },
  { day: 0, letter: 'D' },
];

export function occursOn(recurrence, key) {
  if (!recurrence) return false;
  const wd = weekdayOf(key);
  switch (recurrence.type) {
    case 'daily':
      return true;
    case 'weekdays':
      return wd >= 1 && wd <= 5;
    case 'weekends':
      return wd === 0 || wd === 6;
    case 'weekly':
    case 'custom':
      return Array.isArray(recurrence.days) && recurrence.days.includes(wd);
    default:
      return false;
  }
}

const sortDays = (days) => [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));

/** Badge text: "Diaria", "Lun-Vie", "Sáb-Dom", "Cada lun", "Lun, Mié, Vie". */
export function recurrenceLabel(recurrence) {
  if (!recurrence) return '';
  switch (recurrence.type) {
    case 'daily':
      return 'Diaria';
    case 'weekdays':
      return 'Lun-Vie';
    case 'weekends':
      return 'Sáb-Dom';
    case 'weekly':
      return recurrence.days?.length ? `Cada ${DAY_SHORT[recurrence.days[0]].toLowerCase()}` : 'Semanal';
    case 'custom': {
      const days = sortDays(recurrence.days || []);
      if (days.length === 7) return 'Diaria';
      return days.map((d) => DAY_SHORT[d]).join(', ') || 'Sin días';
    }
    default:
      return '';
  }
}

export function isRecurrenceValid(recurrence) {
  if (!recurrence) return true;
  if (recurrence.type === 'weekly' || recurrence.type === 'custom') return recurrence.days?.length > 0;
  return RECURRENCE_OPTIONS.some((o) => o.id === recurrence.type);
}
