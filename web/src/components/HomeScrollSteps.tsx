'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { HOW_IT_WORKS_STEPS } from '@/config/site';

const previews = [
  { file: 'capture', alt: 'SnapDrop popup with Capture and Record screen buttons' },
  { file: 'annotate', alt: 'SnapDrop screenshot editor with an arrow pointing to an error' },
  { file: 'voice', alt: 'SnapDrop voice note embedded with the screenshot as one WebM' },
  { file: 'drive', alt: 'SnapDrop Google Drive folder and sharing options' },
] as const;

function Preview({ index }: { index: number }) {
  const preview = previews[index];
  return <Image src={`/previews/${preview.file}.webp`} alt={preview.alt} fill
    sizes="(max-width: 767px) 90vw, 680px" loading="lazy" />;
}

export function HomeScrollSteps() {
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const rows = Array.from(list.current?.querySelectorAll('li') ?? []);
    if (!rows.length || !list.current) return;

    let frame = 0;
    let visible = false;
    let previous = -1;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * .36;
      const next = rows.findIndex(row => row.getBoundingClientRect().bottom >= line);
      const index = next === -1 ? rows.length - 1 : next;
      if (index !== previous) {
        previous = index;
        setActive(index);
      }
    };
    const schedule = () => {
      if (visible && !frame) frame = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(list.current);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return <div className="home-scroll-workflow">
    <ol ref={list} className="home-scroll-steps">
      {HOW_IT_WORKS_STEPS.map(({ step, title, detail }, index) => <li key={step} data-step={index} data-active={index === active}>
        <span className="home-step-index" aria-hidden="true">{step}</span>
        <h3>{title}</h3>
        <p>{detail}</p>
        <div className={`home-step-preview home-step-mobile home-preview-${previews[index].file}`}><Preview index={index} /></div>
      </li>)}
    </ol>
    <div className={`home-step-preview home-step-sticky home-preview-${previews[active].file}`}><Preview index={active} /></div>
  </div>;
}
