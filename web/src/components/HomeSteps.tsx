'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import { HOW_IT_WORKS_STEPS } from '@/config/site';

export function HomeSteps() {
  const track = useRef<HTMLOListElement>(null);
  const [line, setLine] = useState({ d: '', viewBox: '0 0 1 1' });
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ['start end', 'end center'] });

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    const draw = () => {
      const bounds = list.getBoundingClientRect();
      const pins = Array.from(list.querySelectorAll('.home-step-pin')).map(pin => {
        const box = pin.getBoundingClientRect();
        return [box.left + box.width / 2 - bounds.left, box.top + box.height / 2 - bounds.top];
      });
      if (pins.length !== 4) return;
      const d = pins.reduce((path, [x, y], index) => {
        if (!index) return `M ${x} ${y}`;
        const [previousX, previousY] = pins[index - 1];
        const mid = (previousX + x) / 2;
        return path + ` C ${mid} ${previousY}, ${mid} ${y}, ${x} ${y}`;
      }, '');
      setLine({ d, viewBox: `0 0 ${bounds.width} ${bounds.height}` });
    };
    const observer = new ResizeObserver(draw);
    observer.observe(list);
    list.querySelectorAll('li').forEach(item => observer.observe(item));
    draw();
    return () => observer.disconnect();
  }, []);

  return <div className="home-step-board">
    <ol className="home-step-track" ref={track}>
      {HOW_IT_WORKS_STEPS.map(({ step, title, detail }) => <li key={step}>
        <span className="home-step-pin" aria-hidden="true">{step}</span>
        <div className="home-step-card">
          <h3>{title}</h3><p>{detail}</p>
        </div>
      </li>)}
    </ol>
    <svg className="home-step-path" viewBox={line.viewBox} aria-hidden="true">
      <path d={line.d || undefined} stroke="#dfd2f4" />
      <motion.path d={line.d || undefined} stroke="#7f55cc" style={{ pathLength: reduceMotion ? 1 : scrollYProgress }} />
    </svg>
  </div>;
}
