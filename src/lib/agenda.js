// Derived data (selectors). Routine occurrences are projected on the fly, never stored:
// a routine is a single record whose `completedDates` marks which occurrences are done.
import { addDays, sectionLabel } from './dates';
import { occursOn } from './recurrence';

export const isRoutine = (task) => Boolean(task.recurrence);

/** A renderable occurrence: one-off tasks map 1:1, routines yield one item per matching date. */
export function makeItem(task, date = task.date) {
  const done = isRoutine(task) ? task.completedDates.includes(date) : task.completed;
  return { key: isRoutine(task) ? `${task.id}@${date}` : task.id, task, date, done };
}

export function sortItems(items) {
  return [...items].sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      Number(b.task.starred) - Number(a.task.starred) ||
      (a.task.reminder ?? '99:99').localeCompare(b.task.reminder ?? '99:99') ||
      a.task.createdAt - b.task.createdAt,
  );
}

export function buildAgenda(state, today) {
  const { showCompleted } = state.settings;
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const last = days[6];
  const byDay = Object.fromEntries(days.map((d) => [d, []]));
  const overdue = [];
  const anytime = [];

  for (const task of state.tasks) {
    if (isRoutine(task)) {
      for (const day of days) {
        if (!occursOn(task.recurrence, day)) continue;
        const item = makeItem(task, day);
        if (!item.done || showCompleted) byDay[day].push(item);
      }
      continue;
    }
    const item = makeItem(task);
    if (!task.date) {
      if (!task.completed || showCompleted) anytime.push(item);
    } else if (task.date < today) {
      if (!task.completed) overdue.push(item);
    } else if (task.date <= last) {
      if (!task.completed || showCompleted) byDay[task.date].push(item);
    }
  }

  return {
    overdue: sortItems(overdue).sort((a, b) => a.date.localeCompare(b.date)),
    days: days.map((key) => ({ key, label: sectionLabel(key, today), items: sortItems(byDay[key]) })),
    anytime: sortItems(anytime),
  };
}

export function next7PendingCount(state, today) {
  const last = addDays(today, 6);
  let count = 0;
  for (const task of state.tasks) {
    if (isRoutine(task)) {
      for (let i = 0; i < 7; i++) {
        const day = addDays(today, i);
        if (occursOn(task.recurrence, day) && !task.completedDates.includes(day)) count++;
      }
    } else if (!task.completed && task.date && task.date <= last) {
      count++; // includes overdue tasks, which the agenda also shows
    }
  }
  return count;
}

export const completedTasks = (state) => state.tasks.filter((t) => !isRoutine(t) && t.completed);

export const scheduledTasks = (state, today) =>
  state.tasks.filter((t) => !isRoutine(t) && !t.completed && t.date && t.date >= today);

export const routines = (state) => state.tasks.filter(isRoutine);

/** Pending count shown on a category card: open one-off tasks + routines still due today. */
export function categoryPendingCount(state, categoryId, today) {
  return state.tasks.filter((t) => {
    if (t.categoryId !== categoryId) return false;
    if (isRoutine(t)) return occursOn(t.recurrence, today) && !t.completedDates.includes(today);
    return !t.completed;
  }).length;
}

const normalize = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const SEARCH_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendientes' },
  { id: 'routines', label: 'Rutinas' },
  { id: 'overdue', label: 'Atrasadas' },
];

const STATUS_TEST = {
  all: () => true,
  // Pending: open one-off tasks, plus routines still to do today.
  pending: (t, today) => (isRoutine(t) ? occursOn(t.recurrence, today) && !t.completedDates.includes(today) : !t.completed),
  routines: (t) => isRoutine(t),
  overdue: (t, today) => !isRoutine(t) && !t.completed && Boolean(t.date) && t.date < today,
};

/** Search text (title or notes) combined with a quick filter and an optional category. */
export function searchTasks(state, query, { status = null, categoryId = null, today } = {}) {
  const q = normalize(query.trim());
  const test = STATUS_TEST[status] ?? STATUS_TEST.all;
  if (!q && !status && !categoryId) return []; // nothing typed or picked yet: keep the home screen
  return state.tasks
    .filter((t) => (!q || normalize(t.title).includes(q) || normalize(t.notes).includes(q)) && test(t, today) && (!categoryId || t.categoryId === categoryId))
    .map((t) => (isRoutine(t) ? makeItem(t, today) : makeItem(t)))
    .sort(
      (a, b) =>
        Number(a.done) - Number(b.done) ||
        Number(isRoutine(a.task)) - Number(isRoutine(b.task)) ||
        (a.date ?? '9999').localeCompare(b.date ?? '9999'),
    );
}

export function groupByDate(items, getDate) {
  const groups = new Map();
  for (const item of items) {
    const key = getDate(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.entries()];
}

export const tasksLabel = (n) => (n === 0 ? 'Sin tareas pendientes' : n === 1 ? '1 tarea' : `${n} tareas`);

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
export const priorityRank = (task) => PRIORITY_RANK[task.priority] ?? 3;

/**
 * "Hoy / Enfoque": only what is still pending for today plus overdue one-off tasks.
 * sort 'priority': Alta > Media > Baja > sin prioridad, then overdue first; 'manual': overdue first.
 */
export function buildFocus(state, today, sort = 'priority') {
  const items = [];
  for (const task of state.tasks) {
    if (isRoutine(task)) {
      if (occursOn(task.recurrence, today) && !task.completedDates.includes(today)) items.push(makeItem(task, today));
    } else if (!task.completed && task.date && task.date <= today) {
      items.push({ ...makeItem(task), overdue: task.date < today });
    }
  }
  const base = sortItems(items);
  const overdueFirst = (a, b) => Number(Boolean(b.overdue)) - Number(Boolean(a.overdue)) || (a.overdue && b.overdue ? a.date.localeCompare(b.date) : 0);
  return sort === 'priority'
    ? base.sort((a, b) => priorityRank(a.task) - priorityRank(b.task) || overdueFirst(a, b))
    : base.sort(overdueFirst);
}
