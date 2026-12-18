import { useCallback, useMemo } from 'react';
import { Plus, Repeat, Settings } from 'lucide-react';
import { useAppState, moveTask } from '../lib/store';
import { buildAgenda } from '../lib/agenda';
import { addDays, longDate, sectionLabel, todayKey } from '../lib/dates';
import { goBack, navigate } from '../lib/router';
import { useToday } from '../hooks/useToday';
import { useUI } from '../components/ui-context';
import Header from '../components/Header';
import Menu from '../components/Menu';
import TaskCard from '../components/TaskCard';
import { DragProvider, useDragState } from '../components/DragContext';
import { Fab } from '../components/primitives';

function DaySection({ title, subtitle, items, dropKey, emptyText, onAdd, showDate, tone, postponable = false }) {
  const drag = useDragState();
  const isOver = Boolean(drag && dropKey && drag.over === dropKey);
  const isTarget = Boolean(drag && dropKey);

  return (
    <section
      data-drop={dropKey}
      className="-mx-2 rounded-[22px] px-2 py-2 transition-[background-color,box-shadow] duration-150"
      style={{
        background: isOver ? 'color-mix(in srgb, var(--accent) 14%, transparent)' : 'transparent',
        boxShadow: isOver ? 'inset 0 0 0 2px var(--accent)' : 'none',
      }}
    >
      <div className="mb-2 flex items-center gap-2 px-1">
        <h2 className={`text-[18px] font-bold tracking-tight ${tone === 'danger' ? 'text-[#FF3B30]' : ''}`}>{title}</h2>
        {subtitle && <span className="text-[13px] font-medium text-muted first-letter:uppercase">{subtitle}</span>}
        <span className="flex-1" />
        {onAdd && (
          <button
            type="button"
            aria-label={`Añadir tarea en ${title}`}
            onClick={onAdd}
            className="-my-2 flex h-11 w-11 items-center justify-center rounded-full text-muted active:bg-fill"
          >
            <Plus size={20} strokeWidth={2.4} />
          </button>
        )}
      </div>
      {items.length ? (
        <div className="space-y-2">
          {items.map((item) => (
            <TaskCard key={item.key} item={item} draggable showDate={showDate} dimmed={drag?.item.key === item.key} postponable={postponable} />
          ))}
        </div>
      ) : (
        <div
          className={`flex h-12 items-center justify-center rounded-2xl border-2 border-dashed text-[13.5px] font-medium transition-colors ${
            isTarget ? 'border-[var(--accent)] text-ink/70' : 'border-line text-muted'
          }`}
        >
          {isTarget ? 'Soltá acá' : emptyText}
        </div>
      )}
    </section>
  );
}

export default function Next7Screen() {
  const state = useAppState();
  const today = useToday();
  const { openTask, showToast } = useUI();
  const agenda = useMemo(() => buildAgenda(state, today), [state, today]);
  const tomorrow = addDays(today, 1);

  const handleDrop = useCallback(
    (item, date) => {
      moveTask(item.task.id, date);
      const label = date ? sectionLabel(date, todayKey()) : 'Cuando sea';
      showToast(`Movida a ${label}`, { actionLabel: 'Deshacer', onAction: () => moveTask(item.task.id, item.task.date) });
    },
    [showToast],
  );

  const anytime = (
    <DaySection
      key="anytime"
      dropKey="anytime"
      title="Cuando sea"
      subtitle="Sin fecha"
      items={agenda.anytime}
      emptyText="Nada pendiente sin fecha"
      onAdd={() => openTask({ defaults: { date: null } })}
    />
  );

  return (
    <DragProvider onDrop={handleDrop}>
      <div className="pb-safe-fab min-h-dvh">
        <Header
          title="Próximos 7 días"
          onBack={goBack}
          right={
            <Menu
              items={[
                { label: 'Rutinas', icon: Repeat, onSelect: () => navigate('/rutinas') },
                { label: 'Opciones', icon: Settings, onSelect: () => navigate('/opciones') },
              ]}
            />
          }
        />
        <div className="space-y-4 px-4 pt-1">
          {state.settings.anytimeOnTop && anytime}
          {agenda.overdue.length > 0 && (
            <DaySection title="Atrasadas" subtitle="Arrastralas a un día" items={agenda.overdue} showDate tone="danger" postponable />
          )}
          {agenda.days.map((day) => (
            <DaySection
              key={day.key}
              dropKey={day.key}
              title={day.label}
              subtitle={day.key === today || day.key === tomorrow ? longDate(day.key) : null}
              items={day.items}
              postponable={day.key === today}
              emptyText={day.key === today ? 'Nada pendiente para hoy' : 'Día libre'}
              onAdd={() => openTask({ defaults: { date: day.key } })}
            />
          ))}
          {!state.settings.anytimeOnTop && anytime}
          <p className="px-2 pt-2 text-center text-[12.5px] leading-snug text-muted">
            Mantené presionada una tarea para moverla a otro día. Deslizala para completarla o eliminarla.
          </p>
        </div>
        <Fab onClick={() => openTask({ defaults: { date: today } })} />
      </div>
    </DragProvider>
  );
}
