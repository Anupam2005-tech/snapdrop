import { FEATURES } from '@/lib/site-config';

export function FeatureGrid({ limit }: { limit?: number }) {
  const items = limit ? FEATURES.slice(0, limit) : FEATURES;

  return (
    <div className="cards-3">
      {items.map((feature) => (
        <article
          key={feature.id}
          id={feature.id}
          className={`brutal-card tone-${feature.tone}`}
        >
          <span className="card-badge">{feature.badge}</span>
          <h3>{feature.title}</h3>
          <p>{feature.description}</p>
        </article>
      ))}
    </div>
  );
}

