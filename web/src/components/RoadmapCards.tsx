import { ROADMAP_ITEMS } from '@/lib/site-config';
import { Reveal } from './Reveal';

export function RoadmapCards({ detailed = false }: { detailed?: boolean }) {
  return (
    <div className="cards-3">
      {ROADMAP_ITEMS.map((item, idx) => (
        <Reveal key={item.id} delayMs={idx * 75}>
          <article
            id={item.id}
            className={`brutal-card tone-${item.tone}`}
            style={{ height: '100%' }}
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
        </Reveal>
      ))}
    </div>
  );
}
