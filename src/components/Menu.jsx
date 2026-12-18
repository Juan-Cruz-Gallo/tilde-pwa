import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ellipsis } from 'lucide-react';
import { IconButton } from './primitives';

const PANEL_WIDTH = 240;
const GAP = 6;

/**
 * Overflow "..." menu. Portaled, positioned from the trigger's rect, and it grows out of
 * (and shrinks back into) the trigger itself. Opens upward when there is no room below.
 */
export default function Menu({ items, buttonClassName = '', label = 'Más opciones' }) {
  const [anchor, setAnchor] = useState(null);
  const [closing, setClosing] = useState(false);
  const [placement, setPlacement] = useState(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);

  const open = () => {
    setClosing(false);
    setPlacement(null);
    setAnchor(buttonRef.current.getBoundingClientRect());
  };

  const close = (after) => {
    setClosing(true);
    setTimeout(() => {
      setAnchor(null);
      setClosing(false);
      after?.();
    }, 130);
  };

  // Measure the panel before paint, then compute position and transform-origin from the trigger.
  useLayoutEffect(() => {
    if (!anchor || !panelRef.current) return;
    const height = panelRef.current.offsetHeight;
    const left = Math.min(Math.max(12, anchor.right - PANEL_WIDTH), window.innerWidth - PANEL_WIDTH - 12);
    const below = anchor.bottom + GAP + height <= window.innerHeight - 12;
    const top = below ? anchor.bottom + GAP : anchor.top - GAP - height;
    const originX = anchor.left + anchor.width / 2 - left;
    const originY = below ? -GAP - anchor.height / 2 : height + GAP + anchor.height / 2;
    setPlacement({ top, left, origin: `${originX}px ${originY}px` });
  }, [anchor]);

  return (
    <>
      <IconButton ref={buttonRef} label={label} onClick={open} className={buttonClassName} aria-haspopup="menu" aria-expanded={Boolean(anchor)}>
        <Ellipsis size={26} strokeWidth={2.4} />
      </IconButton>
      {anchor &&
        createPortal(
          <div className="fixed inset-0 z-[80]" onClick={() => close()}>
            <div
              ref={panelRef}
              role="menu"
              className={`absolute overflow-hidden rounded-2xl bg-white/95 text-ink shadow-[0_12px_40px_rgba(0,0,0,0.2)] backdrop-blur-xl ${
                placement ? (closing ? 'anim-menu-out' : 'anim-menu') : 'invisible'
              }`}
              style={{
                width: PANEL_WIDTH,
                top: placement?.top ?? 0,
                left: placement?.left ?? 0,
                transformOrigin: placement?.origin,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {items.map(({ label: itemLabel, icon: Icon, onSelect, danger }, i) => (
                <button
                  key={itemLabel}
                  type="button"
                  role="menuitem"
                  onClick={() => close(onSelect)}
                  className={`flex min-h-[48px] w-full items-center justify-between px-4 text-left text-[16px] active:bg-black/5 ${
                    i > 0 ? 'border-t border-black/[0.06]' : ''
                  } ${danger ? 'text-[#FF3B30]' : ''}`}
                >
                  {itemLabel}
                  {Icon && <Icon size={20} />}
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
