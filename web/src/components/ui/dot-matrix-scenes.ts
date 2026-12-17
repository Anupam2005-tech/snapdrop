export const DOT_COLS = 48;
export const DOT_ROWS = 15;

export interface DotGridState {
  cols: number;
  rows: number;
  brightness: Float32Array;
  colors: (string | null)[];
}

export type DotScene = (elapsedSeconds: number, grid: DotGridState) => void;

/**
 * 5x7 bitmap font (5 columns wide, 7 rows tall, MSB = left).
 */
export const BITMAP_FONT_5X7: Record<string, readonly number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11100, 0b10010, 0b10001, 0b10001, 0b10001, 0b10010, 0b11100],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b10010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  '0': [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  '1': [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  '2': [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  '3': [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  '4': [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  '5': [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  '6': [0b01110, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b01110],
  '7': [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  '8': [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  '9': [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001, 0b01110],
  ':': [0b00000, 0b00100, 0b00100, 0b00000, 0b00100, 0b00100, 0b00000],
  '%': [0b11001, 0b11010, 0b00010, 0b00100, 0b01000, 0b01011, 0b10011],
  ' ': [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00000],
};

function setDot(grid: DotGridState, x: number, y: number, val: number, color: string | null = null) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (rx < 0 || rx >= grid.cols || ry < 0 || ry >= grid.rows) return;
  const idx = ry * grid.cols + rx;
  if (val > grid.brightness[idx]) grid.brightness[idx] = Math.min(1, val);
  if (color) grid.colors[idx] = color;
}

export function drawBitmapText(
  grid: DotGridState,
  text: string,
  startX: number,
  startY: number,
  brightness = 1,
  color: string | null = null,
) {
  const upper = text.toUpperCase();
  let cursorX = startX;
  for (let i = 0; i < upper.length; i++) {
    const glyph = BITMAP_FONT_5X7[upper[i]] ?? BITMAP_FONT_5X7[' '];
    for (let r = 0; r < 7; r++) {
      const rowBits = glyph[r];
      for (let c = 0; c < 5; c++) {
        if ((rowBits >> (4 - c)) & 1) {
          setDot(grid, cursorX + c, startY + r, brightness, color);
        }
      }
    }
    cursorX += 6;
  }
}

function hash1d(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function valueNoise1d(t: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return hash1d(i) * (1 - u) + hash1d(i + 1) * u;
}

function drawLinePoints(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  const pts: [number, number][] = [];
  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    pts.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t)]);
  }
  return pts;
}

/**
 * Scene 1: "Mark it up"
 * Cursor dot draws an arrow stroke-by-stroke, then traces and fills a redaction rectangle.
 * Holds 1s, then clears with a left-to-right wipe and repeats.
 */
export const markupScene: DotScene = (elapsedSeconds, grid) => {
  const cycle = 6.2;
  const t = elapsedSeconds % cycle;

  const arrowPts = [
    ...drawLinePoints(5, 11, 18, 3),
    ...drawLinePoints(18, 3, 13, 3),
    ...drawLinePoints(18, 3, 18, 7),
  ];

  const rectOutline = [
    ...drawLinePoints(25, 3, 42, 3),
    ...drawLinePoints(42, 3, 42, 11),
    ...drawLinePoints(42, 11, 25, 11),
    ...drawLinePoints(25, 11, 25, 3),
  ];

  const wipeCol = t >= 5.3 ? Math.floor(((t - 5.3) / 0.9) * (grid.cols + 4)) : -1;

  // Arrow phase: 0..1.8s
  const arrowCount = t < 1.8 ? Math.floor((t / 1.8) * arrowPts.length) : arrowPts.length;
  for (let i = 0; i < arrowCount; i++) {
    const [x, y] = arrowPts[i];
    if (x >= wipeCol) setDot(grid, x, y, 0.95);
  }

  // Rectangle outline phase: 1.8..3.4s
  if (t >= 1.8) {
    const rectCount = t < 3.4 ? Math.floor(((t - 1.8) / 1.6) * rectOutline.length) : rectOutline.length;
    for (let i = 0; i < rectCount; i++) {
      const [x, y] = rectOutline[i];
      if (x >= wipeCol) setDot(grid, x, y, 0.95);
    }
  }

  // Fill redaction block: 3.4..4.3s
  if (t >= 3.4) {
    const fillProg = Math.min(1, (t - 3.4) / 0.9);
    const maxFillX = 26 + Math.floor(fillProg * 16);
    for (let x = 26; x <= maxFillX && x <= 41; x++) {
      if (x < wipeCol) continue;
      for (let y = 4; y <= 10; y++) {
        setDot(grid, x, y, 0.85);
      }
    }
  }

  // Wipe bar highlight
  if (wipeCol >= 0 && wipeCol < grid.cols) {
    for (let y = 1; y < grid.rows - 1; y++) {
      setDot(grid, wipeCol, y, 1);
    }
  }

  // Active cursor dot while drawing
  if (t < 1.8 && arrowCount > 0) {
    const [cx, cy] = arrowPts[Math.min(arrowPts.length - 1, arrowCount - 1)];
    setDot(grid, cx, cy, 1);
  } else if (t >= 1.8 && t < 3.4 && rectOutline.length > 0) {
    const idx = Math.min(rectOutline.length - 1, Math.floor(((t - 1.8) / 1.6) * rectOutline.length));
    const [cx, cy] = rectOutline[idx];
    setDot(grid, cx, cy, 1);
  }
};

/**
 * Scene 2: "Say it out loud"
 * Live voice waveform mirrored around the middle row, scrolling right-to-left every ~60ms.
 */
export const voiceWaveformScene: DotScene = (elapsedSeconds, grid) => {
  const { cols, rows, brightness } = grid;
  const midRow = Math.floor(rows / 2);
  const stepDuration = 0.06;
  const headColumn = Math.floor(elapsedSeconds / stepDuration);

  for (let x = 0; x < cols; x++) {
    const sampleIdx = headColumn - (cols - 1 - x);
    if (sampleIdx < 0) {
      brightness[midRow * cols + x] = 0.25;
      continue;
    }

    const t = sampleIdx * stepDuration;
    const phraseCycle = valueNoise1d(t * 0.85);
    const pauseGate = phraseCycle < 0.26 ? 0.08 : Math.min(1, (phraseCycle - 0.26) * 2.1);

    const syllable = 0.35 + 0.65 * valueNoise1d(sampleIdx * 0.38);
    const micro = 0.55 + 0.45 * hash1d(sampleIdx * 1.73);
    const level = Math.min(1, pauseGate * syllable * micro * 1.15);

    const halfHeight = Math.round(level * midRow);
    for (let r = 0; r < rows; r++) {
      const dist = Math.abs(r - midRow);
      if (dist <= halfHeight) {
        const intensity = dist === halfHeight && level < 0.85 ? 0.72 : 1;
        brightness[r * cols + x] = intensity;
      }
    }
  }
};

/**
 * Scene 3: "Record, then refine"
 * Blinking red REC dot + MM:SS bitmap timer counting real seconds + live level meter underneath.
 */
export const recordScene: DotScene = (elapsedSeconds, grid) => {
  const totalSec = Math.floor(elapsedSeconds);
  const mm = String(Math.floor(totalSec / 60) % 100).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const timerStr = `${mm}:${ss}`;

  // Blinking red REC dot at (4..5, 3..4)
  const blink = Math.floor(elapsedSeconds * 2) % 2 === 0 ? 1 : 0.14;
  for (let r = 3; r <= 5; r++) {
    for (let c = 4; c <= 6; c++) {
      setDot(grid, c, r, blink, '#ff4d4d');
    }
  }

  // MM:SS timer in bitmap font
  drawBitmapText(grid, timerStr, 13, 1, 1);

  // Live level meter underneath (rows 11..12, cols 4..43)
  const meterCols = 40;
  const level = Math.min(
    1,
    0.2 + 0.8 * valueNoise1d(elapsedSeconds * 4.5) * (0.5 + 0.5 * hash1d(Math.floor(elapsedSeconds * 12))),
  );
  const litMeter = Math.round(level * meterCols);
  for (let i = 0; i < meterCols; i++) {
    const x = 4 + i;
    const isLit = i < litMeter;
    const isPeak = i === Math.min(meterCols - 1, litMeter + 2);
    const val = isLit ? 0.92 : isPeak ? 0.6 : 0.14;
    const color = i > 32 && isLit ? '#ff4d4d' : null;
    setDot(grid, x, 11, val, color);
    setDot(grid, x, 12, val, color);
  }
};

/**
 * Scene 4: "Saved to your Drive"
 * Upload arrow moves upward, progress bar fills 0%..100%, morphs into a checkmark, holds 1.5s, repeats.
 */
export const driveScene: DotScene = (elapsedSeconds, grid) => {
  const cycle = 5.5;
  const t = elapsedSeconds % cycle;

  if (t < 3.0) {
    const pct = Math.min(100, Math.round((t / 3.0) * 100));
    // Animated upward upload arrow on left (cols 4..12)
    const offset = Math.floor((t * 9) % 10);
    const ay = 11 - offset;
    const arrowPts: [number, number][] = [
      [8, ay],
      [7, ay + 1],
      [9, ay + 1],
      [6, ay + 2],
      [10, ay + 2],
      [8, ay + 2],
      [8, ay + 3],
      [8, ay + 4],
      [8, ay + 5],
    ];
    for (const [x, y] of arrowPts) {
      if (y >= 1 && y <= 11) setDot(grid, x, y, 0.95);
    }
    // Base tray
    for (let x = 5; x <= 11; x++) setDot(grid, x, 13, 0.7);

    // Percentage text in bitmap font
    drawBitmapText(grid, `${pct}%`, 18, 1, 1);

    // Progress bar (cols 18..43, rows 10..12)
    const barW = 26;
    const filled = Math.round((pct / 100) * barW);
    for (let i = 0; i < barW; i++) {
      const val = i < filled ? 1 : 0.16;
      setDot(grid, 18 + i, 10, val);
      setDot(grid, 18 + i, 11, val);
    }
  } else {
    // Checkmark + 100% hold for 1.5s+
    const checkPts = [
      ...drawLinePoints(17, 8, 22, 12),
      ...drawLinePoints(22, 12, 31, 3),
    ];
    for (const [x, y] of checkPts) {
      setDot(grid, x, y, 1);
      setDot(grid, x + 1, y, 0.85);
    }
  }
};

const BROWSER_WORDS = ['CHROME', 'EDGE', 'BRAVE', 'OPERA', 'ULAA', 'FIREFOX'] as const;

function renderWordToMask(word: string, cols: number, rows: number): Uint8Array {
  const mask = new Uint8Array(cols * rows);
  const w = word.length * 6 - 1;
  const startX = Math.floor((cols - w) / 2);
  const startY = 4;
  for (let i = 0; i < word.length; i++) {
    const glyph = BITMAP_FONT_5X7[word[i]] ?? BITMAP_FONT_5X7[' '];
    for (let r = 0; r < 7; r++) {
      const y = startY + r;
      if (y < 0 || y >= rows) continue;
      for (let c = 0; c < 5; c++) {
        const x = startX + i * 6 + c;
        if (x >= 0 && x < cols && ((glyph[r] >> (4 - c)) & 1)) {
          mask[y * cols + x] = 1;
        }
      }
    }
  }
  return mask;
}

/**
 * Scene 5: "Works where you work"
 * Browser names cycle CHROME, EDGE, BRAVE, OPERA, ULAA, FIREFOX with dots dissolving every 1.8s.
 */
export const browsersScene: DotScene = (elapsedSeconds, grid) => {
  const period = 1.8;
  const slot = Math.floor(elapsedSeconds / period);
  const phase = elapsedSeconds - slot * period;
  const currentWord = BROWSER_WORDS[slot % BROWSER_WORDS.length];
  const nextWord = BROWSER_WORDS[(slot + 1) % BROWSER_WORDS.length];

  const maskA = renderWordToMask(currentWord, grid.cols, grid.rows);
  const dissolveStart = 1.35;

  if (phase <= dissolveStart) {
    for (let i = 0; i < maskA.length; i++) {
      if (maskA[i]) grid.brightness[i] = 1;
    }
    return;
  }

  const maskB = renderWordToMask(nextWord, grid.cols, grid.rows);
  const p = (phase - dissolveStart) / (period - dissolveStart);
  for (let i = 0; i < maskA.length; i++) {
    const threshold = hash1d(i * 3.17 + slot * 59.3);
    const showB = p > threshold;
    if (showB ? maskB[i] : maskA[i]) {
      grid.brightness[i] = 1;
    }
  }
};

/**
 * Scene 6: "Get text annotation suggestions"
 * Dim dot sketch of a browser window, scan line sweeps down, region lights up, then ERROR types in.
 */
export const aiSuggestScene: DotScene = (elapsedSeconds, grid) => {
  const cycle = 5.5;
  const t = elapsedSeconds % cycle;

  // Browser window outline (x: 2..16, y: 1..13)
  for (let x = 2; x <= 16; x++) {
    setDot(grid, x, 1, 0.28);
    setDot(grid, x, 3, 0.22);
    setDot(grid, x, 13, 0.28);
  }
  for (let y = 1; y <= 13; y++) {
    setDot(grid, 2, y, 0.28);
    setDot(grid, 16, y, 0.28);
  }

  // Scan line sweeping down: 0..1.8s
  if (t < 1.8) {
    const scanY = 2 + Math.floor((t / 1.8) * 11);
    for (let x = 3; x <= 15; x++) {
      setDot(grid, x, scanY, 1);
    }
  }

  // Region lights up inside window: 1.8s+
  if (t >= 1.8) {
    for (let x = 5; x <= 13; x++) {
      for (let y = 6; y <= 10; y++) {
        const isBorder = x === 5 || x === 13 || y === 6 || y === 10;
        setDot(grid, x, y, isBorder ? 1 : 0.45);
      }
    }
  }

  // ERROR types letter by letter beside it: 2.3..4.0s
  if (t >= 2.3) {
    const word = 'ERROR';
    const chars = Math.min(word.length, Math.floor(((t - 2.3) / 1.5) * word.length) + 1);
    drawBitmapText(grid, word.slice(0, chars), 19, 4, 1);
  }
};
