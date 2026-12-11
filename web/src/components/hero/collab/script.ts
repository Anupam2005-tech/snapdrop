export type Point = readonly [number, number];
export type Tool = 'Move' | 'Frame' | 'Rectangle' | 'Ellipse' | 'Pen' | 'Text' | 'Comment';

export const tools = [
  ['Move', '↖'], ['Frame', '⌗'], ['Rectangle', '□'], ['Ellipse', '○'],
  ['Pen', '✎'], ['Text', 'T'], ['Comment', '◌'],
] as const;

const roles = [
  'Layout', 'Layout', 'Layout', 'Layout', 'Typography', 'Typography', 'Typography',
  'Shapes', 'Shapes', 'Shapes', 'Shapes', 'Annotation', 'Annotation', 'Annotation',
  'Media', 'Media', 'Polish', 'Polish', 'Comments', 'Comments',
];
const colors = [
  '#bd3b17', '#3c51aa', '#8431a5', '#9b4817', '#916800', '#08735c',
  '#086d78', '#00728e', '#245aca', '#6236cb', '#802fde', '#b22976',
  '#b63847', '#536d15', '#9a3c00', '#4147c4', '#107246', '#ad3074',
  '#00658d', '#284d9c',
];
export const actors = [
  'Mira', 'Kenji', 'Zoe', 'Ravi', 'Luna', 'Omar', 'Priya', 'Theo', 'Nia', 'Sasha',
  'Leo', 'Ines', 'Dev', 'Maya', 'Jonas', 'Anika', 'Cleo', 'Ben', 'Tara', 'Arjun',
].map((name, i) => ({
  id: i, name, color: colors[i], role: roles[i],
  home: [i % 2 === 0 ? 5 + (i % 3) * 5 : 82 + (i % 3) * 4, 7 + Math.floor(i / 2) * 8.6] as Point,
}));

export type Layer = {
  id: string; name: string; kind: string; t: number; actor: number; tool: Tool;
  from?: Point; box: readonly [number, number, number, number]; text?: string;
  fill?: string; duration?: number;
};

export const layers: Layer[] = [
  { id: 'frame', name: 'Landing frame', kind: 'frame', t: 1.55, actor: 0, tool: 'Frame', box: [13, 7, 74, 81] },
  { id: 'nav', name: 'Navigation', kind: 'nav', t: 2.15, actor: 1, tool: 'Frame', box: [16, 11, 68, 9] },
  { id: 'hero', name: 'Hero layout', kind: 'layout', t: 2.52, actor: 2, tool: 'Frame', box: [17, 23, 36, 44] },
  { id: 'bento', name: 'Feature grid', kind: 'layout', t: 2.86, actor: 3, tool: 'Frame', box: [17, 73, 66, 9] },
  { id: 'footer', name: 'Footer', kind: 'divider', t: 3.2, actor: 0, tool: 'Frame', box: [17, 85, 66, .4] },
  { id: 'brand', name: 'Wordmark', kind: 'brand', t: 3.55, actor: 4, tool: 'Text', box: [18, 13, 20, 5], text: 'SnapDrop' },
  { id: 'links', name: 'Navigation links', kind: 'links', t: 3.95, actor: 5, tool: 'Text', box: [50, 13, 32, 5], text: 'Features    Install    FAQ' },
  { id: 'headline', name: 'Headline', kind: 'headline', t: 4.18, actor: 6, tool: 'Text', duration: 2.1, box: [18, 28, 36, 27], text: 'Built for fast\nvisual handoffs.' },
  { id: 'cta', name: 'Install button', kind: 'cta', t: 5.87, actor: 3, tool: 'Text', box: [18, 60, 22, 7], text: 'Get SnapDrop ↗', fill: '#6c47ff' },
  { id: 'wash', name: 'Pastel gradient', kind: 'wash', t: 6.6, actor: 7, tool: 'Ellipse', box: [50, 23, 33, 46], fill: '#e9e2ff' },
  { id: 'chip', name: 'Browser badges', kind: 'chip', t: 7, actor: 8, tool: 'Rectangle', box: [18, 21, 27, 6], text: 'Chrome · Firefox' },
  { id: 'shape', name: 'Accent shape', kind: 'shape', t: 7.35, actor: 9, tool: 'Rectangle', box: [76, 24, 7, 10], fill: '#ffd7b3' },
  { id: 'cards', name: 'Feature cards', kind: 'cards', t: 8.1, actor: 10, tool: 'Rectangle', box: [18, 72, 64, 11], text: 'Capture|Annotate|Save to Drive' },
  { id: 'capture', name: 'Screenshot', kind: 'capture', t: 9, actor: 14, tool: 'Move', box: [53, 33, 27, 31] },
  { id: 'arrow', name: 'Arrow annotation', kind: 'arrow', t: 9.7, actor: 11, tool: 'Pen', box: [60, 41, 19, 12], duration: .95 },
  { id: 'note', name: 'Text annotation', kind: 'note', t: 10.4, actor: 12, tool: 'Text', box: [65, 37, 16, 7], text: 'text overlap' },
  { id: 'cover', name: 'Covered text', kind: 'cover', t: 11, actor: 13, tool: 'Rectangle', box: [56, 52, 15, 3.8], fill: '#0e0e12' },
  { id: 'voice', name: 'Voice note', kind: 'voice', t: 11.65, actor: 15, tool: 'Move', box: [56, 57, 21, 6] },
  { id: 'folder', name: 'Drive destination', kind: 'chip', t: 12.65, actor: 14, tool: 'Move', box: [56, 66, 25, 6], text: 'snapdrop/photos' },
  { id: 'toast', name: 'Drive confirmation', kind: 'toast', t: 13.25, actor: 15, tool: 'Move', box: [53, 74, 30, 9], text: 'Saved to Drive · Private' },
  { id: 'polish', name: 'Smart guides', kind: 'guides', t: 14.55, actor: 16, tool: 'Move', box: [16, 10, 68, 72], duration: 1.4 },
  { id: 'comment', name: 'Comment', kind: 'comment', t: 16.65, actor: 18, tool: 'Comment', box: [67, 20, 16, 9], text: 'ship it 🚀 · 1' },
];

export const chats = [
  { t: 3.85, actor: 4, text: 'kerning??' },
  { t: 7.15, actor: 9, text: 'that radius tho' },
  { t: 10.1, actor: 11, text: 'who moved my arrow' },
  { t: 12.8, actor: 14, text: '✨' },
  { t: 13.5, actor: 15, text: '👏' },
  { t: 15.15, actor: 17, text: 'more whitespace pls' },
  { t: 17.35, actor: 19, text: 'ok that’s clean' },
];
