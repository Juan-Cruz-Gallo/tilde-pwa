import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TaskCardBody } from './TaskCard';

const DragApiContext = createContext(null);
const DragStateContext = createContext(null);

export const useDragApi = () => useContext(DragApiContext);
export const useDragState = () => useContext(DragStateContext);

const findDropTarget = (x, y) => document.elementFromPoint(x, y)?.closest('[data-drop]')?.getAttribute('data-drop') ?? null;

/**
 * Long-press drag & drop between agenda sections. Sections mark themselves with
 * `data-drop="<YYYY-MM-DD | anytime>"`; the dragged card follows the finger as a ghost
 * and the page auto-scrolls near the top/bottom edges.
 */
export function DragProvider({ children, onDrop }) {
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const pointRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;

  const update = useCallback((patch) => {
    dragRef.current = dragRef.current && { ...dragRef.current, ...patch };
    setDrag(dragRef.current);
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    document.body.classList.remove('is-dragging');
    dragRef.current = null;
    setDrag(null);
  }, []);

  useEffect(() => stop, [stop]);

  const api = useMemo(() => {
    const autoScroll = () => {
      if (!dragRef.current) return;
      const { x, y } = pointRef.current;
      const edge = 96;
      let speed = 0;
      if (y < edge) speed = -Math.ceil((edge - y) / 5);
      else if (y > window.innerHeight - edge) speed = Math.ceil((y - (window.innerHeight - edge)) / 5);
      if (speed) {
        window.scrollBy(0, speed);
        const over = findDropTarget(x, y);
        if (over !== dragRef.current.over) update({ over });
      }
      rafRef.current = requestAnimationFrame(autoScroll);
    };

    return {
      start(item, point, rect) {
        pointRef.current = point;
        dragRef.current = {
          item,
          width: rect.width,
          offsetX: point.x - rect.left,
          offsetY: point.y - rect.top,
          x: point.x,
          y: point.y,
          over: findDropTarget(point.x, point.y),
        };
        setDrag(dragRef.current);
        document.body.classList.add('is-dragging');
        rafRef.current = requestAnimationFrame(autoScroll);
      },
      move(point) {
        pointRef.current = point;
        update({ x: point.x, y: point.y, over: findDropTarget(point.x, point.y) });
      },
      end(point) {
        const current = dragRef.current;
        const over = findDropTarget(point.x, point.y);
        stop();
        if (!current || !over) return;
        const date = over === 'anytime' ? null : over;
        if (date !== current.item.task.date) onDropRef.current(current.item, date);
      },
      cancel: stop,
    };
  }, [stop, update]);

  return (
    <DragApiContext.Provider value={api}>
      <DragStateContext.Provider value={drag}>
        {children}
        {drag &&
          createPortal(
            <div
              className="pointer-events-none fixed z-[90]"
              style={{
                width: drag.width,
                left: drag.x - drag.offsetX,
                top: drag.y - drag.offsetY,
                transform: 'scale(1.04) rotate(-1.2deg)',
                filter: 'drop-shadow(0 14px 26px rgba(0,0,0,0.25))',
              }}
            >
              <TaskCardBody item={drag.item} tinted />
            </div>,
            document.body,
          )}
      </DragStateContext.Provider>
    </DragApiContext.Provider>
  );
}
