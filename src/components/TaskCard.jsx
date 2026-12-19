import { memo, useRef, useState } from 'react';
import { Bell, CalendarDays, Check, Copy, Flag, Flame, ListChecks, Redo2, Repeat, Star, Trash2 } from 'lucide-react';
import { routineStreak, subtaskProgress } from '../lib/routineStats';
import { useAppState } from '../lib/store';
import { readableText } from '../lib/colors';
import { recurrenceLabel } from '../lib/recurrence';
import { shortDate, todayKey } from '../lib/dates';
import { useTaskGestures } from '../hooks/useTaskGestures';
import { useDragApi } from './DragContext';
import { useUI } from './ui-context';
import { useTaskActions } from '../hooks/useTaskActions';

export const SWIPE_META = {
  complete: { label: 'Completar', color: '#34C759', icon: Check },
  delete: { label: 'Eliminar', color: '#FF3B30', icon: Trash2 },
  postpone: { label: 'Posponer a mañana', color: '#5856D6', icon: Redo2 },
  star: { label: 'Destacar', color: '#FF9500', icon: Star },
  duplicate: { label: 'Duplicar', color: '#0A84FF', icon: Copy },
};

export const PRIORITY_META = {
  high: { label: 'Alta', color: '#FF3B30' },
  medium: { label: 'Media', color: '#FF9500' },
  low: { label: 'Baja', color: '#0A84FF' },
};

function useCardColors(task, tinted) {
  const { categories } = useAppState();
  const category = task.categoryId ? categories.find((c) => c.id === task.categoryId) : null;
  if (tinted && category) {
    return { background: category.color, color: readableText(category.color), category, neutral: false };
  }
  return { background: 'var(--app-surface)', color: 'var(--app-text)', category, neutral: true };
}

