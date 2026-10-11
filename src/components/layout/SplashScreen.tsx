'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LETTERS = ['A', 'n', 'i', 'R', 'e', 'a', 'l', 'm'];

export function SplashScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    document.body.classList.add('no-scroll');
    const t = setTimeout(() => {
      setVisible(false);
      document.body.classList.remove('no-scroll');
    }, 2800);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black"
          exit={{ opacity: 0, scale: 1.1, transition: { duration: 1, ease: [0.9, 0, 0.1, 1] } }}
          aria-hidden
        >
          <h1 className="flex text-7xl font-extrabold tracking-widest">
            {LETTERS.map((letter, i) => (
              <motion.span
                key={i}
                className={letter === 'R' ? 'text-primary drop-shadow-[0_0_25px_rgba(108,92,231,0.6)]' : 'text-white'}
                initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0)' }}
                transition={{ delay: 0.1 + i * 0.1, duration: 0.6, ease: 'easeOut' }}
              >
                {letter}
              </motion.span>
            ))}
          </h1>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
