'use client';

import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArtworkTile } from './HomeArtwork';
import type { ProductIconName } from './ProductIcon';

type WorkflowStep = { label: string; icon: ProductIconName; description: string };

export function WorkflowRing({ steps }: { steps: readonly WorkflowStep[] }) {
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{ pointer: number; x: number; angle: number } | null>(null);
  const turn = 360 / steps.length;
  const current = ((Math.round(-angle / turn) % steps.length) + steps.length) % steps.length;

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || gesture.current) return;
    gesture.current = { pointer: event.pointerId, x: event.clientX, angle };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (start?.pointer === event.pointerId) setAngle(start.angle + (event.clientX - start.x) * .95);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (start?.pointer !== event.pointerId) return;
    gesture.current = null;
    setDragging(false);
    if (event.type === 'pointerup') {
      setAngle(Math.round((start.angle + (event.clientX - start.x) * .95) / turn) * turn);
    } else {
      setAngle(Math.round(start.angle / turn) * turn);
    }
  }

  return (
    <div className="workflow-showcase" role="group" aria-label="Capture workflow">
      <div className="workflow-perspective" data-dragging={dragging}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
        onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
        <ol className="workflow-ring">
          {steps.map((step, index) => {
            const relative = (angle + index * turn) * Math.PI / 180;
            const depth = Math.cos(relative);
            const front = index === current;
            return (
              <li key={step.label} data-front={front} className="workflow-panel"
                style={{
                  '--card-x': 32 * Math.sin(relative) + 'cqw',
                  '--card-depth': (depth - 1) * 60 + 'px',
                  '--card-tilt': Math.sin(relative) * -32 + 'deg',
                  '--card-layer': Math.round((depth + 1) * 50),
                } as CSSProperties}>
                <ArtworkTile icon={step.icon} />
                <strong>{step.label}</strong>
                <span>{step.description}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="workflow-ring-controls">
        <button type="button" aria-label="Previous workflow step" onClick={() => setAngle(value => value + turn)}>←</button>
        <span aria-live="polite">{steps[current].label}</span>
        <button type="button" aria-label="Next workflow step" onClick={() => setAngle(value => value - turn)}>→</button>
      </div>
    </div>
  );
}
