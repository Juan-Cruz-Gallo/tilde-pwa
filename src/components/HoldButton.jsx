import { useEffect, useRef, useState } from 'react';

const HOLD_MS = 1000;

/**
 * "Hold to confirm" button: a fill grows while pressed and the action fires only after
 * HOLD_MS without releasing. Works with touch, mouse and keyboard (hold Enter or Space).
 */
export default function HoldButton({ children, onConfirm, danger = true, className = '' }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(null);
  const done = useRef(false);

  const start = () => {
    if (timer.current || done.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      done.current = true;
      navigator.vibrate?.(20);
      onConfirm();
    }, HOLD_MS);
  };

  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = null;
    if (!done.current) setHolding(false);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  const color = danger ? '#FF3B30' : 'var(--accent)';
  return (
    <button
      type="button"
      data-holding={holding}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), start())}
      onKeyUp={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className={`hold-button no-callout relative h-[52px] w-full touch-none overflow-hidden rounded-2xl text-[17px] font-semibold ${className}`}
      style={{ background: danger ? 'rgba(255,59,48,0.1)' : 'rgba(0,0,0,0.05)', color: holding ? '#fff' : color, transition: 'color 300ms' }}
    >
      <span aria-hidden className="hold-fill absolute inset-0" style={{ background: color }} />
      <span className="relative">{children}</span>
    </button>
  );
}
