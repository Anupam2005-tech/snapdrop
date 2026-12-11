import type { Metadata } from 'next';
import { PAGES, SITE_META, SITE_URL, type PagePath } from '@/config/site';

export function buildPageMetadata(path: PagePath): Metadata {
  const { title, description, image } = PAGES[path];
  const canonical = path === '/' ? SITE_URL : SITE_URL + path;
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