export function Checkbox({ checked, color, fill, checkColor, onToggle, disabled, label }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      data-no-gesture
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
    >
      <span
        className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-[2.5px] transition-colors duration-200 ${checked ? 'anim-pop' : ''}`}
        style={{ borderColor: checked ? fill : `color-mix(in srgb, ${color} 55%, transparent)`, background: checked ? fill : 'transparent' }}
      >
        {checked && <Check size={16} strokeWidth={3.4} color={checkColor} />}
      </span>
    </button>
  );
}

/** Pure presentational card (also used as the drag ghost). */
export function TaskCardBody({ item, tinted = true, showDate = false, checked, onToggle, checkable = true, onPostpone, today = todayKey() }) {
  const { task } = item;
  const colors = useCardColors(task, tinted);
  const isWhite = colors.neutral;
  const done = checked ?? item.done;
  const fill = isWhite ? (colors.category?.color ?? 'var(--accent)') : colors.color;
  const checkColor = isWhite ? (colors.category ? readableText(colors.category.color) : 'var(--accent-contrast)') : colors.background;
  const meta = [];
  if (showDate && !task.recurrence) meta.push({ icon: CalendarDays, text: shortDate(task.date, today) });
  if (task.recurrence) meta.push({ icon: Repeat, text: recurrenceLabel(task.recurrence) });
  if (task.reminder) meta.push({ icon: Bell, text: task.reminder });
  const priority = PRIORITY_META[task.priority];
  if (priority) meta.push({ icon: Flag, text: priority.label, color: isWhite ? priority.color : undefined, key: 'priority' });
  const progress = subtaskProgress(task, item.date);
  if (progress.total) meta.push({ icon: ListChecks, text: `${progress.done}/${progress.total}`, key: 'subtasks' });
  const notePreview = task.notes ? task.notes.split('\n').map((l) => l.trim()).find(Boolean) : '';
  const streak = task.recurrence && item.date === today ? routineStreak(task, today) : 0;
  if (streak > 0) meta.push({ icon: Flame, text: String(streak), color: isWhite ? '#FF9500' : undefined, key: 'streak', label: `Racha de ${streak} ${streak === 1 ? 'día' : 'días'}` });

  return (
    <div
      className={`flex min-h-[60px] items-center gap-3 rounded-2xl px-4 py-3 ${isWhite ? 'shadow-card' : 'shadow-[0_2px_8px_rgba(0,0,0,0.08)]'}`}
      style={{ background: colors.background, color: colors.color }}
    >
      {checkable ? (
        <Checkbox
          checked={done}
          color={colors.color}
          fill={fill}
          checkColor={checkColor}
          onToggle={onToggle ?? (() => {})}
          label={done ? 'Marcar como pendiente' : 'Marcar como completada'}
        />
      ) : (
        <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center opacity-50">
          <Repeat size={18} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={`break-words text-[16px] leading-snug font-semibold transition-opacity duration-200 ${done ? 'line-through opacity-60' : ''}`}>{task.title}</p>
        {notePreview && (
          <p className="mt-0.5 truncate text-[13.5px] leading-snug opacity-65" title={notePreview}>
            {notePreview}
          </p>
        )}
        {meta.length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-medium opacity-80">
            {meta.map(({ icon: Icon, text, color, key, label }) => (
              <span key={key ?? text} className="inline-flex items-center gap-1" style={color ? { color } : undefined} aria-label={label}>
                {Icon && <Icon size={13} strokeWidth={2.4} />}
                {text}
              </span>
            ))}
          </div>
        )}
      </div>
      {task.starred && (
        <div className="flex shrink-0 items-center gap-2 opacity-90">
          <Star size={17} fill="currentColor" strokeWidth={0} aria-label="Destacada" />
        </div>
      )}
      {onPostpone && (
        <button
          type="button"
          data-no-gesture
          aria-label="Posponer a mañana"
          title="Posponer a mañana"
          onClick={(e) => {
            e.stopPropagation();
            onPostpone();
          }}
          className="-my-2 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full opacity-70 transition active:scale-90 active:opacity-100"
        >
          <Redo2 size={19} strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
}

function SwipeBackground({ side, action, done }) {
  if (!side) return null;
  const meta = SWIPE_META[action];
  const Icon = meta.icon;
  const label = action === 'complete' && done ? 'Desmarcar' : action === 'star' ? 'Destacar' : meta.label;
  return (
    <div
      className={`absolute inset-0 flex items-center rounded-2xl px-6 text-white ${side > 0 ? 'justify-start' : 'justify-end'}`}
      style={{ background: meta.color }}
      aria-hidden
    >
      <span className="flex items-center gap-2 text-[15px] font-semibold">
        <Icon size={22} strokeWidth={2.6} />
        {label}
      </span>
    </div>
  );
}

/**
 * Interactive task card: tap opens the editor, checkbox completes, horizontal swipe runs the
 * actions configured in Opciones, long press drags (only inside a DragProvider, one-off tasks).
 */
function TaskCard({ item, tinted = true, showDate = false, draggable = false, dimmed = false, checkable = true, postponable = false }) {
  const { settings } = useAppState();
  const { openTask } = useUI();
  const actions = useTaskActions();
  const dragApi = useDragApi();
  const cardRef = useRef(null);
  const [optimistic, setOptimistic] = useState(null);

  const toggle = () => {
    if (!item.done) {
      // Show the check first, then commit (the card may disappear when completed tasks are hidden).
      setOptimistic(true);
      setTimeout(() => {
        actions.toggle(item);
        setOptimistic(null);
      }, 260);
    } else {
      actions.toggle(item);
    }
  };

  const actionFor = (dir) => (dir === 'right' ? settings.swipeRight : settings.swipeLeft);
  const { side, suppressClick } = useTaskGestures(cardRef, {
    canDrag: draggable && Boolean(dragApi) && !item.task.recurrence,
    removesOnSwipe: (dir) =>
      actionFor(dir) === 'delete' ||
      (actionFor(dir) === 'postpone' && !item.task.recurrence) ||
      (actionFor(dir) === 'complete' && !item.done && !settings.showCompleted),
    onSwipe: (dir) => {
      const action = actionFor(dir);
      if (action === 'complete') actions.toggle(item);
      else actions.run(action, item);
    },
    onDragStart: (point, rect) => dragApi?.start(item, point, rect),
    onDragMove: (point) => dragApi?.move(point),
    onDragEnd: (point) => dragApi?.end(point),
    onDragCancel: () => dragApi?.cancel(),
  });

  return (
    <div className={`relative transition-opacity duration-150 ${dimmed ? 'opacity-30' : ''}`} data-task-card>
      <SwipeBackground side={side} action={side > 0 ? settings.swipeRight : settings.swipeLeft} done={item.done} />
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        className="no-callout relative touch-pan-y"
        onClick={() => {
          if (suppressClick.current) return;
          openTask({ task: item.task });
        }}
        onKeyDown={(e) => e.key === 'Enter' && openTask({ task: item.task })}
      >
        <TaskCardBody item={item} tinted={tinted} showDate={showDate} checked={optimistic ?? item.done}
          onToggle={toggle}
          checkable={checkable}
          onPostpone={postponable && !item.task.recurrence && !item.done ? () => actions.postpone(item) : undefined}
        />
      </div>
    </div>
  );
}

export default memo(TaskCard);
