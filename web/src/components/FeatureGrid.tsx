import { FEATURES } from '@/lib/site-config';
import { Reveal } from './Reveal';

export function FeatureGrid({ limit }: { limit?: number }) {
  const items = limit ? FEATURES.slice(0, limit) : FEATURES;

  return (
    <div className="cards-3">
      {items.map((feature, idx) => (
        <Reveal key={feature.id} delayMs={idx * 65}>
          <article
            id={feature.id}
            className={`brutal-card tone-${feature.tone}`}
            style={{ height: '100%' }}
          >
            <span className="card-badge">{feature.badge}</span>
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
