import { useMemo } from 'react';
import { CircleCheck, Trash2 } from 'lucide-react';
import { clearCompleted, completedDayKey, countCompleted, restoreCleared, useAppState } from '../lib/store';
import { completedTasks, groupByDate, makeItem } from '../lib/agenda';
import { groupLabel } from '../lib/dates';
import { goBack } from '../lib/router';
import { useToday } from '../hooks/useToday';
import { useUI } from '../components/ui-context';
import Header from '../components/Header';
import TaskCard from '../components/TaskCard';
import { EmptyState } from '../components/primitives';

export default function CompletedScreen() {
  const state = useAppState();
  const today = useToday();
  const { openActionSheet, showToast } = useUI();

  const clear = (options) => {
    const removed = clearCompleted(options);
    if (!removed.length) return;
    showToast(removed.length === 1 ? '1 tarea eliminada' : `${removed.length} tareas eliminadas`, {
      actionLabel: 'Deshacer',
      onAction: () => restoreCleared(removed),
    });
  };

  const askClear = () => {
    const old = countCompleted({ olderThanDays: 30 });
    const n = (k) => (k === 1 ? '1 tarea' : `${k} tareas`);
    openActionSheet({
      title: 'Limpiar completadas',
      message: 'Las rutinas y sus rachas no se tocan.',
      actions: [
        ...(old > 0 ? [{ label: `Las de más de 30 días (${n(old)})`, onSelect: () => clear({ olderThanDays: 30 }) }] : []),
        { label: `Todas (${n(total)})`, danger: true, onSelect: () => clear() },
      ],
    });
  };

  const groups = useMemo(() => {
    const items = completedTasks(state)
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
      .map((t) => makeItem(t));
    return groupByDate(items, (item) => completedDayKey(item.task) ?? 'sin-fecha');
  }, [state]);

  const total = groups.reduce((n, [, items]) => n + items.length, 0);

  return (
    <div className="pb-safe-fab min-h-dvh">
      <Header
        title="Completadas"
        onBack={goBack}
        right={
          total > 0 && (
            <button
              type="button"
              onClick={askClear}
              className="-my-1 mr-1 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-[#FF3B30] active:bg-fill"
            >
              <Trash2 size={17} />
              Limpiar
            </button>
          )
        }
      />
      <div className="space-y-5 px-4 pt-1">
        {groups.length ? (
          groups.map(([key, items]) => (
            <section key={key}>
              <h2 className="mb-2 px-1 text-[15px] font-bold text-muted">{key === 'sin-fecha' ? 'Sin fecha' : groupLabel(key, today)}</h2>
              <div className="space-y-2">
                {items.map((item) => (
                  <TaskCard key={item.key} item={item} />
                ))}
              </div>
            </section>
          ))
        ) : (
          <EmptyState icon={CircleCheck} title="Todavía no completaste tareas" subtitle="Marcá una tarea con el círculo y va a aparecer acá." />
        )}
      </div>
    </div>
  );
}
