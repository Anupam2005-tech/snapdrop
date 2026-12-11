import type { ReactNode } from "react";
import { FEATURES } from '@/config/site';
import { Reveal } from './Reveal';

function Miniature({ id }: { id: (typeof FEATURES)[number]['id'] }) {
  const visual: Record<string, ReactNode> = {
    capture: <><span>Screenshot</span>↝ <span>Text overlap</span></>,
    voiceover: <>{Array.from({ length: 6 }, (_, i) => <i key={i} />)}<span>WebM</span></>,
    'screen-recording': <><i /><span>00:07</span><span>▰ ─────</span></>,
    drive: <><span>Work</span>› <span>QA</span>› <span>2026</span></>,
    browsers: <>{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</>,
    'ai-annotations': <><span>✦</span><span>Visible UI issue</span></>,
  };
  return <div className="feature-visual" aria-hidden="true">{visual[id]}</div>;
}

export function FeatureGrid({ limit, bento = false }: { limit?: number; bento?: boolean }) {
  const items = limit ? FEATURES.slice(0, limit) : FEATURES;

  return (
    <div className={bento ? 'cards-3 bento-grid' : 'cards-3'}>
      {items.map((feature, idx) => (
        <Reveal key={feature.id} delayMs={idx * 60}>
          <article id={feature.id} className={`site-card tone-${feature.tone}`} style={{ height: '100%' }}>
            {bento && <Miniature id={feature.id} />}
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
