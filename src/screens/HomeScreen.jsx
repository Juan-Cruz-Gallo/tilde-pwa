import { useMemo, useRef, useState } from 'react';
import { ArrowDownWideNarrow, CalendarClock, CalendarDays, ChevronRight, CircleCheck, FolderPlus, Plus, Repeat, Search, SearchX, Settings, Target, X } from 'lucide-react';
import { updateSettings, useAppState } from '../lib/store';
import { SEARCH_FILTERS, buildFocus, categoryPendingCount, completedTasks, next7PendingCount, routines, scheduledTasks, searchTasks, tasksLabel } from '../lib/agenda';
import { readableText } from '../lib/colors';
import { occursOn } from '../lib/recurrence';
import { navigate } from '../lib/router';
import { useToday } from '../hooks/useToday';
import { useUI } from '../components/ui-context';
import TaskCard from '../components/TaskCard';
import { EmptyState, SectionTitle } from '../components/primitives';

function QuickCard({ icon: Icon, label, count, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[108px] flex-col justify-between rounded-2xl bg-surface p-4 text-left shadow-card transition active:scale-[0.97]"
    >
      <div className="flex w-full items-start justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-full" style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
          <Icon size={22} strokeWidth={2.3} />
        </span>
        {count !== undefined && <span className="text-[28px] leading-none font-bold">{count}</span>}
      </div>
      <span className="text-[15px] font-semibold text-ink/80">{label}</span>
    </button>
  );
}

const FOCUS_PREVIEW = 5;

