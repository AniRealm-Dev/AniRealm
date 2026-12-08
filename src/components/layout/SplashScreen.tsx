'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

// The reveal stays short and never waits for catalog or authentication requests.
const INTRO_MS = 1780;

/** The root shell owns this once, so App Router navigation does not replay it. */
export function SplashScreen() {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false);
      return;
    }

    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="anirealm-intro pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[#08070d] motion-reduce:hidden"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : 0.28, ease: 'easeOut' } }}
          aria-hidden="true"
        >
          <motion.div
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_48%,rgba(124,82,210,0.2),transparent_52%)]"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: reduceMotion ? 0 : 0.62, ease: 'easeOut' }}
            aria-hidden="true"
          />
          <div className="relative flex flex-col items-center gap-3 px-6 text-center">
            <motion.div
              className="relative"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.78, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.46, ease: [0.2, 0.75, 0.25, 1] }}
            >
              <span className="intro-mark-halo" aria-hidden="true" />
              <span className="intro-mark" aria-hidden="true">AR</span>
              <motion.span
                className="intro-mark-sweep"
                initial={{ x: '-140%', opacity: 0 }}
                animate={{ x: '180%', opacity: [0, 0.8, 0] }}
                transition={{ delay: 0.34, duration: reduceMotion ? 0 : 0.54, ease: 'easeInOut' }}
                aria-hidden="true"
              />
            </motion.div>
            <motion.span
              className="text-sm font-semibold tracking-[0.2em] text-white/90 sm:text-base"
              initial={reduceMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.16, duration: reduceMotion ? 0 : 0.26, ease: 'easeOut' }}
            >
              AniRealm
            </motion.span>
            <motion.span
              className="text-[9px] font-semibold uppercase tracking-[0.32em] text-violet-200/65"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduceMotion ? 0 : 0.3, duration: reduceMotion ? 0 : 0.24 }}
            >
              Discover your next story
            </motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
