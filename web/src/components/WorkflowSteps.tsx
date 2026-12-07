import { WORKFLOW_STEPS } from '@/lib/site-config';
import { Reveal } from './Reveal';

export function WorkflowSteps() {
  return (
    <div className="cards-4">
      {WORKFLOW_STEPS.map((item, idx) => (
        <Reveal key={item.step} delayMs={idx * 70}>
          <article className="brutal-card" style={{ height: '100%' }}>
            <span className="card-badge">STEP {item.step}</span>
            <h3>{item.title}</h3>
            <p>{item.detail}</p>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
