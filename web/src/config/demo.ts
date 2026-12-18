import { ASSET_ORIGIN } from './assets';

export const SNAPDROP_DEMO = {
  path: `${ASSET_ORIGIN}/video/snapdrop-demo.mp4`,
  fallbackPath: '/media/snapdrop-demo.mp4',
  poster: '/previews/annotate.webp',
  title: 'See SnapDrop in action',
  description: 'A SnapDrop product demo of screen capture, annotations, voice notes, and Google Drive saving.',
} as const;
