import { FEATURES, SITE_META, SITE_URL, SUPPORTED_BROWSERS } from '@/config/site';

const websiteId = SITE_URL + '#website';
const authorId = SITE_URL + '#anupam';
const applicationId = SITE_URL + '#snapdrop-extension';

export const authorSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': authorId,
  name: SITE_META.author.name,
  url: SITE_META.author.githubUrl,
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': websiteId,
  name: SITE_META.name,
  alternateName: new URL(SITE_URL).hostname,
  url: SITE_URL,
  description: SITE_META.descriptor,
  inLanguage: 'en-US',
  publisher: { '@id': authorId },
  mainEntity: { '@id': applicationId },
};

export const applicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': applicationId,
  name: SITE_META.name,
  alternateName: SITE_META.alternateName,
  applicationCategory: 'MultimediaApplication',
  softwareRequirements: SUPPORTED_BROWSERS.map(({ name }) => name).join(', '),
  softwareVersion: SITE_META.version,
  url: SITE_URL,
  installUrl: SITE_URL + '/install',
  image: SITE_URL + SITE_META.logo.pngPath,
  author: { '@id': authorId },
  isPartOf: { '@id': websiteId },
  sameAs: [...new Set([SITE_META.repo, ...SUPPORTED_BROWSERS.flatMap(({ storeUrl }) => storeUrl ? [storeUrl] : [])])],
  description: SITE_META.descriptor,
  featureList: FEATURES.map(({ title }) => title),
};
