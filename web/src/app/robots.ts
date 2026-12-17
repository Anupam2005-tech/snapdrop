import type { MetadataRoute } from 'next';
import { SEARCH_ORIGIN } from '@/config/search';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: '/api/' },
      {
        // The site owner can change which crawlers can read the public documentation.
        userAgent: [
          'Googlebot', 'bingbot', 'Google-InspectionTool', 'OAI-SearchBot', 'ChatGPT-User',
          'GPTBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot',
          'Google-Extended', 'Applebot-Extended',
        ],
        allow: '/',
        disallow: '/api/',
      },
    ],
    sitemap: `${SEARCH_ORIGIN}/sitemap.xml`,
    host: SEARCH_ORIGIN,
  };
}
