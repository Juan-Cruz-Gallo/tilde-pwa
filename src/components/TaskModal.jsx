import { useMemo, useState } from 'react';
import { Bell, CalendarDays, Check, Copy, Flame, ListChecks, Plus, Redo2, Repeat, StickyNote, Trash2, X } from 'lucide-react';
import BottomSheet from './BottomSheet';
import { IconButton } from './primitives';
import { useUI } from './ui-context';
import { addDays, shortDate, weekdayOf } from '../lib/dates';
import { readableText } from '../lib/colors';
import { RECURRENCE_OPTIONS, WEEK_ORDER, isRecurrenceValid, recurrenceLabel } from '../lib/recurrence';
import { addTask, deleteTask, duplicateTask, moveTask, postponeTask, restoreTask, toggleSubtask, updateTask, useAppState } from '../lib/store';
import { lastSevenDays, routineStreak, subtasksOn } from '../lib/routineStats';
import { uid } from '../lib/ids';
import { PRIORITY_META } from './TaskCard';
import { useToday } from '../hooks/useToday';

/**
 * Desktop browsers only open the calendar when the (invisible) calendar icon is clicked; a click
 * anywhere else on the hidden input just focuses a date segment. With a mouse, open it explicitly.
 * Touch devices are left alone: they already open their native picker on tap.
 */
function openDatePicker(e) {
  if (!window.matchMedia?.('(pointer: fine)').matches) return;
  try {
    e.currentTarget.showPicker?.();
  } catch {
    // Not allowed here (e.g. no user activation): the browser's default behavior still applies.
  }
}

function nextFullHour() {
  const h = (new Date().getHours() + 1) % 24;
  return `${String(h).padStart(2, '0')}:00`;
}

function Chip({ active, onClick, children, style, className = '', ...rest }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition active:scale-95 ${
        active ? '' : 'bg-fill text-ink'
      } ${className}`}
      style={active ? { background: 'var(--accent)', color: 'var(--accent-contrast)', ...style } : style}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Expandable "Recordar +" / "Rutina +" / "Notas +" row. */
function OptionRow({ icon: Icon, label, summary, open, onToggle, children }) {
  return (
    <div className="rounded-2xl bg-fill-2">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left">
        <Icon size={20} className="shrink-0" style={{ color: 'var(--accent)' }} />
        <span className="flex-1 text-[16px] font-semibold">
          {label}
          {summary && <span className="ml-2 font-normal text-muted">{summary}</span>}
        </span>
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full bg-fill transition-transform duration-200"
          style={{ transform: open ? 'rotate(45deg)' : 'none' }}
        >
          <Plus size={18} strokeWidth={2.6} />
        </span>
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

const DOT_LETTERS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

/** Streak + last 7 days for a routine being edited. Dots: filled done, ring missed, faint not due. */
function RoutineStats({ task, today }) {
  const streak = routineStreak(task, today);
  const days = lastSevenDays(task, today);
  return (
    <section className="rounded-2xl bg-fill-2 px-4 py-3" aria-label="Constancia">
      <div className="flex items-center gap-2">
        <Flame size={18} style={{ color: streak ? '#FF9500' : 'var(--app-muted)' }} fill={streak ? '#FF9500' : 'none'} />
        <p className="flex-1 text-[15px] font-semibold">
          {streak ? `Racha de ${streak} ${streak === 1 ? 'día' : 'días'}` : 'Sin racha todavía'}
        </p>
        <span className="text-[12.5px] text-muted">Últimos 7 días</span>
      </div>
      <ol className="mt-3 flex justify-between">
        {days.map(({ day, due, done }) => {
          const weekday = weekdayOf(day);
          const state = done ? 'hecho' : !due ? 'no tocaba' : day === today ? 'pendiente' : 'no cumplido';
          return (
            <li key={day} className="flex w-8 flex-col items-center gap-1" aria-label={`${shortDate(day, today)}: ${state}`}>
              <span
                className="h-3.5 w-3.5 rounded-full"
                style={{
                  background: done ? 'var(--accent)' : 'transparent',
                  boxShadow: done ? 'none' : `inset 0 0 0 2px ${due ? 'var(--app-muted)' : 'var(--app-fill)'}`,
                  opacity: !due && !done ? 0.6 : 1,
                }}
              />
              <span className={`text-[11px] font-semibold ${day === today ? '' : 'text-muted'}`}>{DOT_LETTERS[weekday]}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Checklist editor. Checks on an existing task are saved at once; text edits on "Guardar". */
function SubtaskList({ items, onToggle, onRename, onRemove, onAdd }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    if (!draft.trim()) return;
    onAdd(draft.trim());
    setDraft('');
  };
  return (
    <div className="space-y-1.5">
      {items.map((sub) => (
        <div key={sub.id} className="flex items-center gap-2 rounded-xl bg-elevated pr-1 pl-2">
          <button
            type="button"
            role="checkbox"
            aria-checked={sub.done}
            aria-label={sub.done ? `Desmarcar ${sub.title}` : `Marcar ${sub.title}`}
            onClick={() => onToggle(sub.id)}
            className="flex h-11 w-9 shrink-0 items-center justify-center"
          >
            <span
              className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 transition-colors ${sub.done ? 'anim-pop' : ''}`}
              style={{ borderColor: sub.done ? 'var(--accent)' : 'var(--app-muted)', background: sub.done ? 'var(--accent)' : 'transparent' }}
            >
              {sub.done && <Check size={14} strokeWidth={3.4} color="var(--accent-contrast)" />}
            </span>
          </button>
          <input
            value={sub.title}
            maxLength={200}
            onChange={(e) => onRename(sub.id, e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            aria-label="Subtarea"
            className={`h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none ${sub.done ? 'text-muted line-through' : ''}`}
          />
          <button type="button" aria-label={`Quitar ${sub.title}`} onClick={() => onRemove(sub.id)} className="flex h-11 w-9 shrink-0 items-center justify-center text-muted">
            <X size={18} />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2 rounded-xl bg-elevated pr-1 pl-2">
        <span className="flex h-11 w-9 shrink-0 items-center justify-center text-muted">
          <Plus size={20} />
        </span>
        <input
          value={draft}
          maxLength={200}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          enterKeyHint="enter"
          placeholder="Añadir subtarea"
          aria-label="Añadir subtarea"
          className="h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted"
        />
      </div>
    </div>
  );
}

