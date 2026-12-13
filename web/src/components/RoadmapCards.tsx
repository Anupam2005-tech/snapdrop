import Link from 'next/link';
import { HomeArtwork } from './HomeArtwork';
import { ROADMAP_ITEMS } from '@/config/site';
import { ProductIcon, type ProductIconName } from './ProductIcon';

const icons: Record<string, ProductIconName> = {
  markup: 'annotate',
  record: 'screen-recording',
  write: 'ai-annotations',
  'clip-trim': 'trim',
};

const statusIcons = { shipped: '✓', beta: '●', planned: '○' };

export function RoadmapCards({ detailed = false }: { detailed?: boolean }) {
  return (
    <>
      <div className={`roadmap-grid${detailed ? ' roadmap-grid-detailed' : ''}`}>
        {ROADMAP_ITEMS.map(item => (
          <article key={item.id} id={item.id} className="site-card roadmap-card" data-status={item.status}>
            <div className="roadmap-card-top">
              {detailed && <span className="product-icon"><ProductIcon name={icons[item.id]} /></span>}
              <span className="roadmap-status">
                <span className="roadmap-status-mark" aria-hidden="true">{statusIcons[item.status]}</span>
                {item.badgeLabel}
              </span>
            </div>
            {!detailed && <HomeArtwork icon={icons[item.id]} />}
            <h3>{item.title}</h3>
            <p>{item.summary}</p>
            {detailed && <ul className="card-list">{item.bullets.map(bullet => <li key={bullet}>{bullet}</li>)}</ul>}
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
