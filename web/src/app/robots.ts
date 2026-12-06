import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/_next/', '/api/'],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
      },
      {
        userAgent: 'GPTBot',
        allow: ['/', '/llms.txt'],
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: ['/', '/llms.txt'],
      },
      {
        userAgent: 'ClaudeBot',
        allow: ['/', '/llms.txt'],
      },
      {
        userAgent: 'PerplexityBot',
        allow: ['/', '/llms.txt'],
      },
      {
        userAgent: 'Google-Extended',
        allow: '/',
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}

