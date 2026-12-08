'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';

// Auto-remove after 3 seconds (undo toasts last until dismissed)
const AUTO_DISMISS_MS = 3000;
const UNDO_DISMISS_MS = 4000;

function ToastItem({ id, message, kind, onUndo }: {
  id: string; message: string; kind: 'info' | 'success' | 'undo'; onUndo?: () => void;
}) {
  const removeToast = useAppStore((s) => s.removeToast);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const ms = kind === 'undo' ? UNDO_DISMISS_MS : AUTO_DISMISS_MS;
    const t  = setTimeout(() => removeToast(id), ms);
    return () => clearTimeout(t);
  }, [id, kind, removeToast]);

  return (
    <motion.div
      layout={!reduceMotion}
      initial={reduceMotion ? false : { x: '100%', opacity: 0 }}
      animate={{ x: 0,      opacity: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { x: '100%', opacity: 0 }}
      transition={reduceMotion ? { duration: 0.01 } : { type: 'spring', stiffness: 300, damping: 30 }}
      className={`
        flex items-center gap-3 px-5 py-4 rounded-2xl font-semibold text-sm shadow-2xl min-w-[240px]
        ${kind === 'undo'
          ? 'bg-[#1f1f1f] border border-[#333] text-white justify-between'
          : 'bg-primary text-white'}
      `}
    >
      {kind === 'undo' ? (
        <>
          <span>
            <i className="fas fa-trash-alt text-danger mr-2" aria-hidden />
            {message}
          </span>
          <button
            type="button"
            onClick={() => { onUndo?.(); removeToast(id); }}
            className="ml-3 min-h-9 rounded bg-primary px-3 py-1 text-xs font-bold text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            UNDO
          </button>
        </>
      ) : (
        <>
          <i className="fas fa-check-circle" aria-hidden />
          {message}
        </>
      )}
    </motion.div>
  );
}

export function ToastHost() {
  const toasts = useAppStore((s) => s.toasts);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 z-[2000] flex flex-col gap-3 sm:bottom-8 sm:left-auto sm:right-8 sm:w-auto"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <ToastItem key={t.id} {...t} />
        ))}
      </AnimatePresence>
    </div>
  );
}
