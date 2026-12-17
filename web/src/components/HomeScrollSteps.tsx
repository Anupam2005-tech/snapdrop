'use client';

import { Mic } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Files } from '@/components/ui/isometric/files';
import { Laptop } from '@/components/ui/isometric/laptop';
import { Parcel } from '@/components/ui/isometric/parcel';
import { Stack } from '@/components/ui/isometric/stack';

export function HomeScrollSteps() {
  const listRef = useRef<HTMLOListElement>(null);
  const [drawn, setDrawn] = useState<[boolean, boolean, boolean, boolean]>([false, false, false, false]);
  const [autoPeek, setAutoPeek] = useState(false);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const rows = Array.from(list.querySelectorAll<HTMLLIElement>('[data-how-row]'));
    if (!rows.length) return;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDrawn([true, true, true, true]);
      return;
    }

    let peekTimer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number((entry.target as HTMLElement).dataset.howRow);
          if (Number.isNaN(idx)) return;
          setDrawn((prev) => {
            if (prev[idx]) return prev;
            const next = [...prev] as [boolean, boolean, boolean, boolean];
            next[idx] = true;
            return next;
          });
          if (idx === 3) {
            setAutoPeek(true);
            window.clearTimeout(peekTimer);
            peekTimer = window.setTimeout(() => setAutoPeek(false), 1400);
          }
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.25 },
    );

    rows.forEach((row) => observer.observe(row));
    return () => {
      observer.disconnect();
      window.clearTimeout(peekTimer);
    };
  }, []);

  return (
    <ol ref={listRef} className="how-list">
      <li className="how-row" data-how-row="0" data-drawn={drawn[0]}>
        <div className="how-row-copy">
          <h3>
            Capture{' '}
            <span className="how-mark-selection">
              your screen
              <span className="how-size-badge" aria-hidden="true">1280 × 720</span>
            </span>
          </h3>
          <p>Capture your active tab, or record a tab, window or screen.</p>
        </div>
        <div className="how-row-iso artwork-figure" aria-hidden="true">
          <Laptop />
        </div>
      </li>

      <li className="how-row" data-how-row="1" data-drawn={drawn[1]}>
        <div className="how-row-copy">
          <h3>
            Point at{' '}
            <span className="how-mark-broke">
            what broke
            <svg
              className="how-red-underline"
              viewBox="0 0 180 18"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              <path
                pathLength={1}
                d="M3 12C48 6 112 5 176 10"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
            <svg
              className="how-red-arrow"
              viewBox="0 0 44 28"
              fill="none"
              aria-hidden="true"
            >
              <path
                pathLength={1}
                d="M4 23C15 19 26 12 37 5M27 4l11 1-4 10"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>{' '}
          and say{' '}
          <span className="how-mark-why">
            why
            <span className="how-mic-badge" aria-hidden="true">
              <Mic size={16} strokeWidth={2.2} />
            </span>
          </span>
        </h3>
        <p>Crop, draw arrows, add text, redact details and record a voice note.</p>
        </div>
        <div className="how-row-iso artwork-figure" aria-hidden="true">
          <Stack />
        </div>
      </li>

      <li className="how-row" data-how-row="2" data-drawn={drawn[2]}>
        <div className="how-row-copy">
          <h3>
            Bundle it all into{' '}
            <span className="how-mark-bundle">
              one file
              <span className="how-file-tag" aria-hidden="true">bug-report</span>
            </span>
          </h3>
          <p>Capture, notes and voice are combined in your browser.</p>
        </div>
        <div className="how-row-iso artwork-figure" aria-hidden="true">
          <Parcel />
        </div>
      </li>

      <li className="how-row" data-how-row="3" data-drawn={drawn[3]}>
        <div className="how-row-copy">
          <h3>
            Download it or share a{' '}
            <span
              className="how-mark-redact"
              tabIndex={0}
              data-peek={autoPeek || undefined}
            >
              <span className="how-redact-word">private</span>
              <span className="how-redact-bar" aria-hidden="true" />
            </span>{' '}
            link
          </h3>
          <p>Save to your computer, or upload to Google Drive and copy the link.</p>
        </div>
        <div className="how-row-iso artwork-figure" aria-hidden="true">
          <Files />
        </div>
      </li>
    </ol>
  );
}
