import { HOW_IT_WORKS_STEPS } from '@/config/site';
import './how-it-works.css';

const tones = ['peach', 'sky', 'violet', 'violet'] as const;

function Pin() {
  return (
    <svg className="workflow-pin" viewBox="0 0 24 24" width="27" height="27" fill="currentColor" aria-hidden="true">
      <path d="M16 3a1 1 0 0 1 0 2v4.76l1.9 3.8c.07.14.1.29.1.44v2a1 1 0 0 1-1 1h-4v4a1 1 0 1 1-2 0v-4H7a1 1 0 0 1-1-1v-2c0-.16.04-.31.1-.45L8 9.76V5a1 1 0 1 1 0-2h8Z" />
    </svg>
  );
}

export function HowItWorks() {
  return (
    <div className="workflow-board">
      <div className="workflow-layout">
        <svg className="workflow-route" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
          <path d="M250 102 C410 102 525 285 750 285 C940 285 900 525 700 525 C515 525 420 470 250 610 C425 610 540 804 750 804"
            fill="none" stroke="currentColor" strokeWidth="2.4" strokeDasharray="8 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <ol className="workflow-notes">
          {HOW_IT_WORKS_STEPS.map(({ step, title, detail }, index) => (
            <li className="workflow-note" data-tone={tones[index]} key={step}>
              <Pin />
              <div className="workflow-note-paper">
                <span className="workflow-note-number" aria-hidden="true">{step}</span>
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
