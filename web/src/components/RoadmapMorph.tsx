"use client";

import Link from "next/link";
import { KeyboardEvent, useEffect, useRef, useState } from "react";
import styles from "./RoadmapMorph.module.css";

type ShapeName = "burst" | "waveform" | "document" | "pinch";
type ThemeName = "violet" | "sunset" | "azure";

const THEMES: {
  id: ThemeName;
  label: string;
  top: string;
  bottom: string;
  className: string;
}[] = [
  { id: "violet", label: "Violet & indigo theme", top: "#a636c8", bottom: "#2735e6", className: styles.themeViolet },
  { id: "sunset", label: "Sunset & magenta theme", top: "#d83b52", bottom: "#7a2fd6", className: styles.themeSunset },
  { id: "azure", label: "Azure & gold theme", top: "#2f97ff", bottom: "#0a1fb0", className: styles.themeAzure },
];

const ITEMS: {
  title: string;
  lines: [string, string];
  status: "Shipped" | "Planned";
  shape: ShapeName;
}[] = [
  { title: "Mark it up", lines: ["crop, arrows, redaction", "and voice notes"], status: "Shipped", shape: "burst" },
  { title: "Record", lines: ["tab, window or screen,", "saved as one WebM"], status: "Shipped", shape: "waveform" },
  { title: "Write it up", lines: ["private bug reports and", "opt-in AI text notes"], status: "Shipped", shape: "document" },
  { title: "Trim", lines: ["cut unwanted time", "before you export"], status: "Planned", shape: "pinch" },
];

const LINES = 96; // must stay a multiple of 6 (document layout)
const POINTS = 48;
const MORPH_MS = 1300;
const STAGGER = 0.35;
const AUTOPLAY_MS = 5000;

// Deterministic noise, so shapes are identical on every render.
const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Point `u` (0..1) on line `i`, in a unit box. `t` is seconds, for idle motion. */
const SHAPES: Record<ShapeName, (i: number, u: number, t: number) => [number, number]> = {
  burst(i, u, t) {
    const a = Math.PI * ((i + 0.5) / LINES) + Math.sin(t * 0.6 + i) * 0.008;
    const len = 0.5 + 0.5 * rand(i);
    return [0.5 - Math.cos(a) * len * 0.52 * u, 1.05 - Math.sin(a) * len * 0.98 * u];
  },
  waveform(i, u, t) {
    const x = i / (LINES - 1);
    const envelope = 0.15 + 0.85 * Math.pow(Math.sin(Math.PI * x), 0.8);
    const voice = 0.35 + 0.4 * Math.abs(Math.sin(i * 0.23 - t * 2.2)) + 0.25 * rand(i + 7);
    return [x, 0.52 + (u - 0.5) * 0.8 * envelope * voice];
  },
  document(i, u, t) {
    const row = Math.floor(i / 6);
    const col = i % 6;
    // Word widths are normalised so every row fits the page.
    const widths = Array.from({ length: 6 }, (_, c) => 0.4 + rand(row * 6 + c));
    const total = widths.reduce((sum, w) => sum + w, 0);
    const rowWidth = row % 4 === 3 ? 0.38 : 0.62; // short last line per paragraph
    const gap = 0.014;
    const before = widths.slice(0, col).reduce((sum, w) => sum + w, 0);
    const start = 0.19 + (before / total) * rowWidth + col * gap;
    const y = 0.07 + row * 0.05 + Math.floor(row / 4) * 0.035;
    return [start + (widths[col] / total) * rowWidth * u, y + Math.sin(t * 1.4 + u * 3 + i) * 0.0025];
  },
  pinch(i, u, t) {
    const offset = i / (LINES - 1) - 0.5;
    const d = Math.abs(2 * u - 1); // 1 at both ends, 0 in the middle
    const spread = 0.015 + 0.985 * Math.pow(d * d * (3 - 2 * d), 1.4);
    const x = 0.04 + 0.92 * u + (rand(i) - 0.5) * 0.02 * d;
    return [x, 0.52 + offset * 0.86 * spread + Math.sin(t + i * 0.3) * 0.004 * d];
  },
};

