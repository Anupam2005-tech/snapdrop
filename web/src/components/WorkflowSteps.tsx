import { HOW_IT_WORKS_STEPS } from '@/config/site';
import { Reveal } from './Reveal';

export function WorkflowSteps() {
  return (
    <ol className="workflow-grid">
      {HOW_IT_WORKS_STEPS.map((item, index) => (
        <li key={item.step}>
          <Reveal delayMs={index * 60}>
            <article className="workflow-step">
              <span className="workflow-num" aria-hidden="true">{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
              {index === 2 && <div className="feature-visual" aria-hidden="true"><span>Image + voice</span> → <span>WebM</span></div>}
            </article>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}
