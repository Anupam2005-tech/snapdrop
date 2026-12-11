import { HOW_IT_WORKS_STEPS } from '@/config/site';
import { Reveal } from './Reveal';

const STEP_TONES = ['paper', 'lilac', 'lime', 'ink'] as const;

export function WorkflowSteps() {
  return (
    <ol className="sassy-workflow" style={{ listStyle: 'none', padding: 0 }}>
      {HOW_IT_WORKS_STEPS.map((item, idx) => {
        const tone = STEP_TONES[idx % STEP_TONES.length];
        return (
          <li key={item.step}>
            <Reveal delayMs={idx * 90}>
            <article className={`sassy-step sassy-${tone}`}>
              <div className="sassy-step-head">
                <span className="sassy-num" aria-hidden="true">
                  {item.step}
                </span>
                <span className="sassy-tag">
                  STEP {item.step}
                </span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </article>
            </Reveal>
          </li>
        );
      })}
    </ol>
  );
}