/** Create / edit task bottom sheet. */
export default function TaskModal({ task, defaults = {}, onClose }) {
  const { categories } = useAppState();
  const today = useToday();
  const { openCategory, openTask, showToast } = useUI();
  const editing = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? '');
  const [date, setDate] = useState(task ? task.date : 'date' in defaults ? defaults.date : today);
  const [categoryId, setCategoryId] = useState(task ? task.categoryId : (defaults.categoryId ?? null));
  const [reminder, setReminder] = useState(task?.reminder ?? null);
  const [recurrence, setRecurrence] = useState(task?.recurrence ?? defaults.recurrence ?? null);
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [notesOpen, setNotesOpen] = useState(Boolean(task?.notes));
  const [priority, setPriority] = useState(task?.priority ?? null);
  // Routine checks are per day: open with today's view (yesterday's checks read as unchecked).
  const [subtasks, setSubtasks] = useState(() => (task ? subtasksOn(task, today) : []));
  const [subtasksOpen, setSubtasksOpen] = useState(subtasks.length > 0);
  const stored = useAppState().tasks.find((t) => t.id === task?.id);
  const doneSubtasks = subtasks.filter((s) => s.done).length;

  const toggleSub = (id) => {
    setSubtasks((list) => list.map((s) => (s.id === id ? { ...s, done: !s.done } : s)));
    if (stored?.subtasks?.some((s) => s.id === id)) toggleSubtask(task.id, id, today); // keep the check even without "Guardar"
  };

  const sortedCategories = useMemo(() => [...categories].sort((a, b) => a.order - b.order), [categories]);
  const tomorrow = addDays(today, 1);
  const customDate = date && date !== today && date !== tomorrow;
  const valid = title.trim().length > 0 && isRecurrenceValid(recurrence);

  const setRecurrenceType = (type) => {
    const days = type === 'weekly' ? [new Date().getDay()] : type === 'custom' ? (recurrence?.days?.length ? recurrence.days : [1, 3, 5]) : [];
    setRecurrence({ type, days });
  };

  const toggleDay = (day) => {
    if (recurrence.type === 'weekly') return setRecurrence({ ...recurrence, days: [day] });
    const days = recurrence.days.includes(day) ? recurrence.days.filter((d) => d !== day) : [...recurrence.days, day];
    setRecurrence({ ...recurrence, days });
  };

  const submit = (close) => (e) => {
    e.preventDefault();
    if (!valid) return;
    const payload = {
      title,
      notes: notes.trim(),
      categoryId,
      date: recurrence ? null : date,
      reminder,
      recurrence,
      priority,
      subtasks: subtasks.filter((s) => s.title.trim()),
      subtasksDay: recurrence ? today : null,
    };
    if (editing) updateTask(task.id, payload);
    else addTask(payload);
    close();
  };

  return (
    <BottomSheet onClose={onClose} label={editing ? 'Editar tarea' : 'Nueva tarea'}>
      {(close) => (
        <form className="flex min-h-0 flex-col" onSubmit={submit(close)}>
          {/* Header */}
          <div className="flex items-center gap-2 px-3 pb-1">
            <IconButton label="Cerrar" onClick={close}>
              <X size={24} />
            </IconButton>
            <h2 className="flex-1 text-[19px] font-bold">{editing ? 'Editar tarea' : 'Nueva tarea'}</h2>
            {editing && !task.recurrence && !task.completed && (
              <IconButton
                label="Posponer a mañana"
                onClick={() => {
                  const previous = postponeTask(task.id, today);
                  showToast('Pospuesta para mañana', { actionLabel: 'Deshacer', onAction: () => moveTask(task.id, previous) });
                  close();
                }}
              >
                <Redo2 size={22} />
              </IconButton>
            )}
            {editing && (
              <IconButton
                label={task.recurrence ? 'Duplicar rutina' : 'Duplicar tarea'}
                onClick={() => {
                  // Exact copy of what is saved (subtasks unchecked), opened right away to adjust it.
                  const copy = duplicateTask(task.id);
                  if (!copy) return;
                  showToast(task.recurrence ? 'Rutina duplicada' : 'Tarea duplicada', {
                    actionLabel: 'Deshacer',
                    onAction: () => deleteTask(copy.id),
                  });
                  openTask({ task: copy });
                }}
              >
                <Copy size={21} />
              </IconButton>
            )}
            {editing && (
              <IconButton
                label="Eliminar tarea"
                className="text-[#FF3B30]"
                onClick={() => {
                  const removed = deleteTask(task.id);
                  showToast(task.recurrence ? 'Rutina eliminada' : 'Tarea eliminada', {
                    actionLabel: 'Deshacer',
                    onAction: () => restoreTask(removed),
                  });
                  close();
                }}
              >
                <Trash2 size={22} />
              </IconButton>
            )}
          </div>

          <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain px-5 pt-1 pb-4">
            {/* Title */}
            <input
              autoFocus={!editing}
              value={title}
              maxLength={300}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="¿Qué tenés que hacer?"
              enterKeyHint="done"
              aria-label="Título de la tarea"
              className="h-14 w-full rounded-2xl bg-fill px-4 text-[18px] font-semibold outline-none placeholder:font-normal placeholder:text-muted focus:ring-2 focus:ring-[var(--accent)]"
            />

            {/* Date */}
            <section>
              <p className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">{recurrence ? 'Repetición' : 'Fecha'}</p>
              {recurrence ? (
                <p className="flex items-center gap-2 rounded-2xl bg-fill-2 px-4 py-3 text-[15px]">
                  <Repeat size={18} style={{ color: 'var(--accent)' }} />
                  Se repite: <strong>{recurrenceLabel(recurrence)}</strong>
                </p>
              ) : (
                <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
                  <Chip active={date === today} onClick={() => setDate(today)}>
                    Hoy
                  </Chip>
                  <Chip active={date === tomorrow} onClick={() => setDate(tomorrow)}>
                    Mañana
                  </Chip>
                  <label
                    className={`relative inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden rounded-full px-4 text-[15px] font-semibold whitespace-nowrap ${
                      customDate ? '' : 'bg-fill'
                    }`}
                    style={customDate ? { background: 'var(--accent)', color: 'var(--accent-contrast)' } : undefined}
                  >
                    <CalendarDays size={17} />
                    {customDate ? shortDate(date, today) : 'Elegir fecha'}
                    <input
                      type="date"
                      aria-label="Elegir fecha"
                      value={date ?? ''}
                      onChange={(e) => e.target.value && setDate(e.target.value)}
                      onClick={openDatePicker}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                  <Chip active={date === null} onClick={() => setDate(null)}>
                    Cuando sea
                  </Chip>
                </div>
              )}
            </section>

            {editing && task.recurrence && stored?.recurrence && <RoutineStats task={stored} today={today} />}

            {/* Priority */}
            <section>
              <p className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">Prioridad</p>
              <div className="flex gap-2">
                <Chip active={priority === null} onClick={() => setPriority(null)}>
                  Ninguna
                </Chip>
                {Object.entries(PRIORITY_META).map(([value, meta]) => (
                  <Chip
                    key={value}
                    active={priority === value}
                    onClick={() => setPriority(value)}
                    style={priority === value ? { background: meta.color, color: '#fff' } : undefined}
                  >
                    {meta.label}
                  </Chip>
                ))}
              </div>
            </section>

            {/* Category */}
            <section>
              <p className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">Categoría</p>
              <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
                <Chip active={categoryId === null} onClick={() => setCategoryId(null)}>
                  Sin categoría
                </Chip>
                {sortedCategories.map((category) => {
                  const active = category.id === categoryId;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategoryId(category.id)}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition active:scale-95"
                      style={{
                        background: category.color,
                        color: readableText(category.color),
                        boxShadow: active ? `0 0 0 2.5px var(--app-surface), 0 0 0 5px ${category.color}` : 'none',
                        opacity: active || categoryId === null ? 1 : 0.55,
                      }}
                    >
                      {active && <Check size={16} strokeWidth={3} />}
                      {category.name}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-label="Nueva categoría"
                  onClick={() => openCategory({ onSaved: (created) => setCategoryId(created.id) })}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-ink/20 text-muted active:scale-95"
                >
                  <Plus size={20} />
                </button>
              </div>
            </section>

            {/* Quick actions */}
            <section className="space-y-2">
              <OptionRow
                icon={Bell}
                label="Recordar"
                summary={reminder}
                open={reminder !== null}
                onToggle={() => setReminder(reminder === null ? nextFullHour() : null)}
              >
                <input
                  type="time"
                  value={reminder ?? ''}
                  onChange={(e) => setReminder(e.target.value || null)}
                  aria-label="Hora del recordatorio"
                  className="h-12 w-full rounded-xl bg-elevated px-4 text-[17px] font-semibold outline-none"
                />
                <p className="mt-2 text-[12.5px] leading-snug text-muted">Te avisamos a esa hora mientras la app esté abierta.</p>
              </OptionRow>

              <OptionRow
                icon={Repeat}
                label="Rutina"
                summary={recurrence ? recurrenceLabel(recurrence) : null}
                open={recurrence !== null}
                onToggle={() => setRecurrence(recurrence === null ? { type: 'daily', days: [] } : null)}
              >
                <div className="flex flex-wrap gap-2">
                  {RECURRENCE_OPTIONS.map((option) => (
                    <Chip key={option.id} active={recurrence?.type === option.id} onClick={() => setRecurrenceType(option.id)} className="h-9 px-3 text-[14px]">
                      {option.label}
                    </Chip>
                  ))}
                </div>
                {(recurrence?.type === 'weekly' || recurrence?.type === 'custom') && (
                  <div className="mt-3 flex justify-between gap-1">
                    {WEEK_ORDER.map(({ day, letter }) => {
                      const active = recurrence.days.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleDay(day)}
                          className={`h-10 w-10 rounded-full text-[15px] font-bold transition active:scale-90 ${active ? '' : 'bg-elevated text-ink'}`}
                          style={active ? { background: 'var(--accent)', color: 'var(--accent-contrast)' } : undefined}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                )}
                {!isRecurrenceValid(recurrence) && <p className="mt-2 text-[13px] text-[#FF3B30]">Elegí al menos un día.</p>}
                <p className="mt-2 text-[12.5px] leading-snug text-muted">Aparece sola en los días que correspondan dentro de Próximos 7 días.</p>
              </OptionRow>

              <OptionRow
                icon={ListChecks}
                label="Subtareas"
                summary={subtasks.length ? `${doneSubtasks}/${subtasks.length}` : null}
                open={subtasksOpen}
                onToggle={() => {
                  if (subtasksOpen) setSubtasks([]);
                  setSubtasksOpen(!subtasksOpen);
                }}
              >
                <SubtaskList
                  items={subtasks}
                  onToggle={toggleSub}
                  onRename={(id, title) => setSubtasks((list) => list.map((s) => (s.id === id ? { ...s, title } : s)))}
                  onRemove={(id) => setSubtasks((list) => list.filter((s) => s.id !== id))}
                  onAdd={(title) => setSubtasks((list) => [...list, { id: uid(), title, done: false }])}
                />
                {recurrence && <p className="mt-2 text-[12.5px] leading-snug text-muted">En una rutina se desmarcan solas cada día nuevo.</p>}
              </OptionRow>

              <OptionRow
                icon={StickyNote}
                label="Notas"
                open={notesOpen}
                onToggle={() => {
                  if (notesOpen) setNotes('');
                  setNotesOpen(!notesOpen);
                }}
              >
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder="Detalles, links, lo que necesites recordar…"
                  aria-label="Notas"
                  className="w-full resize-none rounded-xl bg-elevated px-4 py-3 text-[16px] leading-snug outline-none placeholder:text-muted"
                />
              </OptionRow>
            </section>
          </div>

          <div className="sheet-pad border-t border-line px-5 pt-3">
            <button
              type="submit"
              disabled={!valid}
              className="h-[54px] w-full rounded-2xl text-[17px] font-bold transition active:scale-[0.98] disabled:opacity-40"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              {editing ? 'Guardar cambios' : 'Añadir'}
            </button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
}
