'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function HeroMotion({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = hero.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="hero-dot-zone" ref={hero} data-hero-running={visible}>
      <div className="hero-palette" aria-hidden="true" />
      {children}
    </div>
  );
}
