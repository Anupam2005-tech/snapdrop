import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: '/api/' },
      {
        // The site owner can change which crawlers can read the public documentation.
        userAgent: [
          'Googlebot', 'Google-InspectionTool', 'OAI-SearchBot', 'ChatGPT-User',
          'GPTBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot',
          'Google-Extended', 'Applebot-Extended',
        ],
        allow: '/',
        disallow: '/api/',
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
