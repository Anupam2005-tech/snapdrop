import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SnapDrop — Screenshots to Google Drive',
    short_name: 'SnapDrop',
    description:
      'Capture your Chrome tab, save it directly to Google Drive, and copy the shareable link.',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf6ea',
    theme_color: '#231e26',
    icons: [
      {
        src: '/snapdrop-logo.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}

