import { useMemo, useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppState } from '../lib/store';
import { groupByDate, isRoutine, makeItem, scheduledTasks, sortItems } from '../lib/agenda';
import { MONTH_NAMES, addDays, fromKey, groupLabel, monthMatrix } from '../lib/dates';
import { goBack } from '../lib/router';
import { useToday } from '../hooks/useToday';
import { useUI } from '../components/ui-context';
import Header from '../components/Header';
import TaskCard from '../components/TaskCard';
import { EmptyState, Fab, IconButton } from '../components/primitives';

const WEEK_HEADER = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function MonthCalendar({ year, month, onMonthChange, selected, onSelect, today, dots }) {
  const weeks = monthMatrix(year, month);
  const shift = (delta) => {
    const d = new Date(year, month + delta, 1);
    onMonthChange(d.getFullYear(), d.getMonth());
  };
  return (
    <div className="rounded-2xl bg-surface p-3 shadow-card">
      <div className="mb-1 flex items-center justify-between">
        <IconButton label="Mes anterior" onClick={() => shift(-1)}>
          <ChevronLeft size={22} />
        </IconButton>
        <p className="text-[17px] font-bold first-letter:uppercase">
          {MONTH_NAMES[month]} {year}
        </p>
        <IconButton label="Mes siguiente" onClick={() => shift(1)}>
          <ChevronRight size={22} />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-muted">
        {WEEK_HEADER.map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>
      {weeks.map((week, i) => (
        <div key={i} className="grid grid-cols-7">
          {week.map((key, j) => {
            if (!key) return <span key={j} />;
            const isSelected = key === selected;
            const isToday = key === today;
            const colors = dots.get(key) ?? [];
            return (
              <button
                key={key}
                type="button"
                aria-label={groupLabel(key, today)}
                aria-pressed={isSelected}
                onClick={() => onSelect(isSelected ? null : key)}
                className="flex h-12 flex-col items-center justify-center gap-[3px]"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-[15px] ${isToday || isSelected ? 'font-bold' : ''} ${
                    key < today && !isSelected ? 'text-muted' : ''
                  }`}
                  style={
                    isSelected
                      ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                      : isToday
                        ? { boxShadow: 'inset 0 0 0 2px var(--accent)' }
                        : undefined
                  }
                >
                  {fromKey(key).getDate()}
                </span>
                <span className="flex h-[5px] gap-[3px]">
                  {colors.slice(0, 3).map((color, k) => (
                    <span key={k} className="h-[5px] w-[5px] rounded-full" style={{ background: color }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function ScheduledScreen() {
  const state = useAppState();
  const today = useToday();
  const { openTask } = useUI();
  const now = fromKey(today);
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selected, setSelected] = useState(null);

  const dots = useMemo(() => {
    const colorOf = new Map(state.categories.map((c) => [c.id, c.color]));
    const map = new Map();
    for (const t of state.tasks) {
      if (isRoutine(t) || t.completed || !t.date) continue;
      if (!map.has(t.date)) map.set(t.date, []);
      map.get(t.date).push(colorOf.get(t.categoryId) ?? '#8E8E93');
    }
    return map;
  }, [state]);

  const groups = useMemo(() => {
    if (selected) {
      const items = state.tasks.filter((t) => !isRoutine(t) && t.date === selected && (!t.completed || state.settings.showCompleted));
      return [[selected, sortItems(items.map((t) => makeItem(t)))]];
    }
    const items = scheduledTasks(state, today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((t) => makeItem(t));
    return groupByDate(items, (item) => item.date).map(([key, list]) => [key, sortItems(list)]);
  }, [state, today, selected]);

  return (
    <div className="pb-safe-fab min-h-dvh">
      <Header
        title="Programado"
        onBack={goBack}
        right={
          (view.year !== now.getFullYear() || view.month !== now.getMonth() || selected) && (
            <button
              type="button"
              onClick={() => {
                setView({ year: now.getFullYear(), month: now.getMonth() });
                setSelected(null);
              }}
              className="min-h-[44px] px-3 text-[16px] font-semibold"
              style={{ color: 'var(--accent)' }}
            >
              Hoy
            </button>
          )
        }
      />
      <div className="space-y-5 px-4 pt-1">
        <MonthCalendar
          year={view.year}
          month={view.month}
          onMonthChange={(year, month) => setView({ year, month })}
          selected={selected}
          onSelect={setSelected}
          today={today}
          dots={dots}
        />

        {groups.some(([, items]) => items.length) ? (
          groups.map(([key, items]) => (
            <section key={key}>
              <h2 className="mb-2 px-1 text-[15px] font-bold text-muted">{groupLabel(key, today)}</h2>
              <div className="space-y-2">
                {items.map((item) => (
                  <TaskCard key={item.key} item={item} />
                ))}
              </div>
            </section>
          ))
        ) : (
          <EmptyState
            icon={CalendarClock}
            title={selected ? 'Nada programado para este día' : 'No hay tareas programadas'}
            subtitle={selected ? 'Tocá + para agendar algo en esta fecha.' : 'Las tareas con fecha de hoy en adelante aparecen acá.'}
          />
        )}
      </div>
      <Fab onClick={() => openTask({ defaults: { date: selected ?? addDays(today, 1) } })} />
    </div>
  );
}
