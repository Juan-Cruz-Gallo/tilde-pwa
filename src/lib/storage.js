import { uid } from './ids';
import { isValidKey } from './dates';
import { DEFAULT_ACCENT, isHex } from './colors';
import { isRecurrenceValid } from './recurrence';

export const STORAGE_KEY = 'tilde:data:v1';
export const SCHEMA_VERSION = 1;
export const SWIPE_ACTIONS = ['complete', 'delete', 'postpone', 'star', 'duplicate'];
export const PRIORITIES = ['high', 'medium', 'low'];
export const FOCUS_SORTS = ['priority', 'manual'];
export const THEMES = ['light', 'dark'];

export const DEFAULT_SETTINGS = {
  anytimeOnTop: false,
  showCompleted: false,
  accent: DEFAULT_ACCENT,
  swipeRight: 'complete',
  swipeLeft: 'delete',
  theme: 'light',
  focusSort: 'priority',
};

// ---------- Sanitizers (used on load and on backup import) ----------

export function sanitizeCategory(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name ?? '').trim();
  if (!name) return null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
    name: name.slice(0, 60),
    color: isHex(raw.color) ? raw.color.toUpperCase() : '#8E8E93',
    order: Number.isFinite(raw.order) ? raw.order : index,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
}

export function sanitizeTask(raw, categoryIds) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title ?? '').trim();
  if (!title) return null;
  const recurrence =
    raw.recurrence && typeof raw.recurrence === 'object' && isRecurrenceValid(raw.recurrence)
      ? { type: raw.recurrence.type, days: Array.isArray(raw.recurrence.days) ? raw.recurrence.days.filter((d) => d >= 0 && d <= 6) : [] }
      : null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
    title: title.slice(0, 300),
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    categoryId: categoryIds.has(raw.categoryId) ? raw.categoryId : null,
    date: recurrence ? null : isValidKey(raw.date) ? raw.date : null,
    reminder: typeof raw.reminder === 'string' && /^\d{2}:\d{2}$/.test(raw.reminder) ? raw.reminder : null,
    recurrence,
    completed: recurrence ? false : Boolean(raw.completed),
    completedAt: Number.isFinite(raw.completedAt) ? raw.completedAt : null,
    completedDates: recurrence && Array.isArray(raw.completedDates) ? raw.completedDates.filter(isValidKey) : [],
    starred: Boolean(raw.starred),
    priority: PRIORITIES.includes(raw.priority) ? raw.priority : null,
    subtasks: sanitizeSubtasks(raw.subtasks),
    // Routines: the day the subtask checks belong to (they read as unchecked on any other day).
    subtasksDay: recurrence && isValidKey(raw.subtasksDay) ? raw.subtasksDay : null,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
}

export function sanitizeSubtasks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s) => s && typeof s === 'object' && String(s.title ?? '').trim())
    .slice(0, 50)
    .map((s) => ({
      id: typeof s.id === 'string' && s.id ? s.id : uid(),
      title: String(s.title).trim().slice(0, 200),
      done: Boolean(s.done),
    }));
}

export function sanitizeSettings(raw) {
  const s = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
  return {
    anytimeOnTop: Boolean(s.anytimeOnTop),
    showCompleted: Boolean(s.showCompleted),
    accent: isHex(s.accent) ? s.accent.toUpperCase() : DEFAULT_ACCENT,
    swipeRight: SWIPE_ACTIONS.includes(s.swipeRight) ? s.swipeRight : DEFAULT_SETTINGS.swipeRight,
    swipeLeft: SWIPE_ACTIONS.includes(s.swipeLeft) ? s.swipeLeft : DEFAULT_SETTINGS.swipeLeft,
    theme: THEMES.includes(s.theme) ? s.theme : DEFAULT_SETTINGS.theme, // 'system' (removed) or invalid -> light
    focusSort: FOCUS_SORTS.includes(s.focusSort) ? s.focusSort : DEFAULT_SETTINGS.focusSort,
  };
}

export function sanitizeData(raw) {
  const categories = (Array.isArray(raw?.categories) ? raw.categories : [])
    .map(sanitizeCategory)
    .filter(Boolean);
  const ids = new Set(categories.map((c) => c.id));
  const tasks = (Array.isArray(raw?.tasks) ? raw.tasks : []).map((t) => sanitizeTask(t, ids)).filter(Boolean);
  return { categories, tasks, settings: sanitizeSettings(raw?.settings) };
}

// ---------- First launch: start completely empty ----------

export function seedData() {
  return { categories: [], tasks: [], settings: { ...DEFAULT_SETTINGS } };
}

// ---------- LocalStorage I/O ----------

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData();
    const parsed = JSON.parse(raw);
    return sanitizeData(parsed);
  } catch (error) {
    console.error('No se pudieron leer los datos guardados', error);
    return seedData();
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, categories: data.categories, tasks: data.tasks, settings: data.settings }),
    );
    return true;
  } catch (error) {
    console.error('No se pudieron guardar los datos', error);
    return false;
  }
}
