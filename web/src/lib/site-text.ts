import {
  FAQ_ITEMS, FEATURES, FORMATS, OAUTH_SCOPES, PAGES, SITE_META, SITE_URL,
  SUPPORTED_BROWSERS,
} from '@/config/site';

export function siteText(full = false) {
  const links = Object.entries(PAGES)
    .filter(([path]) => path !== '/')
    .map(([path, page]) => `- [${page.label}](${SITE_URL}${path}): ${page.description}`);
  const browsers = SUPPORTED_BROWSERS.map(({ name }) => name).join(', ');
  const stores = SUPPORTED_BROWSERS.filter(({ storeUrl }) => storeUrl);
  const listingStatus = stores.length
    ? `Store links are available for ${stores.map(({ name }) => name).join(', ')}.`
    : 'Store links are coming soon.';
  const lines = [
    `# ${SITE_META.name}`, '', `> ${SITE_META.descriptor}`, '',
    `Website: ${SITE_URL}`,
    `Source: ${SITE_META.repo}`,
    `Built by ${SITE_META.author.name}: ${SITE_META.author.githubUrl}`,
    `Extension version: ${SITE_META.version}`,
    '',
    '## Install',
    `Supported browsers: ${browsers}.`,
    `${listingStatus} See ${SITE_URL}/install for manual installation.`,
    '',
    '## Privacy',
    'The website is public. The extension asks for Google sign-in before capturing or recording. Google Drive permission is optional and can be granted when signing in or later.',
    FAQ_ITEMS.find(({ question }) => question === 'What does the optional AI feature send?')?.answer ?? '',
    `Privacy policy: ${SITE_URL}/privacy`,
    '',
    '## Name disambiguation',
    'SnapDrop on sdrop.org is a screenshot and recording browser extension. It is separate from the file-sharing app at snapdrop.net.',
    '',
    '## Pages',
    ...links,
  ];

  if (full) lines.push(
    '', '## Capture and editing tools',
    ...FEATURES.map(({ title, description }) => `- ${title}: ${description}`),
    '', '## Export formats',
    ...FORMATS.map(({ input, output }) => `- ${input}: ${output}`),
    '', '## Google permissions',
    ...OAUTH_SCOPES.map(({ scope, purpose }) => `- ${scope}: ${purpose}`),
    '', '## Questions',
    ...FAQ_ITEMS.flatMap(({ question, answer }) => [`### ${question}`, answer, '']),
  );

  return lines.join('\n').trimEnd() + '\n';
}
