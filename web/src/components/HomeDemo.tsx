'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function HomeDemo({ path, poster, available }: { path: string; poster: string; available: boolean }) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [canPlay, setCanPlay] = useState(false);

  useEffect(() => {
    const player = video.current;
    const wrapper = frame.current;
    if (!available || !player || !wrapper) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let disposed = false;
    const silence = () => {
      player.muted = true;
      player.pause();
      setMuted(true);
    };
    const update = () => {
      if (!visible || reduced.matches || document.hidden) {
        silence();
        if (reduced.matches && player.hasAttribute('src')) {
          player.removeAttribute('src');
          player.load();
          setCanPlay(false);
        }
        return;
      }
      if (!player.hasAttribute('src')) {
        player.muted = true;
        player.src = path;
      }
      void player.play().catch(() => { if (!disposed) setCanPlay(false); });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }, { threshold: .25 });
    observer.observe(wrapper);
    reduced.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      disposed = true;
      observer.disconnect();
      reduced.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      player.muted = true;
      player.pause();
    };
  }, [path, available]);

  function toggleMute() {
    const player = video.current;
    if (!player || player.paused) return;
    player.muted = !player.muted;
    setMuted(player.muted);
  }

  return <div className="home-demo-frame" ref={frame}>
    <video ref={video} poster={poster} preload="metadata" muted={muted} autoPlay loop playsInline
      disablePictureInPicture disableRemotePlayback aria-label="SnapDrop product demo"
      onPlaying={() => setCanPlay(true)} onError={() => setCanPlay(false)} />
    {available && canPlay && <button type="button" className="home-demo-volume" onClick={toggleMute}
      aria-label={muted ? 'Unmute demo' : 'Mute demo'}>
      {muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
    </button>}
  </div>;
}
