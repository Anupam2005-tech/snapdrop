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
    case 'cards': visual = layer.text?.split('|').map(text => <span key={text}>{text}</span>); break;
    case 'capture': visual = <>
      <div className="scene-capture-top"><i /><i /><i /></div>
      <div className="scene-capture-image"><span>Checkout</span><b>Payment failed</b><span>Order reference</span></div>
      </>; break;
    case 'arrow': visual = (
      <svg viewBox="0 0 160 60" preserveAspectRatio="none" fill="none">
        <path pathLength="1" d="M153 5Q102 3 68 35T8 50m18-14L8 50l20 5" stroke="#b63847" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ); break;
    case 'voice': visual = <><span className="voice-dot" /><span className="scene-wave">{[5, 10, 7, 13, 8, 11, 5].map((height, i) => <i key={i} style={{ '--bar': height + 'px' } as CSSProperties} />)}</span><span>0:07</span></>; break;
    case 'guides': visual = <span>24 px</span>; break;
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
    const idle = schedule ? window.requestIdleCallback(() => void load(), { timeout: 1200 })
      : globalThis.setTimeout(() => void load(), 100);
    return () => {
      disposed = true;
      if (schedule) window.cancelIdleCallback(idle as number);
      else globalThis.clearTimeout(idle);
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
    <figure className="collab-figure" id="watch-the-build" data-motion-paused={paused}>
      <span className="sr-only">Illustrated preview of collaborators designing a SnapDrop landing page and annotating a screenshot.</span>
      <div className="collab-stage" aria-hidden="true" ref={stage} data-paused={paused}>
        <div className="collab-titlebar">
          <span className="window-dots"><i /><i /><i /></span>
          <span className="collab-filename">SnapDrop-landing.fig</span>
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
            <div className="collab-wireframe"><i /><i /><i /><i /></div>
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
            <b>Design</b>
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
