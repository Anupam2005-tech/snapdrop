'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ProductIcon } from './ProductIcon';

const steps = [
  { label: 'Capture', icon: 'capture', image: 'capture', alt: 'SnapDrop popup with Capture and Record screen buttons' },
  { label: 'Annotate', icon: 'annotate', image: 'annotate', alt: 'SnapDrop screenshot editor with an arrow pointing at an issue' },
  { label: 'Drive', icon: 'drive', image: 'drive', alt: 'SnapDrop Save to Drive dialog with link sharing unchecked' },
] as const;

export function HomeWorkflow() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState(false);

  useEffect(() => {
    if (selected || !root.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers: number[] = [];
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        timers.splice(0).forEach(clearTimeout);
        return;
      }
      timers.push(window.setTimeout(() => setActive(1), 1800));
      timers.push(window.setTimeout(() => { setActive(2); observer.disconnect(); }, 3600));
    }, { threshold: .35 });
    observer.observe(root.current);
    return () => { observer.disconnect(); timers.forEach(clearTimeout); };
  }, [selected]);

  return (
    <div ref={root} className="home-workflow" onFocus={() => setSelected(true)}>
      <div className="home-workflow-preview" id="home-workflow-preview" data-step={steps[active].image}>
        {steps.map((step, index) => <Image key={step.image} src={`/previews/${step.image}.webp`}
          alt={step.alt} fill sizes="(max-width: 767px) 80vw, 480px" hidden={active !== index} />)}
      </div>
      <ol className="home-workflow-steps" aria-label="SnapDrop workflow">
        {steps.map((step, index) => <li key={step.label}>
          <button type="button" aria-pressed={active === index} aria-controls="home-workflow-preview"
            onClick={() => { setSelected(true); setActive(index); }}>
            <ProductIcon name={step.icon} />{step.label}
          </button>
        </li>)}
      </ol>
    </div>
  );
}
