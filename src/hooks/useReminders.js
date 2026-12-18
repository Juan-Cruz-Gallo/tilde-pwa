import { useEffect, useRef } from 'react';
import { getState } from '../lib/store';
import { nowTime, todayKey } from '../lib/dates';
import { occursOn } from '../lib/recurrence';
import { showLocalNotification } from '../lib/notifications';

const FIRED_KEY = 'tilde:fired';

function loadFired(today) {
  try {
    const saved = JSON.parse(localStorage.getItem(FIRED_KEY));
    if (saved?.date === today && Array.isArray(saved.keys)) return new Set(saved.keys);
  } catch {
    /* ignore corrupted value */
  }
  return new Set();
}

/**
 * Fires reminders that are due today while the app is open (checks every 20 s and whenever
 * the app comes back to the foreground, so missed reminders of the day still show up).
 * Undated ("Cuando sea") tasks with a reminder fire every day until they are completed.
 */
export function useReminders(onReminder) {
  const callback = useRef(onReminder);
  callback.current = onReminder;

  useEffect(() => {
    const check = () => {
      const today = todayKey();
      const now = nowTime();
      const fired = loadFired(today);
      let changed = false;

      for (const task of getState().tasks) {
        if (!task.reminder || task.reminder > now) continue;
        const due = task.recurrence
          ? occursOn(task.recurrence, today) && !task.completedDates.includes(today)
          : !task.completed && (task.date === today || task.date === null);
        if (!due) continue;
        const key = `${task.id}@${task.reminder}`;
        if (fired.has(key)) continue;
        fired.add(key);
        changed = true;
        showLocalNotification(task.title, `Recordatorio de las ${task.reminder}`, key);
        callback.current?.(task);
      }
      if (changed) localStorage.setItem(FIRED_KEY, JSON.stringify({ date: today, keys: [...fired] }));
    };

    check();
    const id = setInterval(check, 20_000);
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
