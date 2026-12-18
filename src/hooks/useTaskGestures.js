import { useEffect, useRef, useState } from 'react';

const LONG_PRESS_MS = 380;
const SLOP = 8; // px of movement before we decide between swipe and scroll

/**
 * Touch + mouse gestures for a task card:
 *  - horizontal swipe reveals an action (translates `cardRef` directly, no re-render per frame)
 *  - long press starts a drag (for rescheduling between day sections)
 *  - vertical movement is left to the browser so the list scrolls normally
 * Native listeners are used because React's touchmove is passive and cannot preventDefault.
 */
export function useTaskGestures(cardRef, options) {
  const opts = useRef(options);
  opts.current = options;
  const [side, setSide] = useState(0); // -1 swiping left, 1 swiping right, 0 idle
  const suppressClick = useRef(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;

    let mode = 'idle'; // idle | pending | swipe | scroll | drag
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let width = 0;
    let timer = null;
    let lastSide = 0;
    let usingTouch = false;

    const setOffset = (x, animate = false) => {
      el.style.transition = animate ? 'transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none';
      el.style.transform = x ? `translate3d(${x}px, 0, 0)` : '';
      const s = Math.sign(x);
      if (s !== lastSide) {
        lastSide = s;
        setSide(s);
      }
    };

    const blockClickBriefly = () => {
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      }, 350);
    };

    function start(x, y) {
      mode = 'pending';
      startX = x;
      startY = y;
      dx = 0;
      width = el.offsetWidth;
      clearTimeout(timer);
      if (opts.current.canDrag) {
        timer = setTimeout(() => {
          if (mode !== 'pending') return;
          mode = 'drag';
          blockClickBriefly();
          navigator.vibrate?.(12);
          opts.current.onDragStart?.({ x: startX, y: startY }, el.getBoundingClientRect());
        }, LONG_PRESS_MS);
      }
    }

    function move(x, y, event) {
      if (mode === 'idle' || mode === 'scroll') return;
      const mx = x - startX;
      const my = y - startY;
      if (mode === 'pending') {
        if (Math.abs(mx) < SLOP && Math.abs(my) < SLOP) return;
        clearTimeout(timer);
        if (opts.current.canSwipe !== false && Math.abs(mx) > Math.abs(my) * 1.2) {
          mode = 'swipe';
          startX = x; // avoid a jump of SLOP px
        } else {
          mode = 'scroll';
          return;
        }
      }
      if (event.cancelable) event.preventDefault();
      if (mode === 'swipe') {
        dx = x - startX;
        const limit = width * 0.75;
        const eased = Math.abs(dx) > limit ? Math.sign(dx) * (limit + (Math.abs(dx) - limit) * 0.25) : dx;
        setOffset(eased);
      } else if (mode === 'drag') {
        opts.current.onDragMove?.({ x, y });
      }
    }

    function end(x, y) {
      clearTimeout(timer);
      if (mode === 'swipe') {
        blockClickBriefly();
        const passed = Math.abs(dx) > Math.min(width * 0.32, 130);
        if (passed) {
          const dir = dx > 0 ? 'right' : 'left';
          const leaves = opts.current.removesOnSwipe?.(dir);
          if (leaves) {
            setOffset(Math.sign(dx) * (width + 40), true);
            setTimeout(() => opts.current.onSwipe?.(dir), 200);
          } else {
            setOffset(0, true);
            opts.current.onSwipe?.(dir);
          }
        } else {
          setOffset(0, true);
        }
      } else if (mode === 'drag') {
        opts.current.onDragEnd?.({ x, y });
      }
      mode = 'idle';
    }

    function cancel() {
      clearTimeout(timer);
      if (mode === 'swipe') setOffset(0, true);
      if (mode === 'drag') opts.current.onDragCancel?.();
      mode = 'idle';
    }

    // ----- touch -----
    const onTouchStart = (e) => {
      usingTouch = true;
      if (e.touches.length > 1) return cancel();
      start(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchMove = (e) => move(e.touches[0].clientX, e.touches[0].clientY, e);
    const onTouchEnd = (e) => end(e.changedTouches[0].clientX, e.changedTouches[0].clientY);

    // ----- mouse (desktop testing) -----
    const onMouseMove = (e) => move(e.clientX, e.clientY, e);
    const onMouseUp = (e) => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      end(e.clientX, e.clientY);
    };
    const onMouseDown = (e) => {
      if (usingTouch || e.button !== 0) return;
      if (e.target.closest('[data-no-gesture]')) return;
      start(e.clientX, e.clientY);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };
    const onContextMenu = (e) => e.preventDefault();

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', cancel);
    el.addEventListener('mousedown', onMouseDown);
    el.addEventListener('contextmenu', onContextMenu);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', cancel);
      el.removeEventListener('mousedown', onMouseDown);
      el.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [cardRef]);

  return { side, suppressClick };
}
