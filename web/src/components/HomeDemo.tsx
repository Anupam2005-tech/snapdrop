'use client';

import { Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function WatchDemoButton({ path, fallbackPath, poster, available }: { path: string; fallbackPath?: string; poster: string; available: boolean }) {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    setMuted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      triggerRef.current?.focus();
    };
  }, [open]);

  function toggleMute() {
    const player = videoRef.current;
    if (!player) return;
    player.muted = !player.muted;
    setMuted(player.muted);
  }

  if (!available) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="button-secondary"
        onClick={() => setOpen(true)}
      >
        Watch demo in video <span aria-hidden="true">→</span>
      </button>
      {open && typeof document !== 'undefined' && createPortal(
        <div
          className="demo-modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            className="demo-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="SnapDrop product demo"
          >
            <button
              ref={closeRef}
              type="button"
              className="demo-modal-close"
              onClick={() => setOpen(false)}
              aria-label="Close demo video"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <video
              ref={videoRef}
              className="demo-modal-video"
              poster={poster}
              muted={muted}
              autoPlay
              loop
              playsInline
              disablePictureInPicture
              disableRemotePlayback
              aria-label="SnapDrop product demo"
            >
              <source src={path} type="video/mp4" />
              {fallbackPath && <source src={fallbackPath} type="video/mp4" />}
            </video>
            <button
              type="button"
              className="demo-modal-volume"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute demo' : 'Mute demo'}
            >
              {muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
