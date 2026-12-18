// Minimal global store on top of useSyncExternalStore. The whole state object is
// replaced on every change, so components can memoize derived data on `state`.
import { useSyncExternalStore } from 'react';
import { loadData, saveData, sanitizeData, sanitizeSubtasks } from './storage';
import { uid } from './ids';
import { addDays, toKey } from './dates';
import { subtasksOn } from './routineStats';

let state = loadData();
const listeners = new Set();
let saveTimer = null;

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveData(state), 150);
}

// Flush pending writes when the app goes to background (iOS may kill it right after).
if (typeof window !== 'undefined') {
  const flush = () => {
    clearTimeout(saveTimer);
    saveData(state);
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  saveData(state); // persist seed data on first launch
}

export const getState = () => state;

function setState(updater) {
  state = { ...state, ...updater(state) };
  persist();
  emit();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState() {
  return useSyncExternalStore(subscribe, getState, getState);
}

const mapTasks = (fn) => setState((s) => ({ tasks: s.tasks.map(fn) }));
const patchTask = (id, patch) => mapTasks((t) => (t.id === id ? { ...t, ...patch } : t));

// ---------- Task actions ----------

export function addTask(input) {
  const task = {
    id: uid(),
    title: input.title.trim(),
    notes: input.notes ?? '',
    categoryId: input.categoryId ?? null,
    date: input.recurrence ? null : input.date ?? null,
    reminder: input.reminder ?? null,
    recurrence: input.recurrence ?? null,
    completed: false,
    completedAt: null,
    completedDates: [],
    starred: Boolean(input.starred),
    priority: input.priority ?? null,
    subtasks: sanitizeSubtasks(input.subtasks),
    subtasksDay: input.recurrence ? (input.subtasksDay ?? null) : null,
    createdAt: Date.now(),
  };
  setState((s) => ({ tasks: [...s.tasks, task] }));
  return task;
}

export function updateTask(id, changes) {
  mapTasks((t) => {
    if (t.id !== id) return t;
    const next = { ...t, ...changes, title: (changes.title ?? t.title).trim() };
    if ('subtasks' in changes) next.subtasks = sanitizeSubtasks(changes.subtasks);
    if (!next.recurrence) next.subtasksDay = null;
    if (next.recurrence) {
      next.date = null;
      next.completed = false;
      next.completedAt = null;
    } else if (t.recurrence) {
      next.completedDates = []; // routine turned into a one-off task
    }
    return next;
  });
}

// Where each removed task was, so "Deshacer" puts it back in exactly the same place.
const removedIndex = new WeakMap();

const insertAt = (list, index, item) => {
  const at = Number.isInteger(index) ? Math.min(Math.max(index, 0), list.length) : list.length;
  return [...list.slice(0, at), item, ...list.slice(at)];
};

/** Removes a task and returns it, so the caller can offer "Deshacer". */
export function deleteTask(id) {
  const index = state.tasks.findIndex((t) => t.id === id);
  if (index < 0) return undefined;
  const removed = state.tasks[index];
  removedIndex.set(removed, index);
  setState((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
  return removed;
}

export function restoreTask(task) {
  if (!task) return;
  setState((s) => (s.tasks.some((t) => t.id === task.id) ? {} : { tasks: insertAt(s.tasks, removedIndex.get(task), task) }));
}

/** One-off tasks toggle `completed`; routines toggle only the given occurrence date. */
export function toggleComplete(id, date) {
  mapTasks((t) => {
    if (t.id !== id) return t;
    if (t.recurrence) {
      const done = t.completedDates.includes(date);
      return { ...t, completedDates: done ? t.completedDates.filter((d) => d !== date) : [...t.completedDates, date] };
    }
    return { ...t, completed: !t.completed, completedAt: t.completed ? null : Date.now() };
  });
}

export function toggleStar(id) {
  mapTasks((t) => (t.id === id ? { ...t, starred: !t.starred } : t));
}

export function duplicateTask(id) {
  const source = state.tasks.find((t) => t.id === id);
  if (!source) return null;
  const copy = {
    ...source,
    id: uid(),
    completed: false,
    completedAt: null,
    completedDates: [],
    subtasks: (source.subtasks ?? []).map((s) => ({ ...s, id: uid(), done: false })),
    subtasksDay: null,
    createdAt: Date.now(),
  };
  setState((s) => ({ tasks: [...s.tasks, copy] }));
  return copy;
}

export function moveTask(id, date) {
  patchTask(id, { date });
}

/**
 * "Posponer a mañana": one day after the task's date, or tomorrow when it is overdue or undated
 * (so an overdue task never stays overdue). Routines are not postponed. Returns the previous date.
 */
export function postponeTask(id, today) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task || task.recurrence) return undefined;
  const base = task.date && task.date >= today ? task.date : today;
  patchTask(id, { date: addDays(base, 1) });
  return task.date;
}

/** Checks or unchecks one subtask. For routines the checks belong to `date` (a new day starts clean). */
export function toggleSubtask(taskId, subtaskId, date) {
  mapTasks((t) => {
    if (t.id !== taskId) return t;
    const flip = (s) => (s.id === subtaskId ? { ...s, done: !s.done } : s);
    if (!t.recurrence) return { ...t, subtasks: (t.subtasks ?? []).map(flip) };
    return { ...t, subtasks: subtasksOn(t, date).map(flip), subtasksDay: date };
  });
}

const DAY_MS = 864e5;

/**
 * Deletes completed one-off tasks, all of them or only those completed more than `olderThanDays`
 * ago (tasks with no completion time are kept then). Routines are never touched, so their history
 * and streaks stay. Returns the removed tasks with their positions, for "Deshacer".
 */
export function clearCompleted({ olderThanDays = null } = {}) {
  const cutoff = olderThanDays === null ? null : Date.now() - olderThanDays * DAY_MS;
  const matches = (t) => !t.recurrence && t.completed && (cutoff === null || (t.completedAt !== null && t.completedAt < cutoff));
  const removed = state.tasks.map((task, index) => ({ task, index })).filter(({ task }) => matches(task));
  if (removed.length) setState((s) => ({ tasks: s.tasks.filter((t) => !matches(t)) }));
  return removed;
}

export function countCompleted({ olderThanDays = null } = {}) {
  const cutoff = olderThanDays === null ? null : Date.now() - olderThanDays * DAY_MS;
  return state.tasks.filter((t) => !t.recurrence && t.completed && (cutoff === null || (t.completedAt !== null && t.completedAt < cutoff))).length;
}

/** Puts back what clearCompleted removed, each task at its original position. */
export function restoreCleared(removed) {
  setState((s) => {
    let tasks = s.tasks;
    for (const { task, index } of [...removed].sort((a, b) => a.index - b.index)) {
      if (!tasks.some((t) => t.id === task.id)) tasks = insertAt(tasks, index, task);
    }
    return { tasks };
  });
}

// ---------- Category actions ----------

export function addCategory({ name, color }) {
  const category = { id: uid(), name: name.trim(), color, order: state.categories.length, createdAt: Date.now() };
  setState((s) => ({ categories: [...s.categories, category] }));
  return category;
}

export function updateCategory(id, { name, color }) {
  setState((s) => ({ categories: s.categories.map((c) => (c.id === id ? { ...c, name: name.trim(), color } : c)) }));
}

/** Deletes the category; its tasks are kept as uncategorized unless `deleteTasks` is true. */
export function deleteCategory(id, { deleteTasks = false } = {}) {
  setState((s) => ({
    categories: s.categories.filter((c) => c.id !== id),
    tasks: deleteTasks
      ? s.tasks.filter((t) => t.categoryId !== id)
      : s.tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t)),
  }));
}

// ---------- Settings & data ----------

export function updateSettings(patch) {
  setState((s) => ({ settings: { ...s.settings, ...patch } }));
}

export function replaceAllData(raw) {
  const data = sanitizeData(raw);
  setState(() => data);
  return data;
}

export const completedDayKey = (task) => (task.completedAt ? toKey(new Date(task.completedAt)) : null);
