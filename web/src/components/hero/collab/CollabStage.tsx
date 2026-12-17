'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import { actors, layers, tools, type Layer } from './script';
import type { playStage } from './engine';
import './stage.css';

function Cursor({ color, name }: { color: string; name: string }) {
  return <>
    <svg width="18" height="23" viewBox="0 0 18 23" aria-hidden="true">
      <path d="M2 2l13.8 11-6.2.7-3.5 6L2 2Z" fill={color} stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
    <span className="cursor-name">{name}</span>
  </>;
}

function Scene({ layer }: { layer: Layer }) {
  const [left, top, width, height] = layer.box.map(n => n + '%');
  let visual;
  switch (layer.kind) {
    case 'capture': visual = <>
      <div className="scene-capture-top"><i /><i /><i /><span>orders / checkout</span></div>
      <div className="scene-capture-image">
        <div className="scene-billing">
          <strong>Checkout</strong>
          <span>Contact email</span>
          <div className="scene-field">alex@example.com</div>
          <span>Payment method</span>
          <div className="scene-field">Card ending in 4242</div>
        </div>
        <div className="scene-order">
          <strong>Order summary</strong>
          <span>Subtotal <b>$48.00</b></span>
          <span>Total <b>$48.00</b></span>
          <div className="scene-pay">Place order</div>
          <span className="scene-payment-error">Payment failed</span>
        </div>
      </div>
    </>; break;
    case 'arrow': visual = (
      <svg viewBox="0 0 160 60" preserveAspectRatio="none" fill="none">
        <path pathLength="1" d="M7 5Q67 0 154 52m-8-16 8 16-22-1" stroke="#b63847" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ); break;
    case 'voice': visual = <><span className="voice-dot" /><span className="scene-wave">{[5, 10, 7, 13, 8, 11, 5].map((height, i) => <i key={i} style={{ '--bar': height + 'px' } as CSSProperties} />)}</span><span>Voice embedded · 0:07</span></>; break;
    default: visual = layer.text ? <span data-typed>{layer.text}</span> : null;
  }

  return <div className={`scene-piece scene-${layer.kind}`} data-layer={layer.id}
    style={{ left, top, width, height, '--piece-fill': layer.fill } as CSSProperties}>
    {visual}
  </div>;
}

export function CollabStage() {
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof playStage>>(null);
  const pendingReplay = useRef(false);
  const motionPaused = useRef(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    let disposed = false;
    const load = async () => {
      const { playStage } = await import('./engine');
      if (disposed) return;
      engine.current = playStage(root);
      if (pendingReplay.current) engine.current.replay();
      engine.current.pause(motionPaused.current);
    };
    const schedule = 'requestIdleCallback' in window;
    let idle: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      idle = schedule ? window.requestIdleCallback(() => void load(), { timeout: 1200 })
        : window.setTimeout(() => void load(), 100);
    }, { threshold: .06 });
    observer.observe(root);
    return () => {
      disposed = true;
      observer.disconnect();
      if (idle !== undefined) {
        if (schedule) window.cancelIdleCallback(idle);
        else window.clearTimeout(idle);
      }
      engine.current?.stop();
    };
  }, []);

  const replay = () => {
    pendingReplay.current = true;
    engine.current?.replay();
    engine.current?.pause(motionPaused.current);
  };

  const toggleMotion = () => {
    motionPaused.current = !motionPaused.current;
    setPaused(motionPaused.current);
    engine.current?.pause(motionPaused.current);
  };

  return (
    <figure className="collab-figure" data-motion-paused={paused}>
      <span className="sr-only">Illustrated preview of SnapDrop capturing a checkout error, annotating it, adding a voice note, and copying a Google Drive link.</span>
      <div className="collab-stage" aria-hidden="true" ref={stage} data-paused={paused}>
        <div className="collab-titlebar">
          <span className="window-dots"><i /><i /><i /></span>
          <span className="collab-filename">SnapDrop · Screenshot editor</span>
          <div className="collab-avatars">
            {actors.slice(0, 5).map(actor => <span key={actor.name} style={{ '--cursor-color': actor.color } as CSSProperties}>{actor.name[0]}</span>)}
            <span className="collab-avatar-more" style={{ '--cursor-color': '#40315f' } as CSSProperties}>+15</span>
          </div>
          <span className="collab-share">Share</span>
        </div>
        <div className="collab-body">
          <aside className="collab-panel collab-layers">
            <b>Layers</b>
            <div className="layer-list">
              {layers.map(layer => <div key={layer.id} data-row={layer.id}><span>{layer.tool === 'Text' ? 'T' : layer.tool === 'Frame' ? '⌗' : '◇'}</span>{layer.name}</div>)}
            </div>
          </aside>
          <div className="collab-workspace" data-workspace>
            {layers.map(layer => <Scene key={layer.id} layer={layer} />)}
            <div className="collab-selection" data-selection hidden>{Array.from({ length: 8 }, (_, i) => <i key={i} />)}<span data-size /></div>
            {actors.map(actor => (
              <div className="collab-cursor" key={actor.name} data-actor={actor.id}
                style={{ '--cursor-color': actor.color, '--home-x': actor.home[0] + '%', '--home-y': actor.home[1] + '%' } as CSSProperties}
                title={actor.name + ' · ' + actor.role}>
                <Cursor color={actor.color} name={actor.name} />
                <span className="cursor-chat" data-chat />
              </div>
            ))}
            <div className="collab-cursor visitor-cursor" data-visitor hidden><Cursor color="#5a38ea" name="You" /></div>
            <span className="visitor-reaction" data-reaction hidden>♥</span>
            <div className="collab-toolbar">{tools.map(([name, symbol]) => <span key={name} data-tool={name} title={name}>{symbol}</span>)}</div>
          </div>
          <aside className="collab-panel collab-design">
            <b>Annotation</b>
            <div className="design-values">{['X', 'Y', 'W', 'H', 'Radius', 'Fill'].map((name, i) => <span key={name}>{name}<output data-prop>{['965', '180', '230', '81', '16', '#FFFFFF'][i]}</output></span>)}</div>
          </aside>
        </div>
      </div>
      <figcaption className="collab-caption">
        <div>
          <button type="button" onClick={replay}>Replay <span aria-hidden="true">↻</span></button>
          <button type="button" className="hero-motion-toggle" onClick={toggleMotion}
            aria-label={paused ? 'Resume hero animation' : 'Pause hero animation'}
            title={paused ? 'Resume hero animation' : 'Pause hero animation'}>
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
