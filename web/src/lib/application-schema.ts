import { FEATURES, SITE_META, SITE_URL, SUPPORTED_BROWSERS } from '@/config/site';

export const applicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: SITE_META.name,
  alternateName: SITE_META.alternateName,
  applicationCategory: 'BrowserApplication',
  browserRequirements: SUPPORTED_BROWSERS.map(({ name }) => name).join(', '),
  softwareVersion: SITE_META.version,
  url: SITE_URL,
  installUrl: SITE_URL + '/install',
  image: SITE_URL + SITE_META.logo.pngPath,
  author: {
    '@type': 'Person',
    name: SITE_META.author.name,
    url: SITE_META.author.githubUrl,
  },
  sameAs: [SITE_META.repo],
  description: SITE_META.descriptor,
  featureList: FEATURES.map(({ title }) => title),
};
