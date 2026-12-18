import { useMemo } from 'react';
import { CircleCheck, Trash2 } from 'lucide-react';
import { clearCompleted, completedDayKey, useAppState } from '../lib/store';
import { completedTasks, groupByDate, makeItem } from '../lib/agenda';
import { groupLabel } from '../lib/dates';
import { goBack } from '../lib/router';
import { useToday } from '../hooks/useToday';
import { useUI } from '../components/ui-context';
import Header from '../components/Header';
import TaskCard from '../components/TaskCard';
import { EmptyState, IconButton } from '../components/primitives';

export default function CompletedScreen() {
  const state = useAppState();
  const today = useToday();
  const { openActionSheet } = useUI();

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
            <IconButton
              label="Borrar completadas"
              className="text-[#FF3B30]"
              onClick={() =>
                openActionSheet({
                  title: 'Borrar tareas completadas',
                  message: `Se van a eliminar ${total === 1 ? '1 tarea' : `${total} tareas`}. Las rutinas no se tocan.`,
                  actions: [{ label: 'Borrar todas', danger: true, onSelect: clearCompleted }],
                })
              }
            >
              <Trash2 size={22} />
            </IconButton>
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
