'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function HeroMotion({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!hero.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(hero.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="hero-dot-zone" ref={hero} data-hero-running={visible && !paused}>
      <div className="hero-palette" aria-hidden="true">
        <div className="hero-palette-capture" />
        <div className="hero-palette-annotate" />
        <div className="hero-palette-explain" />
      </div>
      <button
        type="button"
        className="hero-motion-toggle"
        onClick={() => setPaused((current) => !current)}
      >
        {paused ? 'Resume hero animation' : 'Pause hero animation'}
      </button>
      {children}
    </div>
  );
}
