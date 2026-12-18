// Routine history helpers. A routine's history is its `completedDates` list (local day keys), so a
// new day always starts unchecked without mutating anything, and past days stay recorded.
import { addDays, toKey } from './dates';
import { occursOn } from './recurrence';

const MAX_LOOKBACK = 3660;

/**
 * Consecutive scheduled occurrences completed, counting back from today. Today only adds to the
 * streak once it is done; while it is still pending the streak from previous days is kept.
 */
export function routineStreak(task, today) {
  if (!task.recurrence) return 0;
  const done = new Set(task.completedDates);
  const start = toKey(new Date(task.createdAt));
  let streak = 0;
  let day = today;
  for (let i = 0; i < MAX_LOOKBACK; i++, day = addDays(day, -1)) {
    if (!occursOn(task.recurrence, day)) {
      if (day < start) break;
      continue;
    }
    if (done.has(day)) streak++;
    else if (day === today) continue; // still pending today: doesn't break the streak yet
    else break;
  }
  return streak;
}

/** Last 7 calendar days (oldest first) with whether the routine was due and done each day. */
export function lastSevenDays(task, today) {
  const done = new Set(task.completedDates);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6);
    return { day, due: occursOn(task.recurrence, day), done: done.has(day) };
  });
}

/** Subtask checks as seen on `date`: routine checks only count on the day they were made. */
export function subtasksOn(task, date) {
  const list = task.subtasks ?? [];
  if (!task.recurrence || task.subtasksDay === date) return list;
  return list.map((s) => (s.done ? { ...s, done: false } : s));
}

export function subtaskProgress(task, date) {
  const list = subtasksOn(task, date);
  return { done: list.filter((s) => s.done).length, total: list.length };
}
