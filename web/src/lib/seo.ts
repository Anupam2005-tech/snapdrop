import type { Metadata } from 'next';
import { SEARCH_ORIGIN } from '@/config/search';
import { PAGES, SITE_META, type PagePath } from '@/config/site';

export function buildPageMetadata(path: PagePath): Metadata {
  const { title, description, image } = PAGES[path];
  const canonical = path === '/' ? SEARCH_ORIGIN : SEARCH_ORIGIN + path;
  const fullTitle = path === '/' ? title : `${title} | ${SITE_META.name}`;
  const socialImage = {
    url: path === '/' ? '/opengraph-image' : '/og/' + image,
    width: 1200,
    height: 630,
    alt: fullTitle,
  };
  const modifiedTime = path === '/privacy' ? SITE_META.lastUpdated.privacy
    : path === '/terms' ? SITE_META.lastUpdated.terms : undefined;
  return {
    title: path === '/' ? { absolute: title } : title,
    description,
    robots: { index: true, follow: true, googleBot: { 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } },
    alternates: { canonical },
    openGraph: {
      ...(modifiedTime ? { type: 'article' as const, modifiedTime } : { type: 'website' as const }),
      url: canonical,
      siteName: SITE_META.name,
      title: fullTitle,
      description,
      locale: 'en_US',
      images: [socialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [socialImage],
    },
  };
}
