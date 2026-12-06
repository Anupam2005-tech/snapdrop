import { WORKFLOW_STEPS } from '@/lib/site-config';

export function WorkflowSteps() {
  return (
    <div className="cards-4">
      {WORKFLOW_STEPS.map((item) => (
        <article key={item.step} className="brutal-card">
          <span className="card-badge">STEP {item.step}</span>
          <h3>{item.title}</h3>
          <p>{item.detail}</p>
        </article>
      ))}
    </div>
  );
}

