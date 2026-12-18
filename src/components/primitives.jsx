import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';

export function IconButton({ children, label, className = '', style, onClick, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      style={style}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-90 active:bg-fill ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Floating action button, portaled so screen transitions (transforms) never displace it. */
export function Fab({ onClick, label = 'Nueva tarea', background = 'var(--accent)', color = 'var(--accent-contrast)' }) {
  return createPortal(
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="fab-pos fixed z-40 flex h-[60px] w-[60px] items-center justify-center rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.22)] transition active:scale-90"
      style={{ background, color }}
    >
      <Plus size={30} strokeWidth={2.6} />
    </button>,
    document.body,
  );
}

/** iOS switch with a "squash": the knob stretches while pressed (see .toggle in index.css). */
export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-checked={checked}
      onClick={() => onChange(!checked)}
      className="toggle relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200"
      style={{ background: checked ? 'var(--accent)' : 'var(--app-toggle-off)' }}
    >
      <span className="toggle-knob absolute top-[2px] left-[2px] h-[27px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.2)]" />
    </button>
  );
}

/**
 * iOS-style segmented control with a sliding active pill. `variant="glass"` is used on colored backgrounds.
 */
export function Segmented({ options, value, onChange, variant = 'light', activeColor }) {
  const glass = variant === 'glass';
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className={`relative flex rounded-[12px] p-[3px] ${glass ? 'bg-white/20' : 'bg-fill'}`} role="tablist">
      <span
        aria-hidden
        className={`segmented-pill absolute top-[3px] bottom-[3px] left-[3px] rounded-[9px] ${glass ? 'bg-white' : 'bg-[var(--app-pill)]'} shadow-[0_2px_6px_rgba(0,0,0,0.12)]`}
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`relative min-h-[36px] flex-1 rounded-[9px] px-2 text-[14px] font-semibold transition-colors duration-200 active:scale-[0.96] ${
              active ? (glass ? 'text-[#1C1C1E]' : 'text-ink') : glass ? 'text-white/90' : 'text-ink/60'
            }`}
            style={active && activeColor ? { color: activeColor } : undefined}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, subtitle, color, children }) {
  return (
    <div className="flex flex-col items-center px-8 py-14 text-center" style={color ? { color } : undefined}>
      {Icon && (
        <div className={`mb-4 flex h-16 w-16 items-center justify-center rounded-full ${color ? 'bg-white/20' : 'bg-fill text-muted'}`}>
          <Icon size={30} strokeWidth={1.8} />
        </div>
      )}
      <p className={`text-[17px] font-semibold ${color ? '' : 'text-ink'}`}>{title}</p>
      {subtitle && <p className={`mt-1 text-[14px] leading-snug ${color ? 'opacity-85' : 'text-muted'}`}>{subtitle}</p>}
      {children}
    </div>
  );
}

export function SectionTitle({ children, right, className = '' }) {
  return (
    <div className={`flex items-center justify-between px-1 ${className}`}>
      <h2 className="text-[20px] font-bold tracking-tight">{children}</h2>
      {right}
    </div>
  );
}
