import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleCheck, Inbox, Pencil, Repeat, Trash2 } from 'lucide-react';
import { deleteCategory, useAppState } from '../lib/store';
import { isRoutine, makeItem, sortItems } from '../lib/agenda';
import { readableText } from '../lib/colors';
import { occursOn } from '../lib/recurrence';
import { goBack } from '../lib/router';
import { useToday } from '../hooks/useToday';
import { usePageBackground } from '../hooks/useTheme';
import { useUI } from '../components/ui-context';
import Header from '../components/Header';
import Menu from '../components/Menu';
import TaskCard from '../components/TaskCard';
import { EmptyState, Fab, Segmented } from '../components/primitives';

const TABS = [
  { value: 'once', label: 'Una vez' },
  { value: 'routines', label: 'Rutinas' },
  { value: 'done', label: 'Completadas' },
];

const EMPTY = {
  once: { icon: Inbox, title: 'No hay tareas pendientes', subtitle: 'Tocá + para sumar una tarea a esta categoría.' },
  routines: { icon: Repeat, title: 'Sin rutinas', subtitle: 'Las tareas que se repiten van a aparecer acá.' },
  done: { icon: CircleCheck, title: 'Nada completado todavía', subtitle: 'Cuando termines una tarea la vas a ver acá.' },
};

export default function CategoryScreen({ id }) {
  const state = useAppState();
  const today = useToday();
  const { openTask, openCategory, openActionSheet } = useUI();
  const category = state.categories.find((c) => c.id === id);
  const background = category?.color ?? '#F8F9FA';
  const fg = readableText(background);
  const [tab, setTab] = useState('once');
  const touch = useRef(null);
  usePageBackground(background);

  useEffect(() => {
    if (!category) window.location.replace('#/');
  }, [category]);

  const lists = useMemo(() => {
    const tasks = state.tasks.filter((t) => t.categoryId === id);
    const once = tasks
      .filter((t) => !isRoutine(t) && !t.completed)
      .map((t) => makeItem(t))
      .sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999') || Number(b.task.starred) - Number(a.task.starred));
    const routines = sortItems(tasks.filter(isRoutine).map((t) => makeItem(t, today)));
    const done = tasks
      .filter((t) => !isRoutine(t) && t.completed)
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
      .map((t) => makeItem(t));
    return { once, routines, done };
  }, [state.tasks, id, today]);

  if (!category) return null;

  // Swipe between tabs, only when the gesture does not start on a task card (cards own their swipe).
  const onTouchStart = (e) => {
    if (e.target.closest('[data-task-card]')) return (touch.current = null);
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const index = TABS.findIndex((t) => t.value === tab);
    const next = TABS[index + (dx < 0 ? 1 : -1)];
    if (next) setTab(next.value);
  };

  const askDelete = () =>
    openActionSheet({
      title: `Eliminar "${category.name}"`,
      message: 'Elegí qué hacer con sus tareas.',
      actions: [
        {
          label: 'Eliminar y conservar tareas',
          hold: true,
          onSelect: () => {
            deleteCategory(category.id);
            goBack();
          },
        },
        {
          label: 'Eliminar con todas sus tareas',
          danger: true,
          hold: true,
          onSelect: () => {
            deleteCategory(category.id, { deleteTasks: true });
            goBack();
          },
        },
      ],
    });

  const items = lists[tab];
  const empty = EMPTY[tab];

  return (
    <div className="pb-safe-fab min-h-dvh" style={{ background, color: fg }}>
      <Header
        title={category.name}
        onBack={goBack}
        background={background}
        color={fg}
        right={
          <Menu
            buttonClassName="active:bg-white/20"
            items={[
              { label: 'Editar categoría', icon: Pencil, onSelect: () => openCategory({ category }) },
              { label: 'Eliminar categoría', icon: Trash2, danger: true, onSelect: askDelete },
            ]}
          />
        }
      />

      <div className="px-4 pt-1 pb-4">
        <Segmented options={TABS} value={tab} onChange={setTab} variant={fg === '#FFFFFF' ? 'glass' : 'light'} activeColor={fg === '#FFFFFF' ? background : undefined} />
      </div>

      <div className="min-h-[60dvh] px-4" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {items.length ? (
          <div key={tab} className="anim-fade-in space-y-2">
            {items.map((item) => (
              <TaskCard
                key={item.key}
                item={item}
                tinted={false}
                showDate={tab === 'once'}
                checkable={!item.task.recurrence || occursOn(item.task.recurrence, today)}
              />
            ))}
          </div>
        ) : (
          <EmptyState icon={empty.icon} title={empty.title} subtitle={empty.subtitle} color={fg} />
        )}
      </div>

      <Fab
        label="Nueva tarea en esta categoría"
        background="#FFFFFF"
        color={fg === '#FFFFFF' ? background : '#1C1C1E'}
        onClick={() =>
          openTask({
            defaults: {
              categoryId: category.id,
              ...(tab === 'routines' ? { recurrence: { type: 'daily', days: [] }, date: null } : {}),
            },
          })
        }
      />
    </div>
  );
}
