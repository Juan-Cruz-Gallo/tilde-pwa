import { useMemo, useState } from 'react';
import { Bell, CalendarDays, Check, Plus, Repeat, StickyNote, Trash2, X } from 'lucide-react';
import BottomSheet from './BottomSheet';
import { IconButton } from './primitives';
import { useUI } from './ui-context';
import { addDays, shortDate } from '../lib/dates';
import { readableText } from '../lib/colors';
import { RECURRENCE_OPTIONS, WEEK_ORDER, isRecurrenceValid, recurrenceLabel } from '../lib/recurrence';
import { addTask, deleteTask, restoreTask, updateTask, useAppState } from '../lib/store';
import { useToday } from '../hooks/useToday';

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
        active ? '' : 'bg-black/[0.05] text-ink'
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
    <div className="rounded-2xl bg-black/[0.035]">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left">
        <Icon size={20} className="shrink-0" style={{ color: 'var(--accent)' }} />
        <span className="flex-1 text-[16px] font-semibold">
          {label}
          {summary && <span className="ml-2 font-normal text-muted">{summary}</span>}
        </span>
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.06] transition-transform duration-200"
          style={{ transform: open ? 'rotate(45deg)' : 'none' }}
        >
          <Plus size={18} strokeWidth={2.6} />
        </span>
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

/** Create / edit task bottom sheet. */
export default function TaskModal({ task, defaults = {}, onClose }) {
  const { categories } = useAppState();
  const today = useToday();
  const { openCategory, showToast } = useUI();
  const editing = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? '');
  const [date, setDate] = useState(task ? task.date : 'date' in defaults ? defaults.date : today);
  const [categoryId, setCategoryId] = useState(task ? task.categoryId : (defaults.categoryId ?? null));
  const [reminder, setReminder] = useState(task?.reminder ?? null);
  const [recurrence, setRecurrence] = useState(task?.recurrence ?? defaults.recurrence ?? null);
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [notesOpen, setNotesOpen] = useState(Boolean(task?.notes));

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
              className="h-14 w-full rounded-2xl bg-black/[0.05] px-4 text-[18px] font-semibold outline-none placeholder:font-normal placeholder:text-muted focus:ring-2 focus:ring-[var(--accent)]"
            />

            {/* Date */}
            <section>
              <p className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">{recurrence ? 'Repetición' : 'Fecha'}</p>
              {recurrence ? (
                <p className="flex items-center gap-2 rounded-2xl bg-black/[0.035] px-4 py-3 text-[15px]">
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
                      customDate ? '' : 'bg-black/[0.05]'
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
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                  <Chip active={date === null} onClick={() => setDate(null)}>
                    Cuando sea
                  </Chip>
                </div>
              )}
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
                        boxShadow: active ? `0 0 0 2.5px #fff, 0 0 0 5px ${category.color}` : 'none',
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
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-black/20 text-muted active:scale-95"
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
                  className="h-12 w-full rounded-xl bg-white px-4 text-[17px] font-semibold outline-none"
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
                          className={`h-10 w-10 rounded-full text-[15px] font-bold transition active:scale-90 ${active ? '' : 'bg-white text-ink'}`}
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
                  className="w-full resize-none rounded-xl bg-white px-4 py-3 text-[16px] leading-snug outline-none placeholder:text-muted"
                />
              </OptionRow>
            </section>
          </div>

          <div className="sheet-pad border-t border-black/[0.05] px-5 pt-3">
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
