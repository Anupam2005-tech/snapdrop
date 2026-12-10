import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-config';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-07T00:00:00.000Z');

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/journey', changeFrequency: 'monthly', priority: 0.9 },
    { path: '/features', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/install', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/docs/oauth', changeFrequency: 'monthly', priority: 0.85 },
    { path: '/roadmap', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/faq', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/report', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.6 },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.6 },
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: route.path === '/terms' ? new Date('2026-12-10T00:00:00.000Z') : lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