function FilterChip({ active, onClick, children, color }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold whitespace-nowrap transition active:scale-95 ${active ? '' : 'bg-fill text-ink/80'}`}
      style={active ? { background: color ?? 'var(--accent)', color: color ? readableText(color) : 'var(--accent-contrast)' } : undefined}
    >
      {color && !active && <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />}
      {children}
    </button>
  );
}

/** "Hoy / Enfoque": pending for today + overdue, sortable by priority. */
function FocusSection({ state, today }) {
  const { openTask } = useUI();
  const [expanded, setExpanded] = useState(false);
  const sort = state.settings.focusSort;
  const items = useMemo(() => buildFocus(state, today, sort), [state, today, sort]);
  const visible = expanded ? items : items.slice(0, FOCUS_PREVIEW);
  const overdue = items.filter((i) => i.overdue).length;

  return (
    <section className="px-4 pt-2" aria-label="Hoy, enfoque">
      <div className="mb-2 flex items-center gap-2 px-1">
        <Target size={20} strokeWidth={2.4} style={{ color: 'var(--accent)' }} />
        <h2 className="text-[20px] font-bold tracking-tight">Hoy</h2>
        <span className="text-[13px] font-medium text-muted">
          {items.length === 0 ? 'Todo listo' : `${items.length} pendiente${items.length === 1 ? '' : 's'}${overdue ? ` · ${overdue} atrasada${overdue === 1 ? '' : 's'}` : ''}`}
        </span>
        <span className="flex-1" />
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => updateSettings({ focusSort: sort === 'priority' ? 'manual' : 'priority' })}
            aria-label={sort === 'priority' ? 'Ordenado por prioridad. Cambiar a orden normal' : 'Orden normal. Ordenar por prioridad'}
            className="-my-2 inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-semibold active:bg-fill"
            style={sort === 'priority' ? { color: 'var(--accent)' } : { color: 'var(--app-muted)' }}
          >
            <ArrowDownWideNarrow size={16} strokeWidth={2.4} />
            Prioridad
          </button>
        )}
      </div>
      {items.length ? (
        <div className="space-y-2">
          {visible.map((item) => (
            <TaskCard key={item.key} item={item} showDate={item.overdue} postponable />
          ))}
          {items.length > FOCUS_PREVIEW && (
            <button type="button" onClick={() => setExpanded(!expanded)} className="h-10 w-full rounded-xl text-[14px] font-semibold text-muted active:bg-fill">
              {expanded ? 'Ver menos' : `Ver ${items.length - FOCUS_PREVIEW} más`}
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => openTask({ defaults: { date: today } })}
          className="flex h-12 w-full items-center justify-center rounded-2xl border-2 border-dashed border-line text-[13.5px] font-medium text-muted"
        >
          Nada pendiente para hoy. Tocá para añadir.
        </button>
      )}
    </section>
  );
}

export default function HomeScreen() {
  const state = useAppState();
  const today = useToday();
  const { openCategory } = useUI();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(null); // null: no chip picked yet ("Todas" shown as active)
  const [categoryFilter, setCategoryFilter] = useState(null);
  const inputRef = useRef(null);

  const counts = useMemo(
    () => ({
      next7: next7PendingCount(state, today),
      completed: completedTasks(state).length,
      scheduled: scheduledTasks(state, today).length,
      // Routines still to do today (same rule as the category cards).
      routines: routines(state).filter((t) => occursOn(t.recurrence, today) && !t.completedDates.includes(today)).length,
    }),
    [state, today],
  );
  const categories = useMemo(() => [...state.categories].sort((a, b) => a.order - b.order), [state.categories]);
  const results = useMemo(
    () => searchTasks(state, query, { status, categoryId: categoryFilter, today }),
    [state, query, status, categoryFilter, today],
  );

  const toggleSearch = () => {
    if (searching) {
      setSearching(false);
      setQuery('');
      setStatus(null);
      setCategoryFilter(null);
      return;
    }
    // The input is always mounted, so focusing inside the tap lets iOS open the keyboard.
    setSearching(true);
    inputRef.current?.focus({ preventScroll: true });
  };

  const filtering = status !== null || categoryFilter !== null;
  const showResults = searching && (query.trim().length > 0 || filtering);

  return (
    <div className="pb-safe-fab min-h-dvh">
      <header className="pt-safe sticky top-0 z-30 bg-[var(--app-header)] backdrop-blur-xl">
        <div className="relative flex h-16 items-center px-5">
          <h1
            className="text-[34px] font-extrabold tracking-tight transition-[opacity,transform] duration-200"
            style={{ color: 'var(--accent)', opacity: searching ? 0 : 1, transform: searching ? 'scale(0.96)' : 'none' }}
            aria-hidden={searching}
          >
            Cykl
          </h1>
          {/* Settings, left of the magnifier; hidden while the search field covers the header. */}
          <button
            type="button"
            aria-label="Opciones"
            title="Opciones"
            tabIndex={searching ? -1 : 0}
            aria-hidden={searching}
            onClick={() => navigate('/opciones')}
            className="absolute top-1/2 right-[52px] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full transition-[opacity,transform] duration-200 active:scale-90 active:bg-fill"
            style={{ opacity: searching ? 0 : 1, pointerEvents: searching ? 'none' : 'auto' }}
          >
            <Settings size={24} strokeWidth={2.2} />
          </button>
          {/* The magnifier is the collapsed search bar: it widens into the field in place. */}
          <div
            className="search-shell absolute top-1/2 right-2 flex h-11 -translate-y-1/2 items-center overflow-hidden rounded-full"
            data-open={searching}
          >
            <button
              type="button"
              aria-label={searching ? 'Buscar' : 'Abrir búsqueda'}
              onClick={searching ? () => inputRef.current?.focus() : toggleSearch}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:scale-90"
            >
              <Search size={searching ? 19 : 25} strokeWidth={2.4} className={`transition-all duration-300 ${searching ? 'text-muted' : ''}`} />
            </button>
            <input
              ref={inputRef}
              type="search"
              value={query}
              tabIndex={searching ? 0 : -1}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por título o notas"
              enterKeyHint="search"
              aria-label="Buscar por título o notas"
              aria-hidden={!searching}
              className="search-input h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
            />
            <button
              type="button"
              aria-label="Cerrar búsqueda"
              tabIndex={searching ? 0 : -1}
              onClick={toggleSearch}
              className="search-input flex h-11 w-11 shrink-0 items-center justify-center text-muted active:scale-90"
            >
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="search-filters" data-open={searching} inert={!searching}>
          <div>
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-1 pb-3" role="group" aria-label="Filtros rápidos">
              {SEARCH_FILTERS.map((f) => (
                <FilterChip key={f.id} active={(status ?? 'all') === f.id} onClick={() => setStatus(f.id)}>
                  {f.label}
                </FilterChip>
              ))}
              {categories.length > 0 && <span className="mx-0.5 w-px shrink-0 self-stretch bg-line" aria-hidden />}
              {categories.map((c) => (
                <FilterChip key={c.id} color={c.color} active={categoryFilter === c.id} onClick={() => setCategoryFilter(categoryFilter === c.id ? null : c.id)}>
                  {c.name}
                </FilterChip>
              ))}
            </div>
          </div>
        </div>
      </header>

      {showResults ? (
        <section className="px-4 pt-2">
          <p className="mb-3 px-1 text-[13px] font-semibold text-muted">
            {results.length === 1 ? '1 resultado' : `${results.length} resultados`}
          </p>
          {results.length ? (
            <div className="space-y-2">
              {results.map((item) => (
                <TaskCard key={item.key} item={item} showDate checkable={!item.task.recurrence || occursOn(item.task.recurrence, today)} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={SearchX}
              title="Sin resultados"
              subtitle={query.trim() ? `No encontramos tareas con "${query.trim()}" con estos filtros.` : 'No hay tareas con estos filtros.'}
            />
          )}
        </section>
      ) : (
        <>
          <FocusSection state={state} today={today} />

          <section className="grid grid-cols-2 gap-3 px-4 pt-6">
            <QuickCard icon={CalendarDays} label="Próximos 7 días" count={counts.next7} onClick={() => navigate('/semana')} />
            <QuickCard icon={CircleCheck} label="Completadas" count={counts.completed} onClick={() => navigate('/completadas')} />
            <QuickCard icon={CalendarClock} label="Programado" count={counts.scheduled} onClick={() => navigate('/programado')} />
            <QuickCard icon={Repeat} label="Rutinas" count={counts.routines} onClick={() => navigate('/rutinas')} />
          </section>

          <section className="px-4 pt-7">
            <SectionTitle
              className="mb-3"
              right={
                <button
                  type="button"
                  aria-label="Nueva categoría"
                  onClick={() => openCategory({})}
                  className="flex h-11 w-11 items-center justify-center rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.15)] transition active:scale-90"
                  style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Plus size={24} strokeWidth={2.8} />
                </button>
              }
            >
              Categorías
            </SectionTitle>

            {categories.length ? (
              <div className="space-y-3">
                {categories.map((category) => {
                  const fg = readableText(category.color);
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => navigate(`/categoria/${category.id}`)}
                      className="flex min-h-[78px] w-full items-center gap-3 rounded-2xl px-5 py-4 text-left shadow-[0_4px_14px_rgba(0,0,0,0.10)] transition active:scale-[0.98]"
                      style={{ background: category.color, color: fg }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[20px] font-bold tracking-tight">{category.name}</p>
                        <p className="text-[14px] font-medium opacity-85">{tasksLabel(categoryPendingCount(state, category.id, today))}</p>
                      </div>
                      <ChevronRight size={24} className="shrink-0 opacity-80" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon={FolderPlus} title="Todavía no tenés categorías" subtitle="Creá una con el botón + para ordenar tus tareas por color." />
            )}
          </section>
        </>
      )}
    </div>
  );
}
