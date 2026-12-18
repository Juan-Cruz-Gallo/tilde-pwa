import { useMemo } from 'react';
import { Repeat } from 'lucide-react';
import { useAppState } from '../lib/store';
import { makeItem, routines } from '../lib/agenda';
import { occursOn } from '../lib/recurrence';
import { goBack } from '../lib/router';
import { useToday } from '../hooks/useToday';
import { useUI } from '../components/ui-context';
import Header from '../components/Header';
import TaskCard from '../components/TaskCard';
import { EmptyState, Fab } from '../components/primitives';

export default function RoutinesScreen() {
  const state = useAppState();
  const today = useToday();
  const { openTask } = useUI();

  const items = useMemo(() => {
    const order = new Map(state.categories.map((c) => [c.id, c.order]));
    return routines(state)
      .sort((a, b) => (order.get(a.categoryId) ?? 999) - (order.get(b.categoryId) ?? 999) || a.createdAt - b.createdAt)
      .map((t) => makeItem(t, today));
  }, [state, today]);

  const dueToday = items.filter((i) => occursOn(i.task.recurrence, today));
  const otherDays = items.filter((i) => !occursOn(i.task.recurrence, today));

  return (
    <div className="pb-safe-fab min-h-dvh">
      <Header title="Rutinas" onBack={goBack} />
      <div className="space-y-6 px-4 pt-1">
        {items.length === 0 && (
          <EmptyState icon={Repeat} title="No tenés rutinas todavía" subtitle="Creá una tarea y activá Rutina para que se repita sola." />
        )}
        {dueToday.length > 0 && (
          <section>
            <h2 className="mb-2 px-1 text-[15px] font-bold text-muted">Tocan hoy</h2>
            <div className="space-y-2">
              {dueToday.map((item) => (
                <TaskCard key={item.key} item={item} />
              ))}
            </div>
          </section>
        )}
        {otherDays.length > 0 && (
          <section>
            <h2 className="mb-2 px-1 text-[15px] font-bold text-muted">Otros días</h2>
            <div className="space-y-2">
              {otherDays.map((item) => (
                <TaskCard key={item.key} item={item} checkable={false} />
              ))}
            </div>
          </section>
        )}
      </div>
      <Fab label="Nueva rutina" onClick={() => openTask({ defaults: { date: null, recurrence: { type: 'daily', days: [] } } })} />
    </div>
  );
}
