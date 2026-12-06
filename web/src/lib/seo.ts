import type { Metadata } from 'next';
import { SITE_META, SITE_URL } from './site-config';

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: 'website' | 'article';
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  type = 'website',
  noIndex = false,
}: PageMetadataInput): Metadata {
  const canonicalPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${SITE_URL}${canonicalPath === '/' ? '' : canonicalPath}`;

  return {
    title,
    description,
    keywords: [
      'SnapDrop',
      'Chrome screenshot extension',
      'screenshot to Google Drive',
      'Google Drive screenshot uploader',
      'Manifest V3 extension',
      'WebP screenshot Chrome',
      ...keywords,
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          googleBot: { index: false, follow: false },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
    openGraph: {
      type,
      url: canonicalUrl,
      siteName: SITE_META.name,
      title: `${title} — ${SITE_META.name}`,
      description,
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} — ${SITE_META.name}`,
      description,
    },
  };
}

