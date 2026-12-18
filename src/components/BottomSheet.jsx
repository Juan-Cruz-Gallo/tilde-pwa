import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Mobile bottom sheet with backdrop, enter/exit animations, Escape to close and
 * drag-down-to-dismiss on the grab handle. `children` may be a render function
 * receiving `close` so content can animate the sheet out before unmounting.
 */
export default function BottomSheet({ onClose, children, label, z = 50 }) {
  const [closing, setClosing] = useState(false);
  const sheetRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const drag = useRef(null);

  const close = useCallback(() => {
    setClosing((already) => {
      if (!already) setTimeout(() => onCloseRef.current(), 210);
      return true;
    });
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [close]);

  const onTouchStart = (e) => {
    drag.current = { y: e.touches[0].clientY, dy: 0 };
  };
  const onTouchMove = (e) => {
    if (!drag.current) return;
    const dy = Math.max(0, e.touches[0].clientY - drag.current.y);
    drag.current.dy = dy;
    sheetRef.current.style.transition = 'none';
    sheetRef.current.style.transform = `translate3d(0, ${dy}px, 0)`;
  };
  const onTouchEnd = () => {
    const dy = drag.current?.dy ?? 0;
    drag.current = null;
    const sheet = sheetRef.current;
    if (dy > 110) {
      sheet.style.setProperty('--sheet-drag', `${dy}px`);
      sheet.style.transform = '';
      close();
    } else {
      sheet.style.transition = 'transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)';
      sheet.style.transform = '';
    }
  };

  return createPortal(
    <div className="fixed inset-0" style={{ zIndex: z }} role="dialog" aria-modal="true" aria-label={label}>
      <div className={`absolute inset-0 bg-black/40 ${closing ? 'anim-fade-out' : 'anim-fade-in'}`} onClick={close} />
      <div className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ bottom: 'var(--kb)' }}>
        <div
          ref={sheetRef}
          className={`pointer-events-auto flex w-full max-w-xl flex-col rounded-t-[24px] bg-surface shadow-[0_-8px_40px_rgba(0,0,0,0.18)] ${
            closing ? 'anim-sheet-down' : 'anim-sheet-up'
          }`}
          style={{ maxHeight: 'calc(var(--vvh) - 24px)' }}
        >
          <div
            className="flex h-6 shrink-0 touch-none items-center justify-center"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            <span className="h-[5px] w-10 rounded-full bg-ink/20" />
          </div>
          {typeof children === 'function' ? children(close) : children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
