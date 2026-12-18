import { SEARCH_ORIGIN } from '@/config/search';
import { FAQ_ITEMS, FEATURES, PAGES, SITE_META, SUPPORTED_BROWSERS, releaseArchive, type PagePath } from '@/config/site';

type Reference = { '@id': string };
type DemoVideo = { path: string; poster: string; title: string; description: string; available: boolean; uploadDate?: string };
type Node<Type extends string> = Reference & { '@type': Type };
type NamedNode<Type extends string> = Node<Type> & { name: string; url: string };
type Breadcrumb = { label: string; href: PagePath };
type Question = {
  '@type': 'Question';
  name: string;
  acceptedAnswer: { '@type': 'Answer'; text: string };
};
type SchemaNode =
  | (NamedNode<'Person'> & { sameAs: string[] })
  | (NamedNode<'Organization'> & { logo: string; sameAs: string[]; founder: Reference })
  | (NamedNode<'WebSite'> & { alternateName: string; inLanguage: string; publisher: Reference })
  | (NamedNode<'WebPage' | 'FAQPage'> & {
      description: string; isPartOf: Reference; inLanguage: string; breadcrumb?: Reference;
      dateModified?: string; mainEntity?: Reference | Question[]; video?: Reference;
    })
  | (NamedNode<'SoftwareApplication'> & {
      applicationCategory: string; operatingSystem: string; softwareRequirements: string;
      softwareVersion: string; description: string; featureList: string[]; screenshot: string[];
      installUrl: string; downloadUrl?: string[]; publisher: Reference; author: Reference; sameAs?: string[];
    })
  | (Node<'BreadcrumbList'> & { itemListElement: {
      '@type': 'ListItem'; position: number; name: string; item: string;
    }[] })
  | (Node<'VideoObject'> & { name: string; description: string; thumbnailUrl: string; uploadDate: string; contentUrl: string })
  | (Node<'Article'> & {
      headline: string; description: string; inLanguage: string;
      author: Reference; publisher: Reference; mainEntityOfPage: Reference;
    });

const websiteId = SEARCH_ORIGIN + '#website';
const organizationId = SEARCH_ORIGIN + '#organization';
const authorId = SEARCH_ORIGIN + '#anupam';
const applicationId = SEARCH_ORIGIN + '#snapdrop-extension';
const reference = (id: string): Reference => ({ '@id': id });
const canonical = (href: PagePath) => SEARCH_ORIGIN + (href === '/' ? '' : href);

export function buildPageGraph(path: PagePath, breadcrumbs: Breadcrumb[] = [], demo?: DemoVideo) {
  const url = canonical(path);
  const pageId = url + '#webpage';
  const videoId = url + '#demo-video';
  const includeVideo = path === '/' && demo?.available && demo.uploadDate;
  const storeLinks = [...new Set(SUPPORTED_BROWSERS.flatMap(({ storeUrl }) => storeUrl ? [storeUrl] : []))];
  const nodes: SchemaNode[] = [
    {
      '@type': 'Organization', '@id': organizationId,
      name: SITE_META.name, url: SEARCH_ORIGIN, logo: SEARCH_ORIGIN + SITE_META.logo.pngPath,
      founder: reference(authorId), sameAs: [SITE_META.repo, ...storeLinks],
    },
    {
      '@type': 'WebSite', '@id': websiteId,
      name: SITE_META.name, alternateName: 'sdrop.org', url: SEARCH_ORIGIN,
      inLanguage: 'en-US', publisher: reference(organizationId),
    },
    {
      '@type': 'Person', '@id': authorId,
      name: SITE_META.author.name, url: SITE_META.author.githubUrl, sameAs: [SITE_META.author.githubUrl],
    },
  ];

  const modified = path === '/privacy' ? SITE_META.lastUpdated.privacy
    : path === '/terms' ? SITE_META.lastUpdated.terms
    : path === '/changelog' ? SITE_META.lastUpdated.changelog : undefined;

  nodes.push({
    '@type': path === '/faq' ? 'FAQPage' : 'WebPage', '@id': pageId,
    name: PAGES[path].title, description: PAGES[path].description, url,
    isPartOf: reference(websiteId), inLanguage: 'en-US',
    ...(modified ? { dateModified: modified } : {}),
    ...(breadcrumbs.length ? { breadcrumb: reference(url + '#breadcrumb') } : {}),
    ...(path === '/' ? { mainEntity: reference(applicationId) } : {}),
    ...(includeVideo ? { video: reference(videoId) } : {}),
    ...(path === '/journey' ? { mainEntity: reference(url + '#article') } : {}),
    ...(path === '/faq' ? {
      mainEntity: FAQ_ITEMS.map(item => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer + ('link' in item && item.link ? ' ' + item.link.label + '.' : ''),
        },
      })),
    } : {}),
  });

  if (breadcrumbs.length) nodes.push({
    '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
    itemListElement: breadcrumbs.map(({ href, label }, index) => ({
      '@type': 'ListItem', position: index + 1, name: label, item: canonical(href),
    })),
  });

  if (path === '/') {
    const archives = [
      releaseArchive(process.env.CHROMIUM_RELEASE_URL, 'chromium'),
      releaseArchive(process.env.FIREFOX_RELEASE_URL, 'firefox'),
    ].filter((link): link is string => Boolean(link));
    nodes.push({
      '@type': 'SoftwareApplication', '@id': applicationId,
      name: SITE_META.name, url, applicationCategory: 'BrowserApplication',
      operatingSystem: 'Windows, macOS, Linux', description: SITE_META.descriptor,
      softwareRequirements: SUPPORTED_BROWSERS.map(({ name }) => name).join(', '),
      softwareVersion: SITE_META.version,
      featureList: FEATURES.map(({ title }) => title),
      screenshot: ['capture', 'annotate', 'drive'].map(name => SEARCH_ORIGIN + `/previews/${name}.webp`),
      installUrl: canonical('/install'),
      ...(archives.length ? { downloadUrl: archives } : {}),
      ...(storeLinks.length ? { sameAs: storeLinks } : {}),
      publisher: reference(organizationId), author: reference(authorId),
    });
  }

  if (includeVideo && demo?.uploadDate) nodes.push({
    '@type': 'VideoObject', '@id': videoId,
    name: demo.title, description: demo.description, uploadDate: demo.uploadDate,
    thumbnailUrl: SEARCH_ORIGIN + demo.poster, contentUrl: new URL(demo.path, SEARCH_ORIGIN).href,
  });

  if (path === '/journey') nodes.push({
    '@type': 'Article', '@id': url + '#article',
    headline: 'From one shortcut to five browsers.', description: PAGES[path].description,
    inLanguage: 'en-US', author: reference(authorId), publisher: reference(organizationId),
    mainEntityOfPage: reference(pageId),
  });

  return { '@context': 'https://schema.org', '@graph': nodes };
}
