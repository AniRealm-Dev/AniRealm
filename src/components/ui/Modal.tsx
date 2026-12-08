'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
  ariaLabel?: string;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ open, onClose, children, maxWidth = 'max-w-3xl', ariaLabel = 'AniRealm dialog' }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const bodyHadNoScroll = document.body.classList.contains('no-scroll');
    document.body.classList.add('no-scroll');
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const firstFocusable = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (firstFocusable ?? dialogRef.current)?.focus();
    return () => {
      if (!bodyHadNoScroll) document.body.classList.remove('no-scroll');
      previouslyFocused?.focus();
    };
  }, [open]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;

    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((element) => element.offsetParent !== null);
    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  const animate = reduceMotion !== true;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={overlayRef}
          onKeyDown={handleKeyDown}
          onClick={(event) => { if (event.target === overlayRef.current) onClose(); }}
          className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-8 backdrop-blur-[2px]"
          initial={animate ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          exit={animate ? { opacity: 0 } : { opacity: 1 }}
          transition={{ duration: animate ? 0.16 : 0 }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            tabIndex={-1}
            className={`relative w-full ${maxWidth} overflow-hidden rounded-3xl border border-white/[0.14] bg-[#17171a]/95 shadow-[0_24px_76px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-xl focus:outline-none`}
            initial={animate ? { scale: 0.985, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            exit={animate ? { scale: 0.985, opacity: 0 } : { scale: 1, opacity: 1 }}
            transition={{ duration: animate ? 0.18 : 0, ease: 'easeOut' }}
          >
            <button
              onClick={onClose}
              aria-label="Close modal"
              type="button"
              className="absolute right-4 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-xl leading-none text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
            >
              &times;
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
