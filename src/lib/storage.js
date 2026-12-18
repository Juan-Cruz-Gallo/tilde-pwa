import { uid } from './ids';
import { addDays, isValidKey, todayKey } from './dates';
import { DEFAULT_ACCENT, isHex } from './colors';
import { isRecurrenceValid } from './recurrence';

export const STORAGE_KEY = 'tilde:data:v1';
export const SCHEMA_VERSION = 1;
export const SWIPE_ACTIONS = ['complete', 'delete', 'star', 'duplicate'];

export const DEFAULT_SETTINGS = {
  anytimeOnTop: false,
  showCompleted: false,
  accent: DEFAULT_ACCENT,
  swipeRight: 'complete',
  swipeLeft: 'delete',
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
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
}

export function sanitizeSettings(raw) {
  const s = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
  return {
    anytimeOnTop: Boolean(s.anytimeOnTop),
    showCompleted: Boolean(s.showCompleted),
    accent: isHex(s.accent) ? s.accent.toUpperCase() : DEFAULT_ACCENT,
    swipeRight: SWIPE_ACTIONS.includes(s.swipeRight) ? s.swipeRight : DEFAULT_SETTINGS.swipeRight,
    swipeLeft: SWIPE_ACTIONS.includes(s.swipeLeft) ? s.swipeLeft : DEFAULT_SETTINGS.swipeLeft,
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

// ---------- Seed data for the first launch ----------

export function seedData() {
  const today = todayKey();
  const now = Date.now();
  const personal = { id: uid(), name: 'Personal', color: '#0A84FF', order: 0, createdAt: now };
  const facultad = { id: uid(), name: 'Facultad', color: '#FF6B3D', order: 1, createdAt: now };
  const rutina = { id: uid(), name: 'Rutina', color: '#AF52DE', order: 2, createdAt: now };
  const base = { notes: '', reminder: null, recurrence: null, completed: false, completedAt: null, completedDates: [], starred: false };
  return {
    categories: [personal, facultad, rutina],
    tasks: [
      { ...base, id: uid(), title: 'Comprar yerba y frutas', categoryId: personal.id, date: today, createdAt: now },
      {
        ...base,
        id: uid(),
        title: 'Repasar para el parcial',
        categoryId: facultad.id,
        date: addDays(today, 1),
        notes: 'Unidades 3 y 4. Hacer los ejercicios de la guía.',
        reminder: '18:00',
        starred: true,
        createdAt: now + 1,
      },
      {
        ...base,
        id: uid(),
        title: 'Salir a caminar 30 minutos',
        categoryId: rutina.id,
        date: null,
        recurrence: { type: 'weekdays', days: [] },
        createdAt: now + 2,
      },
      { ...base, id: uid(), title: 'Leer un libro nuevo', categoryId: personal.id, date: null, createdAt: now + 3 },
    ],
    settings: { ...DEFAULT_SETTINGS },
  };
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
