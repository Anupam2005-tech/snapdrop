'use client';

import { useEffect, useRef } from 'react';
import { DOT_COLS, DOT_ROWS, type DotGridState, type DotScene } from './dot-matrix-scenes';

export interface DotMatrixProps {
  scene: DotScene;
  active: boolean;
  hovered?: boolean;
  cols?: number;
  rows?: number;
  litColor?: string;
  unlitColor?: string;
  reducedMotionTime?: number;
  className?: string;
}

const EASE_TAU = 0.045; // ~120ms LED settle

function parseCssColor(ctx: CanvasRenderingContext2D, color: string): [number, number, number, number] {
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  const resolved = String(ctx.fillStyle);
  if (resolved.startsWith('#')) {
    const hex = parseInt(resolved.slice(1, 7), 16);
    return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255, 1];
  }
  const nums = resolved.match(/[\d.]+/g)?.map(Number) ?? [255, 255, 255, 1];
  return [nums[0], nums[1], nums[2], nums[3] ?? 1];
}

export default function DotMatrix({
  scene,
  active,
  hovered = false,
  cols = DOT_COLS,
  rows = DOT_ROWS,
  litColor = '#c6ff4a',
  unlitColor = 'rgba(255, 255, 255, 0.08)',
  reducedMotionTime = 2.4,
  className = '',
}: DotMatrixProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef(scene);
  const activeRef = useRef(active);
  const hoveredRef = useRef(hovered);
  const litRef = useRef(litColor);
  const unlitRef = useRef(unlitColor);
  const reducedTimeRef = useRef(reducedMotionTime);
  const wakeRef = useRef<(() => void) | null>(null);
  const resetTimerRef = useRef<(() => void) | null>(null);

  sceneRef.current = scene;
  activeRef.current = active;
  hoveredRef.current = hovered;
  litRef.current = litColor;
  unlitRef.current = unlitColor;
  reducedTimeRef.current = reducedMotionTime;

  useEffect(() => {
    if (active) {
      resetTimerRef.current?.();
    }
    wakeRef.current?.();
  }, [active, hovered, scene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return undefined;

    const total = cols * rows;
    const current = new Float32Array(total);
    const target = new Float32Array(total);
    const colors: (string | null)[] = new Array(total).fill(null);
    const gridState: DotGridState = { cols, rows, brightness: target, colors };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let startTime = performance.now();
    let lastFrame = startTime;
    let alive = true;

    const reduceQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reduced = reduceQuery?.matches ?? false;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    };

    const drawFrame = (dt: number, now: number) => {
      if (width < 4 || height < 4) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isActive = activeRef.current;
      const isHovered = hoveredRef.current;
      target.fill(0);
      colors.fill(null);

      if (isActive) {
        const elapsed = reduced ? reducedTimeRef.current : (now - startTime) / 1000;
        sceneRef.current(elapsed, gridState);
      } else {
        // Static dim crop / preview when collapsed
        sceneRef.current(reducedTimeRef.current, gridState);
      }

      const easeFactor = reduced || !isActive ? 1 : 1 - Math.exp(-dt / EASE_TAU);
      const scale = isActive ? 1 : isHovered ? 0.34 : 0.18;

      const padX = Math.min(28, width * 0.08);
      const padY = Math.min(20, height * 0.1);
      const pitch = Math.min((width - padX * 2) / cols, (height - padY * 2) / rows);
      if (pitch <= 0.5) return;

      const radius = Math.max(0.8, pitch * 0.28);
      const gridW = pitch * cols;
      const gridH = pitch * rows;
      const originX = (width - gridW) / 2 + pitch / 2;
      const originY = (height - gridH) / 2 + pitch / 2;

      const [lr, lg, lb] = parseCssColor(ctx, litRef.current);
      const [ur, ug, ub, ua] = parseCssColor(ctx, unlitRef.current);
      const baseUnlitAlpha = !isActive && isHovered ? Math.min(0.16, ua * 1.6) : ua;

      for (let r = 0; r < rows; r++) {
        const cy = originY + r * pitch;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const desired = Math.min(1, Math.max(0, target[idx])) * scale;
          current[idx] += (desired - current[idx]) * easeFactor;
          if (Math.abs(desired - current[idx]) < 0.004) current[idx] = desired;

          const b = current[idx];
          const cx = originX + c * pitch;

          if (b <= 0.005) {
            ctx.fillStyle = `rgba(${ur}, ${ug}, ${ub}, ${baseUnlitAlpha})`;
          } else if (colors[idx]) {
            const [cr, cg, cb] = parseCssColor(ctx, colors[idx]!);
            const alpha = baseUnlitAlpha + (1 - baseUnlitAlpha) * b;
            ctx.fillStyle = `rgba(${Math.round(ur + (cr - ur) * b)}, ${Math.round(ug + (cg - ug) * b)}, ${Math.round(ub + (cb - ub) * b)}, ${alpha.toFixed(3)})`;
          } else {
            const alpha = baseUnlitAlpha + (1 - baseUnlitAlpha) * b;
            ctx.fillStyle = `rgba(${Math.round(ur + (lr - ur) * b)}, ${Math.round(ug + (lg - ug) * b)}, ${Math.round(ub + (lb - ub) * b)}, ${alpha.toFixed(3)})`;
          }

          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = (now: number) => {
      raf = 0;
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;
      drawFrame(dt, now);
      if (activeRef.current && !reduced && visible && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!alive) return;
      if (!activeRef.current || reduced || !visible || document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        drawFrame(0.016, performance.now());
        return;
      }
      if (!raf) {
        lastFrame = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    wakeRef.current = wake;
    resetTimerRef.current = () => {
      startTime = performance.now();
      lastFrame = startTime;
      current.fill(0);
    };

    const resizeObserver = new ResizeObserver(() => {
      syncSize();
      drawFrame(0.016, performance.now());
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        wake();
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(canvas);

    const onVisibility = () => wake();
    const onReduceChange = () => {
      reduced = reduceQuery?.matches ?? false;
      wake();
    };

    document.addEventListener('visibilitychange', onVisibility);
    reduceQuery?.addEventListener('change', onReduceChange);

    syncSize();
    wake();

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      reduceQuery?.removeEventListener('change', onReduceChange);
      wakeRef.current = null;
      resetTimerRef.current = null;
    };
  }, [cols, rows]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}

