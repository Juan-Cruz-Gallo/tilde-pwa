import { useMemo } from 'react';
import { useUI } from '../components/ui-context';
import { deleteTask, duplicateTask, moveTask, postponeTask, restoreTask, toggleComplete, toggleStar } from '../lib/store';
import { todayKey } from '../lib/dates';

/** Task actions with feedback toasts and undo, shared by checkboxes, swipes and the editor. */
export function useTaskActions() {
  const { showToast } = useUI();
  return useMemo(() => {
    const api = {
      toggle(item) {
        toggleComplete(item.task.id, item.date);
        if (!item.done) {
          showToast(item.task.recurrence ? 'Rutina hecha por hoy' : 'Tarea completada', {
            actionLabel: 'Deshacer',
            onAction: () => toggleComplete(item.task.id, item.date),
          });
        }
      },
      delete(item) {
        const removed = deleteTask(item.task.id);
        showToast(item.task.recurrence ? 'Rutina eliminada' : 'Tarea eliminada', {
          actionLabel: 'Deshacer',
          onAction: () => restoreTask(removed),
        });
      },
      star(item) {
        toggleStar(item.task.id);
        showToast(item.task.starred ? 'Ya no está destacada' : 'Tarea destacada');
      },
      duplicate(item) {
        const copy = duplicateTask(item.task.id);
        showToast('Tarea duplicada', { actionLabel: 'Deshacer', onAction: () => copy && deleteTask(copy.id) });
      },
      postpone(item) {
        if (item.task.recurrence) {
          showToast('Las rutinas no se posponen: mañana vuelven solas');
          return;
        }
        const previous = postponeTask(item.task.id, todayKey());
        showToast('Pospuesta para mañana', { actionLabel: 'Deshacer', onAction: () => moveTask(item.task.id, previous) });
      },
      run(action, item) {
        if (action === 'complete') api.toggle(item);
        else api[action]?.(item);
      },
    };
    return api;
  }, [showToast]);
}
