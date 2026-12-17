'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

const DotGrid = dynamic(() => import('@/components/ui/dot-grid'), {
  loading: () => <div className="landing-dot-grid" aria-hidden="true" />,
});

export function HeroDots() {
  const placeholder = useRef<HTMLDivElement>(null);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches) return;
    const hero = placeholder.current?.closest('.hero-dot-zone');
    if (!hero) return;
    const activate = () => setInteractive(true);
    hero.addEventListener('pointermove', activate, { once: true, passive: true });
    return () => hero.removeEventListener('pointermove', activate);
  }, []);

  return interactive ? (
    <DotGrid className="landing-dot-grid" baseColor="#a9a5c3" activeColor="#8066db"
      dotSize={1.2} gap={24} proximity={132} strength={0.32} bounce={0.28}
      tension={0.35} shockRadius={190} shockStrength={2.6} returnDuration={1.05}
      opacity={0.18} swell={0.4} stretch={0.16} glow={0.13} dpr={1.5} intro={false} />
  ) : <div ref={placeholder} className="landing-dot-grid" aria-hidden="true" />;
}
