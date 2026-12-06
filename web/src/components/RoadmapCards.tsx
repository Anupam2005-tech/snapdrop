import { ROADMAP_ITEMS } from '@/lib/site-config';

export function RoadmapCards({ detailed = false }: { detailed?: boolean }) {
  return (
    <div className="cards-3">
      {ROADMAP_ITEMS.map((item) => (
        <article
          key={item.id}
          id={item.id}
          className={`brutal-card tone-${item.tone}`}
        >
          {detailed && <span className="card-badge">{item.release}</span>}
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
          {detailed && (
            <ul className="card-list">
              {item.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </div>
  );
}

