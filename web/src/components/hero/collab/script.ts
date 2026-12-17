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
  { id: 'capture', name: 'Screenshot', kind: 'capture', t: 0, actor: 14, tool: 'Move', box: [10, 15, 80, 72] },
  { id: 'arrow', name: 'Arrow annotation', kind: 'arrow', t: 2.4, actor: 11, tool: 'Pen', box: [53, 43, 22, 14], duration: 1.1 },
  { id: 'note', name: 'Text annotation', kind: 'note', t: 4, actor: 12, tool: 'Text', box: [43, 37, 25, 7], text: 'Payment fails here', duration: 1.1 },
  { id: 'voice', name: 'Voice note', kind: 'voice', t: 6.1, actor: 15, tool: 'Move', box: [27, 5, 46, 7] },
  { id: 'folder', name: 'Drive destination', kind: 'chip', t: 8.3, actor: 14, tool: 'Move', box: [59, 73, 26, 10], text: 'Save to Drive' },
  { id: 'toast', name: 'Drive confirmation', kind: 'toast', t: 10.5, actor: 15, tool: 'Move', box: [52, 73, 33, 10], text: 'Link copied · Google Drive' },
];
