import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { UIContext } from './ui-context';
import TaskModal from './TaskModal';
import CategoryModal from './CategoryModal';
import ActionSheet from './ActionSheet';
import { uid } from '../lib/ids';

function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  return createPortal(
    <div
      key={toast.id}
      role="status"
      className="anim-toast fixed left-1/2 z-[95] flex w-[min(92vw,440px)] items-center gap-3 rounded-2xl bg-[var(--app-toast)] px-4 py-3 text-white shadow-[0_10px_30px_rgba(0,0,0,0.3)] backdrop-blur"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 92px)', transform: 'translate3d(-50%,0,0)' }}
    >
      <span className="min-w-0 flex-1 text-[15px] leading-snug">{toast.message}</span>
      {toast.actionLabel && (
        <button
          type="button"
          onClick={() => {
            toast.onAction?.();
            onDismiss();
          }}
          className="-my-2 min-h-[44px] shrink-0 px-2 text-[15px] font-bold"
          style={{ color: 'var(--accent)' }}
        >
          {toast.actionLabel}
        </button>
      )}
    </div>,
    document.body,
  );
}

/**
 * App-wide UI services: task/category editors (bottom sheets), action sheets and toasts.
 * Sheets are opened with flushSync so the title input can take focus inside the tap
 * handler, which is what makes iOS Safari show the keyboard immediately.
 */
export default function UIProvider({ children }) {
  const [taskSheet, setTaskSheet] = useState(null);
  const [categorySheet, setCategorySheet] = useState(null);
  const [actionSheet, setActionSheet] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const dismissToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const showToast = useCallback((message, options = {}) => {
    clearTimeout(toastTimer.current);
    const id = uid();
    setToast({ id, message, ...options });
    if (!options.persistent) {
      toastTimer.current = setTimeout(() => setToast((t) => (t?.id === id ? null : t)), options.duration ?? 4000);
    }
  }, []);

  const openTask = useCallback((options = {}) => {
    flushSync(() => setTaskSheet({ ...options, nonce: uid() }));
  }, []);

  const openCategory = useCallback((options = {}) => {
    flushSync(() => setCategorySheet({ ...options, nonce: uid() }));
  }, []);

  const openActionSheet = useCallback((options) => setActionSheet({ ...options, nonce: uid() }), []);

  useEffect(() => {
    const onUpdate = (event) =>
      showToast('Hay una versión nueva de la app', {
        persistent: true,
        actionLabel: 'Actualizar',
        onAction: () => event.detail?.postMessage('skip-waiting'),
      });
    window.addEventListener('app-update', onUpdate);
    return () => window.removeEventListener('app-update', onUpdate);
  }, [showToast]);

  const value = useMemo(
    () => ({ openTask, openCategory, openActionSheet, showToast }),
    [openTask, openCategory, openActionSheet, showToast],
  );

  return (
    <UIContext.Provider value={value}>
      {children}
      {taskSheet && <TaskModal key={taskSheet.nonce} task={taskSheet.task} defaults={taskSheet.defaults} onClose={() => setTaskSheet(null)} />}
      {categorySheet && (
        <CategoryModal
          key={categorySheet.nonce}
          category={categorySheet.category}
          onSaved={categorySheet.onSaved}
          onClose={() => setCategorySheet(null)}
        />
      )}
      {actionSheet && <ActionSheet key={actionSheet.nonce} {...actionSheet} onClose={() => setActionSheet(null)} />}
      <Toast toast={toast} onDismiss={dismissToast} />
    </UIContext.Provider>
  );
}
