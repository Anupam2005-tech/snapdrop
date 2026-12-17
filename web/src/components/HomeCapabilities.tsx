'use client';

import Image from 'next/image';
import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FEATURES, SUPPORTED_BROWSERS } from '@/config/site';
import { BrowserIcon } from './BrowserIcon';

type FeatureId = (typeof FEATURES)[number]['id'];

function SettingsDemo({ ai = false }: { ai?: boolean }) {
  return <div className="cap-window" aria-hidden="true">
    <Image src="/previews/sample.webp" alt="" fill sizes="(max-width: 767px) 85vw, 700px" />
    {ai ? <div className="cap-suggestion"><strong>AI suggestion</strong><span>Unable to save changes</span></div> : <>
      <svg className="cap-arrow" viewBox="0 0 120 66" fill="none">
        <path pathLength="1" d="M5 6c35 0 66 9 109 53M95 55l19 4-5-19" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="cap-annotation-label">Save fails here</span>
    </>}
  </div>;
}

export function HomeCapabilities() {
  const root = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState<{ id: FeatureId; replay: number } | null>(null);
  const [timer, setTimer] = useState(7);
  const play = (id: FeatureId) => setPlaying(current => ({ id, replay: (current?.replay ?? 0) + 1 }));

  useEffect(() => {
    if (!root.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new Set<string>();
    const observer = new IntersectionObserver(entries => {
      const ready = entries.filter(entry => entry.isIntersecting && !seen.has(entry.target.id)).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      ready.forEach(entry => { seen.add(entry.target.id); observer.unobserve(entry.target); });
      if (ready[0]) play(ready[0].target.id as FeatureId);
    }, { threshold: .45 });
    root.current.querySelectorAll<HTMLElement>('[data-demo-card]').forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (playing?.id !== 'screen-recording' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    const frame = window.setInterval(() => setTimer(Math.min(7, Math.floor((performance.now() - start) / 200))), 100);
    const stop = window.setTimeout(() => { clearInterval(frame); setTimer(7); }, 1450);
    return () => { clearInterval(frame); clearTimeout(stop); };
  }, [playing]);

  return <div className="home-capabilities-grid" ref={root}>
    {FEATURES.map(feature => {
      const active = playing?.id === feature.id;
      return <article className="site-card cap-card" data-demo-card="" id={feature.id} key={feature.id}
        onPointerEnter={event => { if (event.pointerType === 'mouse') play(feature.id); }}>
        <div className="cap-copy"><h3>{feature.title}</h3><p>{feature.description}</p></div>
        <div className="cap-demo" data-playing={active}>
          {feature.id === 'capture' && <SettingsDemo key={active ? playing.replay : 'still'} />}
          {feature.id === 'voiceover' && <div className="cap-voice">
            <button type="button" aria-label="Play voice waveform demo" title="Play voice waveform demo" onClick={() => play(feature.id)}>
              <Play size={17} aria-hidden="true" />
            </button>
            <div className="cap-wave" key={active ? playing.replay : 'still'} aria-hidden="true">{[8,13,22,29,17,11,22,34,23,15,29,19,11,18,8].map((height, i) =>
              <i style={{ height, animationDelay: `${i * 28}ms` }} key={i} />)}</div>
            <span>WebM</span>
          </div>}
          {feature.id === 'screen-recording' && <div className="cap-record" aria-hidden="true" key={active ? playing.replay : 'still'}>
            <span><i /> REC</span><strong>00:0{active ? timer : 7}</strong><div><b /></div>
          </div>}
          {feature.id === 'drive' && <div className="cap-folder" aria-hidden="true" key={active ? playing.replay : 'still'}><span>Work</span><span>QA</span><span>2026</span></div>}
          {feature.id === 'browsers' && <ul className="cap-browsers" aria-label="Supported browsers">{SUPPORTED_BROWSERS.map(({ name }) =>
            <li key={name} title={name}><BrowserIcon name={name} /><span className="sr-only">{name}</span></li>)}</ul>}
          {feature.id === 'ai-annotations' && <SettingsDemo ai key={active ? playing.replay : 'still'} />}
        </div>
      </article>;
    })}
  </div>;
}
