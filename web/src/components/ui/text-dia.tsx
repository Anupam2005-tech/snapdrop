'use client';

import { useEffect, useState, type HTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import './text-dia.css';

export interface DiaTextProps extends HTMLAttributes<HTMLSpanElement> {
  words: readonly string[];
  duration?: number;
}

const wordTransition = {
  y: { type: 'spring', stiffness: 300, damping: 30 },
  opacity: { duration: 0.2 },
  filter: { duration: 0.2 },
} as const;

export function DiaText({ words, duration = 2000, className, ...props }: DiaTextProps) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const count = words.length;
  const first = words[0];

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(preference.matches);
    sync();
    setReady(true);
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (reducedMotion || count < 2 || !Number.isFinite(duration) || duration <= 0) return;
    const timer = setInterval(() => setIndex(current => (current + 1) % count), duration);
    return () => clearInterval(timer);
  }, [count, duration, reducedMotion]);

  if (!first) return null;
  const activeIndex = reducedMotion ? 0 : index % count;
  const word = words[activeIndex] || first;
  const singleReveal = count === 1 && ready && !reducedMotion;

  return (
    <span className={['dia-text', className].filter(Boolean).join(' ')} {...props}>
      {count > 1 && <span className="sr-only">{first}</span>}
      <span className="dia-text-viewport" aria-hidden={count > 1 ? true : undefined}>
        {count > 1 && words.map((item, i) => <span key={i} className="dia-text-measure">{item}</span>)}
        {reducedMotion ? <span className="dia-text-word">{word}</span> : (
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              key={activeIndex}
              className="dia-text-word"
              initial={{ y: '100%', opacity: 0, filter: 'blur(4px)' }}
              animate={singleReveal
                ? { y: ['68%', '0%'], opacity: [0.3, 1], filter: ['blur(4px)', 'blur(0px)'] }
                : { y: '0%', opacity: 1, filter: 'blur(0px)' }}
              exit={{ y: '-100%', opacity: 0, filter: 'blur(4px)' }}
              transition={singleReveal
                ? { duration: 0.48, ease: [0.16, 1, 0.3, 1] }
                : wordTransition}
            >
              <motion.span
                className="dia-text-gradient"
                initial={{ backgroundPosition: '100% 0%' }}
                animate={{ backgroundPosition: ready ? '0% 0%' : '100% 0%' }}
                transition={{ duration: 0.8, ease: 'easeInOut', delay: 0.1 }}
              >{word}</motion.span>
            </motion.span>
          </AnimatePresence>
        )}
      </span>
    </span>
  );
}

export default DiaText;
