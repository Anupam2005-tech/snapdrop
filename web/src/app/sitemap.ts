import type { MetadataRoute } from 'next';
import { SEARCH_ORIGIN } from '@/config/search';
import { PAGES, SITE_META } from '@/config/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const updated: Record<string, string> = {
    '/faq': SITE_META.lastUpdated.faq,
    '/privacy': SITE_META.lastUpdated.privacy,
    '/terms': SITE_META.lastUpdated.terms,
    '/changelog': SITE_META.lastUpdated.changelog,
  };
  return Object.keys(PAGES).map((path) => ({
    url: path === '/' ? SEARCH_ORIGIN : SEARCH_ORIGIN + path,
    ...(updated[path] ? { lastModified: updated[path] } : {}),
  }));
}
