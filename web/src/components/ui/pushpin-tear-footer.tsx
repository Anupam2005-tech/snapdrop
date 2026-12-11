'use client';

import * as React from 'react';
import './pushpin-tear-footer.css';

type Flap = { at: number; span: number; len: number; skew: number; dir: number; jag: number[] }
type Tear = { ys: number[]; rim: number[]; lag: number[]; flaps: Flap[] }

const RIDGE_N = 84
/** Off-screen start: the ridge begins below the bottom edge, so the sheet is whole. */
const START = 1.06

const clamp01 = (v: number) => (Number.isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0)

/** mulberry32 — small, seedable, the same tear for the same seed everywhere. */
function rng(seed: number) {
  let a = (Number.isFinite(seed) ? Math.floor(seed) : 0) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Ridge x positions, shared by every seed so one tear can morph into another. */
const XS: number[] = (() => {
  const r = rng(911)
  const out: number[] = []
  for (let i = 0; i < RIDGE_N; i++) {
    const u = i / (RIDGE_N - 1)
    const j = i > 0 && i < RIDGE_N - 1 ? (r() - 0.5) * (0.8 / RIDGE_N) : 0
    out.push(-0.02 + u * 1.04 + j)
  }
  return out
})()

/** The lowest the ridge may climb at x, so it never crosses the poster's content. */
function ridgeFloor(x: number) {
  const d = Math.abs(x - 0.5)
  if (d < 0.13) return 0.39
  if (d < 0.25) return 0.43
  return 0.5
}

function makeTear(seed: number, n = RIDGE_N): Tear {
  const r = rng(seed)
  const ph = [r() * 6.283, r() * 6.283, r() * 6.283]
  const ys: number[] = []
  const rim: number[] = []
  const lag: number[] = []
  for (let i = 0; i < n; i++) {
    const x = XS[Math.min(i, XS.length - 1)]
    const d = Math.min(1, Math.abs(x - 0.5) * 2)
    // a mountain: lowest under the pin, falling away to both edges
    const base = 0.43 + 0.3 * Math.pow(d, 1.35)
    const wander = (0.022 * Math.sin(x * 7 + ph[0]) + 0.016 * Math.sin(x * 13 + ph[1]) + 0.01 * Math.sin(x * 29 + ph[2])) * (0.45 + 0.55 * d)
    const spike = r() < 0.16 ? 2.3 : 1
    const jag = (r() - 0.5) * 0.022 * spike
    ys.push(Math.min(0.8, Math.max(ridgeFloor(x), base + wander + jag)))
    rim.push(1.2 + r() * 3.6)
    // rips from the pin outwards
    lag.push(Math.min(0.48, d * 0.4 + 0.04 + 0.03 * Math.sin(x * 23 + ph[1]) + r() * 0.012))
  }
  // Six flaps: the outer two big curls, two mid, two small ones curling back over the sheet.
  const slots = [0.05, 0.19, 0.33, 0.67, 0.81, 0.95]
  const up = r() < 0.5 ? [2, 4] : [1, 3]
  const flaps: Flap[] = slots.map((slot, k) => {
    const x = slot + (r() - 0.5) * 0.05
    const span = 3 + Math.floor(r() * 5)
    const at = Math.max(0, Math.min(n - 1 - span, Math.round(x * (n - 1))))
    const dir = up.includes(k) ? -1 : 1
    const outer = k === 0 || k === slots.length - 1
    const len = dir < 0 ? 0.022 + r() * 0.022 : outer ? 0.085 + r() * 0.04 : 0.045 + r() * 0.05
    return { at, span, len, skew: (r() - 0.5) * 1.1, dir, jag: [r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5] }
  })
  return { ys, rim, lag, flaps }
}

/** Ease out with a small overshoot: the paper rips a hair too far and settles. */
function easeTear(t: number) {
  const x = clamp01(t)
  if (x === 0 || x === 1) return x
  const c1 = 0.9
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

const easeInOut = (t: number) => {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/** The ridge during the opening rip, `t` in 0..1. */
function introYs(tear: Tear, t: number) {
  return tear.ys.map((y, i) => START + (y - START) * easeTear((t - tear.lag[i]) / 0.5))
}

/** The ridge while one tear re-rips into the next, `t` in 0..1. */
function morphYs(from: number[], to: Tear, t: number) {
  return to.ys.map((y, i) => {
    const a = from[i] ?? y
    return a + (y - a) * easeInOut((t - to.lag[i] * 0.6) / 0.6)
  })
}

/** How far a flap has unfolded during the opening rip. */
function flapOpen(tear: Tear, f: Flap, t: number) {
  return easeTear((t - tear.lag[f.at] - 0.18) / 0.32)
}

/** A flap: the ridge segment it hangs from, then two jagged free edges meeting at its tip. */
function flapPoly(ys: number[], f: Flap, W: number, H: number, open: number) {
  const b = Math.min(ys.length - 1, f.at + f.span)
  const top: number[][] = []
  for (let k = f.at; k <= b; k++) top.push([XS[k] * W, ys[k] * H])
  const A = top[0]
  const B = top[top.length - 1]
  const mx = (A[0] + B[0]) / 2
  const my = (A[1] + B[1]) / 2
  const L = f.len * H * Math.max(0, open)
  const tip = [mx + f.skew * L, my + f.dir * L]
  const side = (P: number[], Q: number[], j0: number, j1: number) => {
    const dx = Q[0] - P[0]
    const dy = Q[1] - P[1]
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    return [
      [P[0] + dx / 3 + nx * j0 * 0.22 * L, P[1] + dy / 3 + ny * j0 * 0.22 * L],
      [P[0] + (dx * 2) / 3 + nx * j1 * 0.22 * L, P[1] + (dy * 2) / 3 + ny * j1 * 0.22 * L],
    ]
  }
  return [...top, ...side(B, tip, f.jag[0], f.jag[1]), tip, ...side(tip, A, f.jag[2], f.jag[3])]
}

const n1 = (v: number) => Math.round(v * 10) / 10

function polyD(pts: number[][]) {
  return pts.length ? "M" + pts.map((p) => n1(p[0]) + " " + n1(p[1])).join("L") + "Z" : ""
}

/** The sheet: everything above the ridge, lifted by `off` pixels per point (the fibre rim). */
function sheetD(ys: number[], W: number, H: number, off?: number[]) {
  let d = "M-20 -20L" + (W + 20) + " -20"
  for (let i = ys.length - 1; i >= 0; i--) d += "L" + n1(XS[i] * W) + " " + n1(ys[i] * H - (off ? off[i] : 0))
  return d + "Z"
}

/** Mix two #rrggbb colours. */
function mixHex(a: string, b: string, t: number) {
  const p = (h: string) => {
    const s = h.replace("#", "")
    const f = s.length === 3 ? s.split("").map((c) => c + c).join("") : s.padEnd(6, "0").slice(0, 6)
    return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0)
  }
  const x = p(a)
  const y = p(b)
  const k = clamp01(t)
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("")
}

function Pin({ base, id }: { base: string; id: string }) {
  const hi = mixHex(base, "#ffffff", 0.62)
  const mid = base
  const lo = mixHex(base, "#000000", 0.42)
  const deep = mixHex(base, "#000000", 0.66)
  const t = { transition: "stop-color .7s ease" }
  const side = (gid: string) => (
    <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" style={{ ...t, stopColor: lo }} />
      <stop offset=".24" style={{ ...t, stopColor: mid }} />
      <stop offset=".4" style={{ ...t, stopColor: hi }} />
      <stop offset=".58" style={{ ...t, stopColor: mid }} />
      <stop offset="1" style={{ ...t, stopColor: deep }} />
    </linearGradient>
  )
  return (
    <svg viewBox="0 0 100 200" className="tpf-pin-svg" aria-hidden="true">
      <defs>
        {side(id + "s")}
        <radialGradient id={id + "t"} cx=".38" cy=".3" r=".8">
          <stop offset="0" style={{ ...t, stopColor: hi }} />
          <stop offset=".55" style={{ ...t, stopColor: mid }} />
          <stop offset="1" style={{ ...t, stopColor: lo }} />
        </radialGradient>
        <linearGradient id={id + "n"} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#5b616b" />
          <stop offset=".4" stopColor="#f4f5f7" />
          <stop offset=".7" stopColor="#a3a9b2" />
          <stop offset="1" stopColor="#4a4f57" />
        </linearGradient>
        <filter id={id + "b"} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>
      <path d="M48.3 112h3.4l-.7 76-1 4-1-4z" fill={"url(#" + id + "n)"} />
      <ellipse cx="50" cy="191.5" rx="3.2" ry="1.1" fill="#0b1a33" opacity=".35" />
      <path d="M28 103v6.5a22 7 0 0 0 44 0V103z" fill={"url(#" + id + "s)"} />
      <ellipse cx="50" cy="103" rx="22" ry="7" fill={"url(#" + id + "t)"} />
      <path d="M41.5 38c1.6 16 4.6 26 3 36-1.8 10-13 19-14.6 29h40.2c-1.6-10-12.8-19-14.6-29-1.6-10 1.4-20 3-36z" fill={"url(#" + id + "s)"} />
      <path d="M16 22v14a34 13 0 0 0 68 0V22z" fill={"url(#" + id + "s)"} />
      <ellipse cx="50" cy="22" rx="34" ry="13" fill={"url(#" + id + "t)"} />
      <ellipse cx="50" cy="22" rx="33" ry="12.3" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth=".8" />
      <ellipse cx="37" cy="17.5" rx="12" ry="4" fill="#fff" opacity=".7" filter={"url(#" + id + "b)"} />
      <path d="M22 38c4 4.5 9.5 6.4 15 7" stroke="#fff" strokeOpacity=".35" strokeWidth="2" fill="none" strokeLinecap="round" filter={"url(#" + id + "b)"} />
      <path d="M45 50c.8 8 1.6 14 .8 22" stroke="#fff" strokeOpacity=".45" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  )
}

const initialSeed = 7;
const pinColor = '#6c47ff';
const view = { width: 1200, height: 144 };

interface FooterProps {
  sheet: React.ReactNode;
  paper: React.ReactNode;
}

export default function PushpinTearFooter({ sheet, paper }: FooterProps) {
  const id = React.useId();
  const band = React.useRef<HTMLDivElement>(null);
  const svg = React.useRef<SVGSVGElement>(null);
  const sheetPath = React.useRef<SVGPathElement>(null);
  const rimPath = React.useRef<SVGPathElement>(null);
  const flapPaths = React.useRef<(SVGPathElement | null)[]>([]);
  const pin = React.useRef<HTMLButtonElement>(null);
  const animation = React.useRef(0);
  const scene = React.useRef({
    seed: initialSeed, tear: makeTear(initialSeed), ridge: [] as number[],
    width: view.width, height: view.height,
  });
  const [motion, setMotion] = React.useState<'idle' | 'drop' | 'lift'>('idle');
  const initialTear = React.useMemo(() => makeTear(initialSeed), []);

  const draw = React.useCallback((ridge: number[], rip = 1, opening = false) => {
    const current = scene.current;
    const { width, height, tear } = current;
    current.ridge = ridge;
    sheetPath.current?.setAttribute('d', sheetD(ridge, width, height, tear.rim));
    rimPath.current?.setAttribute('d', sheetD(ridge, width, height));
    tear.flaps.forEach((flap, index) => {
      const progress = opening ? flapOpen(tear, flap, rip) : easeTear((rip - .22) / .78);
      flapPaths.current[index]?.setAttribute('d', progress > 0 ? polyD(flapPoly(ridge, flap, width, height, progress)) : '');
    });
    const midpoint = Math.floor(ridge.length / 2);
    pin.current?.style.setProperty('--tpf-hole', Math.min(ridge[midpoint], .9) * 100 + '%');
  }, []);

  const animate = React.useCallback((opening: boolean) => {
    cancelAnimationFrame(animation.current);
    const current = scene.current;
    const from = current.ridge.length ? current.ridge : current.tear.ys;
    if (!opening) current.tear = makeTear(++current.seed);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(current.tear.ys);
      setMotion('idle');
      return;
    }

    const liftTime = opening ? 260 : 220;
    const duration = opening ? 1140 : 780;
    setMotion(opening ? 'drop' : 'lift');
    if (opening) draw(introYs(current.tear, 0), 0, true);
    const start = performance.now();
    const tick = (now: number) => {
      const progress = clamp01((now - start - liftTime) / duration);
      if (now - start >= liftTime) {
        draw(opening ? introYs(current.tear, progress) : morphYs(from, current.tear, progress), progress, opening);
      }
      if (progress < 1) animation.current = requestAnimationFrame(tick);
      else {
        animation.current = 0;
        setMotion('idle');
      }
    };
    animation.current = requestAnimationFrame(tick);
  }, [draw]);

  React.useEffect(() => {
    const host = band.current;
    if (!host) return;
    const resize = () => {
      const current = scene.current;
      current.width = host.clientWidth || view.width;
      current.height = host.clientHeight || view.height;
      svg.current?.setAttribute('viewBox', `0 0 ${current.width} ${current.height}`);
      draw(current.ridge.length ? current.ridge : current.tear.ys);
    };
    resize();
    const resizer = new ResizeObserver(resize);
    resizer.observe(host);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!animation.current) animate(true);
    }, { threshold: .35 });
    observer.observe(host);
    return () => {
      resizer.disconnect();
      observer.disconnect();
      cancelAnimationFrame(animation.current);
      animation.current = 0;
    };
  }, [animate, draw]);

  return (
    <footer className="tpf">
      <div className="tpf-upper">{sheet}</div>
      <div className="tpf-band" ref={band}>
        <svg className="tpf-tear" ref={svg} viewBox={`0 0 ${view.width} ${view.height}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={id + 'curl'} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#b0a1d0" />
              <stop offset=".55" stopColor="#e8e0f8" />
              <stop offset="1" stopColor="#ffffff" />
            </linearGradient>
          </defs>
          <path className="tpf-rim" ref={rimPath} d={sheetD(initialTear.ys, view.width, view.height)} />
          <path className="tpf-sheet" ref={sheetPath} d={sheetD(initialTear.ys, view.width, view.height, initialTear.rim)} />
          {initialTear.flaps.map((flap, index) => <path
            key={index}
            className="tpf-flap"
            ref={node => { flapPaths.current[index] = node; }}
            d={polyD(flapPoly(initialTear.ys, flap, view.width, view.height, 1))}
            fill={`url(#${id}curl)`}
          />)}
        </svg>
        <button className="tpf-pin" type="button" ref={pin} data-motion={motion}
          aria-label="Pull the pin and tear a new edge" onClick={() => animate(false)}>
          <span className="tpf-pin-shadow" />
          <span className="tpf-pin-draw"><Pin base={pinColor} id={id + 'pin'} /></span>
        </button>
      </div>
      <div className="tpf-lower">{paper}</div>
    </footer>
  );
}
