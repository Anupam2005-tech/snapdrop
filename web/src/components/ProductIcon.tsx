const paths = {
  capture: 'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3m12-4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  annotate: 'm14 5 5 5M4 20l4-1 12-12-4-4L4 15zm0 0h16',
  voiceover: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6',
  'screen-recording': 'M3 5h18v12H3zm5 15h8m-4-3v3m2-9a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  drive: 'M3 6h7l2 2h9v11H3zm0 3h18',
  browsers: 'M3 4h18v16H3zm0 5h18M6 6.5h.01m3 0h.01',
  'ai-annotations': 'm12 2 2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4zm6 14 1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  trim: 'M3 7h18M3 17h18M7 4v16m10-16v16M5 4h4m6 0h4M5 20h4m6 0h4',
  key: 'M14 9a4 4 0 1 0-8 0 4 4 0 0 0 8 0Zm0 0h7v3m-3-3v2',
};

export type ProductIconName = keyof typeof paths;

export function ProductIcon({ name }: { name: ProductIconName }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d={paths[name]} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
