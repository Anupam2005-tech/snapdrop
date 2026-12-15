'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ROADMAP_ITEMS } from '@/config/site';
import { ProductIcon, type ProductIconName } from './ProductIcon';
import { Stack } from '@/components/ui/isometric/stack';
import { Laptop } from '@/components/ui/isometric/laptop';
import { Nodes } from '@/components/ui/isometric/nodes';
import { Bars } from '@/components/ui/isometric/bars';

const icons: Record<string, ProductIconName> = {
  markup: 'annotate',
  record: 'screen-recording',
  write: 'ai-annotations',
  'clip-trim': 'trim',
};

const statusIcons = { shipped: '✓', beta: '●', planned: '○' };

function IsometricScene({ id }: { id: string }): ReactNode {
  switch (id) {
    case 'markup':
      return <Stack className="artwork-figure roadmap-iso" intensity={0.75} label="Mark it up annotation layers" />;
    case 'record':
      return <Laptop className="artwork-figure roadmap-iso" intensity={0.75} label="Screen recording preview" />;
    case 'write':
      return <Nodes className="artwork-figure roadmap-iso" intensity={0.75} label="Bug report and AI annotation nodes" />;
    case 'clip-trim':
    default:
      return (
        <Bars
          className="artwork-figure roadmap-iso"
          intensity={0.75}
          data={[26, 54, 42, 74, 62, 48, 34, 22]}
          labels={['0:01', '0:02', '0:03', '0:04', '0:05', '0:06', '0:07', '0:08']}
          label="Recording timeline trim bars"
        />
      );
  }
}

export function RoadmapCards({ detailed = false }: { detailed?: boolean }) {
  const [activeIndex, setActiveIndex] = useState(2);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (detailed || hovered) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ROADMAP_ITEMS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [detailed, hovered]);

  if (detailed) {
    return (
      <>
        <div className="roadmap-grid roadmap-grid-detailed">
          {ROADMAP_ITEMS.map((item) => (
            <article key={item.id} id={item.id} className="site-card roadmap-card" data-status={item.status}>
              <div className="roadmap-card-top">
                <span className="product-icon"><ProductIcon name={icons[item.id]} /></span>
                <span className="roadmap-status">
                  <span className="roadmap-status-mark" aria-hidden="true">{statusIcons[item.status]}</span>
                  {item.badgeLabel}
                </span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
              <ul className="card-list">{item.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
            </article>
          ))}
        </div>
        <Link href="/report" className="roadmap-feedback">
          <span>Missing something?</span>
          <strong>Tell us <span aria-hidden="true">→</span></strong>
        </Link>
      </>
    );
  }

  const activeItem = ROADMAP_ITEMS[activeIndex] ?? ROADMAP_ITEMS[0];

  return (
    <>
      <div className="roadmap-showcase">
        <div className="roadmap-stage-col">
          <div className="roadmap-stage" data-status={activeItem.status}>
            <div className="roadmap-stage-bar">
              <span className="roadmap-stage-step">
                0{activeIndex + 1} · {activeItem.title}
              </span>
              <span className="roadmap-status">
                <span className="roadmap-status-mark" aria-hidden="true">{statusIcons[activeItem.status]}</span>
                {activeItem.badgeLabel}
              </span>
            </div>
            <div className="roadmap-stage-viewport">
              {ROADMAP_ITEMS.map((item, idx) => (
                <div
                  key={item.id}
                  className="roadmap-stage-slide"
                  data-active={idx === activeIndex}
                  aria-hidden={idx !== activeIndex}
                >
                  <IsometricScene id={item.id} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="roadmap-rows"
          role="list"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {ROADMAP_ITEMS.map((item, idx) => {
            const isActive = idx === activeIndex;
            const num = `0${idx + 1}`;
            return (
              <div
                key={item.id}
                id={item.id}
                role="listitem"
                className="roadmap-row"
                data-active={isActive}
                data-status={item.status}
              >
                <button
                  type="button"
                  className="roadmap-row-trigger"
                  aria-expanded={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                >
                  <span className="roadmap-row-num" aria-hidden="true">{num}</span>
                  <span className="roadmap-row-title">{item.title}</span>
                  {isActive ? (
                    <span className="roadmap-row-active-tag">
                      <span aria-hidden="true">◀</span> active
                    </span>
                  ) : (
                    <span className="roadmap-status">
                      <span className="roadmap-status-mark" aria-hidden="true">{statusIcons[item.status]}</span>
                      {item.badgeLabel}
                    </span>
                  )}
                </button>
                {isActive && (
                  <div className="roadmap-row-body">
                    <p>{item.summary}</p>
                    <div className="roadmap-row-mobile-stage" data-status={item.status}>
                      <IsometricScene id={item.id} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Link href="/report" className="roadmap-feedback">
        <span>Missing something?</span>
        <strong>Tell us <span aria-hidden="true">→</span></strong>
      </Link>
    </>
  );
}
