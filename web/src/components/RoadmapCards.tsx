'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ROADMAP_ITEMS } from '@/config/site';
import { ProductIcon, type ProductIconName } from './ProductIcon';

const icons: Record<string, ProductIconName> = {
  markup: 'annotate',
  record: 'screen-recording',
  write: 'ai-annotations',
  'clip-trim': 'trim',
};

const statusIcons = { shipped: '✓', beta: '●', planned: '○' };

function RoadmapPreview({ id }: { id: string }) {
  if (id === 'markup' || id === 'record') return (
    <Image src={id === 'markup' ? '/previews/annotate.webp' : '/previews/record.webp'}
      alt={id === 'markup' ? 'SnapDrop editor with a screenshot annotation' : 'SnapDrop reviewing a screen recording'}
      width={1152} height={720} sizes="(max-width: 767px) 85vw, 540px" />
  );

  if (id === 'write') return <div className="home-roadmap-example" aria-hidden="true">
    <div><strong>Bug report</strong><span>Profile settings</span></div>
    <p>Saving changes returns an error.</p>
    <div className="home-roadmap-example-note"><strong>AI suggestion</strong><span>Unable to save changes</span></div>
  </div>;

  return <div className="home-roadmap-example home-roadmap-trim" aria-hidden="true">
    <div><strong>Trim recording</strong><span>00:04 – 00:12</span></div>
    <div className="home-trim-track">{Array.from({ length: 14 }, (_, index) => <i key={index} />)}<span /></div>
    <div><span>00:00</span><span>00:16</span></div>
  </div>;
}

export function RoadmapCards({ detailed = false }: { detailed?: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0);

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
      <div className="home-roadmap-layout">
        <ul className="home-roadmap-rows" aria-label="Roadmap features">
          {ROADMAP_ITEMS.map((item, index) => (
            <li key={item.id} id={item.id} data-status={item.status} data-active={index === activeIndex}>
              <button type="button" aria-pressed={index === activeIndex} aria-controls="home-roadmap-preview"
                onClick={() => setActiveIndex(index)} onPointerEnter={event => {
                  if (event.pointerType === 'mouse') setActiveIndex(index);
                }}>
                <span className="product-icon"><ProductIcon name={icons[item.id]} /></span>
                <span>{item.title}</span>
                <span className="roadmap-status">
                  <span className="roadmap-status-mark" aria-hidden="true">{statusIcons[item.status]}</span>
                  {item.badgeLabel}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <figure className="home-roadmap-preview" id="home-roadmap-preview">
          <div className="home-roadmap-visual"><RoadmapPreview id={activeItem.id} /></div>
          <figcaption><strong>{activeItem.title}</strong><p>{activeItem.summary}</p></figcaption>
        </figure>
      </div>

      <Link href="/report" className="roadmap-feedback">
        <span>Missing something?</span>
        <strong>Tell us <span aria-hidden="true">→</span></strong>
      </Link>
    </>
  );
}
