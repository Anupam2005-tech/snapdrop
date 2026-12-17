'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { gsap } from 'gsap';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import DotMatrix from './dot-matrix';
import type { DotScene } from './dot-matrix-scenes';
import './accordion-gallery.css';

export interface AccordionGalleryItem {
  id?: string;
  label: string;
  description?: string;
  link?: string;
  scene: DotScene;
  reducedMotionTime?: number;
}

export interface AccordionGalleryProps {
  items: AccordionGalleryItem[];
  defaultIndex?: number;
  height?: number;
  gap?: number;
  radius?: number;
  expandRatio?: number;
  duration?: number;
  ease?: string;
  tilt?: number;
  trigger?: 'hover' | 'click';
  ctaHref?: string;
  ctaLabel?: string;
  className?: string;
}

export default function AccordionGallery({
  items,
  defaultIndex = 0,
  height = 420,
  gap = 10,
  radius = 14,
  expandRatio = 0.68,
  duration = 0.6,
  ease = 'power3.out',
  tilt = 5,
  trigger = 'click',
  ctaHref = '/features',
  ctaLabel = 'Explore features',
  className = '',
}: AccordionGalleryProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);
  const textRefs = useRef<(HTMLElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const firstRunRef = useRef(true);

  const count = items.length;
  const [active, setActive] = useState(Math.min(Math.max(defaultIndex, 0), count - 1));
  const [hovered, setHovered] = useState<number | null>(null);

  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const selectIndex = useCallback(
    (next: number | ((current: number) => number)) => {
      setActive((current) => {
        const resolved = typeof next === 'function' ? next(current) : next;
        return ((resolved % count) + count) % count;
      });
    },
    [count],
  );

  const applyLayout = useCallback(
    (animate: boolean) => {
      const panels = panelRefs.current;
      if (!panels.length) return;

      const r = Math.min(Math.max(expandRatio, 0.2), 0.9);
      const weights = panels.map((_, i) =>
        i === active ? 0 : Math.max(0.28, 1.0 - (Math.abs(i - active) - 1) * 0.16),
      );
      const sumCollapsed = weights.reduce((sum, w) => sum + w, 0);
      const grow = count > 1 ? (r * sumCollapsed) / (1 - r) : 1;

      tlRef.current?.kill();
      const dur = animate && !prefersReduced ? duration : 0;
      const tl = gsap.timeline();

      panels.forEach((panel, i) => {
        if (!panel) return;
        const isActive = i === active;
        const text = textRefs.current[i];

        const rot = isActive ? 0 : i < active ? tilt : -tilt;
        tl.to(panel, { flexGrow: isActive ? grow : weights[i], rotateY: rot, duration: dur, ease }, 0);

        if (text) {
          if (isActive) {
            tl.to(text, { opacity: 1, x: 0, duration: dur, ease }, 0);
          } else {
            tl.to(text, { opacity: 0, x: -10, duration: dur * 0.45, ease }, 0);
          }
        }
      });

      tlRef.current = tl;
    },
    [active, count, expandRatio, duration, ease, tilt, prefersReduced],
  );

  useEffect(() => {
    applyLayout(!firstRunRef.current);
    firstRunRef.current = false;
  }, [applyLayout]);

  useEffect(
    () => () => {
      tlRef.current?.kill();
    },
    [],
  );

  const handleEnter = (i: number) => {
    setHovered(i);
    if (trigger === 'hover') selectIndex(i);
  };

  const handleClick = (i: number, e: MouseEvent) => {
    if (i !== active) {
      e.preventDefault();
      selectIndex(i);
    }
  };

  const handleKeyDown = (i: number, e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      selectIndex(i + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      selectIndex(i - 1);
    }
  };

  const activeItem = items[active];

  return (
    <div className={`ag-wrap ${className}`.trim()}>
      <div className="ag-top-controls">
        <button
          type="button"
          className="ag-nav-btn"
          aria-label="Previous capability"
          onClick={() => selectIndex((current) => current - 1)}
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="ag-nav-btn"
          aria-label="Next capability"
          onClick={() => selectIndex((current) => current + 1)}
        >
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>

      <div
        ref={trackRef}
        className="ag-track"
        style={{ gap: `${gap}px`, height: `${height}px` }}
        role="list"
        aria-label="SnapDrop capabilities gallery"
      >
        {items.map((item, i) => {
          const isActive = i === active;
          const Tag = (item.link ? 'a' : 'div') as 'a';
          return (
            <Tag
              key={item.id ?? i}
              ref={(el: HTMLElement | null) => {
                panelRefs.current[i] = el;
              }}
              className="ag-panel"
              style={{ borderRadius: `${radius}px` } as CSSProperties}
              href={item.link || undefined}
              onClick={(e) => handleClick(i, e)}
              onMouseEnter={() => handleEnter(i)}
              onMouseLeave={() => setHovered((cur) => (cur === i ? null : cur))}
              onFocus={() => selectIndex(i)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              role="listitem"
              tabIndex={0}
              aria-current={isActive ? 'true' : undefined}
              aria-label={item.label}
            >
              <span className="ag-matrix-slot">
                <DotMatrix
                  scene={item.scene}
                  active={isActive}
                  hovered={hovered === i}
                  reducedMotionTime={item.reducedMotionTime}
                />
              </span>

              <span className="ag-collapsed-title" aria-hidden={isActive}>
                {item.label}
              </span>

              <span className="ag-caption" aria-hidden={!isActive}>
                <strong
                  ref={(el: HTMLElement | null) => {
                    textRefs.current[i] = el;
                  }}
                  className="ag-title"
                >
                  {item.label}
                </strong>
              </span>
            </Tag>
          );
        })}
      </div>

      {activeItem && (
        <div className="ag-bottom-bar" aria-live="polite">
          <p className="ag-bottom-copy">
            <strong>{activeItem.label}.</strong>{' '}
            {activeItem.description}
          </p>
          <Link href={ctaHref} className="ag-bottom-action">
            {ctaLabel} <span aria-hidden="true">›</span>
          </Link>
        </div>
      )}
    </div>
  );
}
