import type { MetadataRoute } from 'next';
import { PAGES, SITE_META, SITE_URL } from '@/config/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const updated: Record<string, string> = {
    '/faq': SITE_META.lastUpdated.faq,
    '/privacy': SITE_META.lastUpdated.privacy,
    '/terms': SITE_META.lastUpdated.terms,
    '/changelog': SITE_META.lastUpdated.changelog,
  };
  return Object.keys(PAGES).map((path) => ({
    url: path === '/' ? SITE_URL : SITE_URL + path,
    ...(updated[path] ? { lastModified: updated[path] } : {}),
  }));
}
