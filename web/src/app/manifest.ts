import type { MetadataRoute } from 'next';
import { SITE_META } from '@/config/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_META.name,
    short_name: SITE_META.name,
    description: SITE_META.shortDescription,
    start_url: '/',
    display: 'standalone',
    background_color: '#faf6ea',
    theme_color: '#231e26',
    icons: [
      { src: SITE_META.logo.pngPath, sizes: '192x192', type: 'image/png' },
      { src: SITE_META.logo.svgPath, sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