export default function RoadmapMorph() {
  const [active, setActive] = useState(0);
  const [themeIndex, setThemeIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const themeRef = useRef(themeIndex);
  const visibleRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0, active: false, strength: 0 });
  activeRef.current = active;
  themeRef.current = themeIndex;

  useEffect(() => {
    if (!autoplay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (visibleRef.current) setActive((v) => (v + 1) % ITEMS.length);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [autoplay]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const current = new Float32Array(LINES * POINTS * 2);
    const from = new Float32Array(current.length);
    let width = 0;
    let height = 0;
    let shown = -1;
    let morphStart = 0;
    let frame = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      const next = activeRef.current;
      if (next !== shown) {
        from.set(current);
        morphStart = shown === -1 || reduced ? -MORPH_MS : now;
        shown = next;
      }

      const ptr = pointerRef.current;
      const targetStrength = ptr.active && !reduced ? 1 : 0;
      ptr.x += (ptr.tx - ptr.x) * 0.14;
      ptr.y += (ptr.ty - ptr.y) * 0.14;
      ptr.strength += (targetStrength - ptr.strength) * 0.1;

      const shape = SHAPES[ITEMS[shown].shape];
      const theme = THEMES[themeRef.current];
      const t = reduced ? 0 : now / 1000;
      const progress = clamp((now - morphStart) / MORPH_MS);
      const boxWidth = Math.min(width * 0.92, 1000);
      const left = (width - boxWidth) / 2;

      ctx.clearRect(0, 0, width, height);
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, theme.top);
      gradient.addColorStop(1, theme.bottom);
      ctx.strokeStyle = gradient;
      ctx.fillStyle = gradient;
      ctx.lineWidth = 1;

      const radius = Math.max(120, Math.min(width, height) * 0.36);

      for (let i = 0; i < LINES; i++) {
        const local = ease(clamp((progress - (i / LINES) * STAGGER) / (1 - STAGGER)));
        ctx.globalAlpha = 0.45 + 0.55 * rand(i + 3);
        ctx.beginPath();
        for (let j = 0; j < POINTS; j++) {
          const k = (i * POINTS + j) * 2;
          const [x, y] = shape(i, j / (POINTS - 1), t);
          let tx = left + x * boxWidth;
          let ty = y * height;

          if (ptr.strength > 0.01) {
            const dx = tx - ptr.x;
            const dy = ty - ptr.y;
            const dist = Math.hypot(dx, dy);
            if (dist < radius && dist > 0.001) {
              const falloff = Math.pow(1 - dist / radius, 2) * ptr.strength;
              const push = 36 * falloff;
              tx += (dx / dist) * push;
              ty += (dy / dist) * push;
            }
          }

          current[k] = from[k] + (tx - from[k]) * local;
          current[k + 1] = from[k + 1] + (ty - from[k + 1]) * local;
          if (j === 0) ctx.moveTo(current[k], current[k + 1]);
          else ctx.lineTo(current[k], current[k + 1]);
        }
        ctx.stroke();
        for (const j of [0, POINTS - 1]) {
          const k = (i * POINTS + j) * 2;
          ctx.beginPath();
          ctx.arc(current[k], current[k + 1], 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      if (visibleRef.current) draw(now);
      frame = requestAnimationFrame(loop);
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      shown = -1; // snap to the new size instead of morphing
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });

    resize();
    resizeObserver.observe(canvas);
    visibility.observe(canvas);
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
    };
  }, []);

  const select = (index: number) => {
    setAutoplay(false);
    setActive(index);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + ITEMS.length) % ITEMS.length;
    select(next);
    sectionRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  const shipped = ITEMS.filter((item) => item.status === "Shipped").length;
  const currentTheme = THEMES[themeIndex];

  return (
    <section
      id="next"
      ref={sectionRef}
      className={`${styles.section} ${currentTheme.className}`}
      aria-labelledby="roadmap-heading"
    >
      <div className={styles.column}>
        <header className={styles.header}>
          <h2 id="roadmap-heading">What shipped &amp; what’s next.</h2>
          <p>
            {shipped} shipped · {ITEMS.length - shipped} planned ·{" "}
            <Link href="/roadmap">Detailed roadmap →</Link>
          </p>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="SnapDrop roadmap" onKeyDown={onKeyDown}>
          {ITEMS.map((item, index) => (
            <button
              key={item.title}
              id={`roadmap-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-controls="roadmap-visual"
              tabIndex={index === active ? 0 : -1}
              className={styles.tab}
              onClick={() => select(index)}
            >
              <span className={styles.title}>{item.title}</span>
              <span className={styles.caption}>
                {item.lines[0]}
                <br />
                {item.lines[1]}
              </span>
              <span className={styles.status}>
                {item.status === "Shipped" ? "✓" : "○"} {item.status}
              </span>
            </button>
          ))}
        </div>

        <div
          id="roadmap-visual"
          role="tabpanel"
          aria-labelledby={`roadmap-tab-${active}`}
          className={styles.visual}
          onPointerMove={(event) => {
            const rect = canvasRef.current?.getBoundingClientRect();
            if (!rect) return;
            pointerRef.current.tx = event.clientX - rect.left;
            pointerRef.current.ty = event.clientY - rect.top;
            pointerRef.current.active = true;
          }}
          onPointerLeave={() => {
            pointerRef.current.active = false;
          }}
        >
          <button
            type="button"
            className={styles.toggle}
            onClick={() => setThemeIndex((v) => (v + 1) % THEMES.length)}
            aria-label={`Switch theme (current: ${currentTheme.label})`}
            title={`Switch theme (${themeIndex + 1}/${THEMES.length})`}
          >
            <span className={styles.themeSwatch} aria-hidden="true" />
            <span className={styles.toggleLabel}>Click to switch the vibe</span>
          </button>
          <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
