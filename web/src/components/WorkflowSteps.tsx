import { WORKFLOW_STEPS } from '@/lib/site-config';
import { Reveal } from './Reveal';

const STEP_TONES = ['paper', 'lilac', 'lime', 'ink'] as const;

export function WorkflowSteps() {
  return (
    <div className="sassy-workflow">
      {WORKFLOW_STEPS.map((item, idx) => {
        const tone = STEP_TONES[idx % STEP_TONES.length];
        return (
          <Reveal key={item.step} delayMs={idx * 90}>
            <article className={`sassy-step sassy-${tone}`}>
              <div className="sassy-step-head">
                <span className="sassy-num" aria-hidden="true">
                  {item.step}
                </span>
                <span className="sassy-tag">
                  {idx < WORKFLOW_STEPS.length - 1 ? `STEP ${item.step} →` : `STEP ${item.step} ✓`}
                </span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </article>
          </Reveal>
        );
      })}
    </div>
  );
}
