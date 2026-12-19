export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://sdrop.org';

export const SITE_META = {
  name: 'SnapDrop',
  alternateName: ['SnapDrop screenshot extension', 'SnapDrop for Google Drive'] as string[],
  tagline: 'Screenshots that explain themselves.',
  descriptor:
    'SnapDrop is a browser extension for screenshots and screen recording. Capture your screen, add annotations and voice notes, then download your work or save it privately to Google Drive.',
  homeTitle: 'SnapDrop – Screenshot & Screen Recorder Extension',
  titleTemplate: '%s | SnapDrop',
  homeDescription:
    'Capture and annotate screenshots and recordings with the SnapDrop browser extension. Add voice notes and save privately to Google Drive or download.',
  shortDescription:
    'Capture, annotate, and add a voice note to screenshots and screen recordings, then save privately to Google Drive.',
  author: {
    name: 'Anupam',
    githubUrl: 'https://github.com/Anupam2005-tech',
  },
  repo: 'https://github.com/Anupam2005-tech/snapdrop',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || '',
  lastUpdated: {
    privacy: '2026-12-19',
    privacyDisplay: 'December 19, 2026',
    faq: '2026-12-16',
    terms: '2026-12-19',
    termsDisplay: 'December 19, 2026',
    changelog: '2026-12-19',
  },
  version: process.env.NEXT_PUBLIC_APP_VERSION!,
  defaultFolder: 'snapdrop/photos',
  logo: {
    svgPath: '/icon.svg',
    pngPath: '/snapdrop-logo.png',
    alt: 'SnapDrop logo',
  },
} as const;

export interface NavItem {
  label: string;
  href: string;
}

export const NAV_LINKS: NavItem[] = [
  { label: 'Features', href: '/features' },
  { label: 'Our Journey', href: '/journey' },
  { label: 'Roadmap', href: '/roadmap' },
  { label: 'FAQ', href: '/faq' },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Features', href: '/features' },
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'Roadmap', href: '/roadmap' },
      { label: 'Changelog', href: '/changelog' },
      { label: 'Our Journey', href: '/journey' },
    ],
  },
  {
    title: 'Setup',
    links: [
      { label: 'Install', href: '/install' },
      { label: 'Supported browsers', href: '/install#browsers' },
      { label: 'Google Drive OAuth', href: '/docs/oauth' },
      { label: 'Keyboard shortcuts', href: '/features#shortcuts' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'FAQ', href: '/faq' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Security', href: '/privacy#security' },
      { label: 'GitHub', href: SITE_META.repo, external: true },
      { label: 'Report a bug', href: '/report' },
    ],
  },
] as const;

export interface BrowserEntry {
  installName: string;
  name: string;
  where: string;
  storeUrl: string | null;
  packageType: 'chromium' | 'firefox';
  tone: 'white' | 'lilac' | 'lime';
}

function storeListing(url: string | undefined, host: string) {
  if (!url) return null;
  try {
    const listing = new URL(url);
    return listing.origin === `https://${host}` && listing.pathname !== '/' ? listing.href : null;
  } catch {
    return null;
  }
}

const chromeStoreUrl = storeListing(process.env.CHROME_STORE_URL, 'chromewebstore.google.com')
  ?? 'https://chromewebstore.google.com/detail/snapdrop/fkedghbhemhmiejepkmgmokocaniolbf';

export const SUPPORTED_BROWSERS: BrowserEntry[] = [
  {
    name: 'Google Chrome',
    installName: 'Chrome',
    where: 'chrome://extensions',
    storeUrl: chromeStoreUrl,
    packageType: 'chromium',
    tone: 'white',
  },
  {
    name: 'Microsoft Edge',
    installName: 'Edge',
    where: 'edge://extensions',
    storeUrl: storeListing(process.env.EDGE_STORE_URL, 'microsoftedge.microsoft.com'),
    packageType: 'chromium',
    tone: 'lilac',
  },
  {
    name: 'Brave',
    installName: 'Brave',
    where: 'brave://extensions',
    storeUrl: storeListing(process.env.BRAVE_STORE_URL, 'chromewebstore.google.com') ?? chromeStoreUrl,
    packageType: 'chromium',
    tone: 'lime',
  },
  {
    name: 'Ulaa',
    installName: 'Ulaa',
    where: 'ulaa://extensions',
    storeUrl: storeListing(process.env.ULAA_STORE_URL, 'chromewebstore.google.com') ?? chromeStoreUrl,
    packageType: 'chromium',
    tone: 'lilac',
  },
  {
    name: 'Firefox 140+',
    installName: 'Firefox',
    where: 'about:debugging',
    storeUrl: storeListing(process.env.FIREFOX_STORE_URL, 'addons.mozilla.org')
      ?? 'https://addons.mozilla.org/en-US/firefox/addon/snapdrop/',
    packageType: 'firefox',
    tone: 'lime',
  },
];

export function archiveName(type: BrowserEntry['packageType']) {
  return `${SITE_META.name}-${SITE_META.version}-${type}.zip`;
}

export function releaseArchive(url: string | undefined, type: BrowserEntry['packageType']) {
  const releases = `${SITE_META.repo}/releases/download/`;
  if (!url?.startsWith(releases)) return null;
  const path = url.slice(releases.length).split('/');
  return path.length === 2 && path[0] && path[1] === archiveName(type) ? url : null;
}

export const OAUTH_SCOPES = [
  {
    scope: 'openid',
    whenRequested: 'When you sign in to SnapDrop inside the extension popup',
    purpose:
      'Verifies your Google identity token and reads your unique Google account identifier so SnapDrop can maintain your extension session and daily AI limits.',
  },
  {
    scope: 'https://www.googleapis.com/auth/drive.file',
    whenRequested: 'When you opt in during sign-in or connect Drive later',
    purpose:
      'Allows SnapDrop to create destination folders, check folder sharing settings, upload the file you save, and enable link sharing only if you check the sharing option. SnapDrop can only access files and folders it creates or that you select with Google Picker.',
  },
] as const;

export const SHORTCUTS = [
  {
    os: 'Windows & Linux',
    shortcut: 'Ctrl + Shift + S',
    notes: 'Rebind in your browser extension shortcuts page. Note: conflicts with Firefox built-in Screenshots by default.',
  },
  {
    os: 'macOS',
    shortcut: 'Cmd + Shift + S',
    notes: 'Rebind in your browser extension shortcuts page if another tool uses this combination.',
  },
] as const;

export const FORMATS = [
  {
    input: 'Screenshot (no voice note)',
    output: 'WebP (default), PNG, or JPEG',
    notes: 'Converted in your browser before download or Drive upload.',
  },
  {
    input: 'Screenshot + mic voice note',
    output: 'Single WebM file (video + audio)',
    notes: 'Your annotated image and voice note are combined in your browser into one file.',
  },
  {
    input: 'Screen recording (tab, window, or screen)',
    output: 'Single WebM file (plus optional PNG frame)',
    notes: 'Combines video, optional microphone audio, crops, and annotations into one WebM.',
  },
] as const;

export const LIMITS = [
  { item: 'Pen, brush, and arrow stroke width', limit: '1 px to 28 px (default 4 px)' },
  { item: 'Annotation text size', limit: '12 px to 72 px (default 24 px)' },
  { item: 'Annotation text length', limit: 'Up to 200 characters per label' },
  { item: 'Local capture history', limit: 'Last 10 uploads stored in browser storage' },
  { item: 'Website bug report length', limit: 'Up to 6,000 characters' },
] as const;

export const FEATURES = [
  {
    id: 'capture',
    badge: '01 / ANNOTATE',
    title: 'Mark it up',
    description:
      'Crop screenshots, draw, add arrows and text, and cover sensitive information. Undo and redo edits in the editor.',
    tone: 'white' as const,
  },
  {
    id: 'voiceover',
    badge: '02 / VOICE NOTE',
    title: 'Say it out loud',
    description:
      "Add a microphone voice note to a screenshot or recording and export the result as one WebM file.",
    tone: 'lilac' as const,
  },
  {
    id: 'screen-recording',
    badge: '03 / RECORD',
    title: 'Record, then refine',
    description:
      'Record a tab, window or screen with optional mic. Pause, crop, annotate and grab still frames.',
    tone: 'lime' as const,
  },
  {
    id: 'drive',
    badge: '04 / GOOGLE DRIVE',
    title: 'Saved to your Drive',
    description:
      'Save in nested folders like Work/QA/2026. SnapDrop checks folder access for private saves, and link sharing is optional.',
    tone: 'white' as const,
  },
  {
    id: 'browsers',
    badge: '05 / BROWSERS',
    title: 'Works where you work',
    description: 'Chrome, Edge, Brave, Ulaa and Firefox 140+.',
    tone: 'lilac' as const,
  },
  {
    id: 'ai-annotations',
    badge: '06 / BETA',
    title: 'Get text annotation suggestions',
    description:
      'Opt in to get editable text annotations for visible software issues in screenshots or sampled recording frames.',
    tone: 'lime' as const,
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Capture or record',
    detail: 'Open SnapDrop and capture your active tab or record a tab, window, or screen.',
  },
  {
    step: '02',
    title: 'Mark up and narrate',
    detail: 'Crop, draw arrows, place text, redact sensitive areas, and record a quick voice note.',
  },
  {
    step: '03',
    title: 'One file',
    detail: 'Your capture, annotations, and optional voice note are bundled in your browser into one file.',
  },
  {
    step: '04',
    title: 'Download or save to Drive',
    detail: 'Save locally to your computer or upload privately to Google Drive with a copyable link.',
  },
];

export const JOURNEY_MILESTONES = [
  {
    era: 'Chapter 01 · The friction',
    title: 'I was tired of messy Downloads folders.',
    story:
      'I built SnapDrop from a simple annoyance: taking a quick screenshot during QA or code reviews left dozens of unnamed files on my desktop. One shortcut should capture the tab, put it in an organized Google Drive folder, and place the link on my clipboard.',
    tone: 'white' as const,
  },
  {
    era: 'Chapter 02 · In-page annotation canvas',
    title: 'Mark up and redact before uploading.',
    story:
      'I needed to crop out personal emails, draw an arrow to the exact button, and add notes before saving. So I built an in-page annotation canvas with adjustable brush and text sizes, undo/redo, and private-by-default Drive uploads.',
    tone: 'lilac' as const,
  },
  {
    era: 'Chapter 03 · Voice notes and five browsers',
    title: 'Explain what happened and ship across browsers.',
    story:
      'Screenshots alone often miss context, so I added screen recording, overlay annotations on video, and microphone voice notes embedded into a single file. Then I added multi-browser packaging for Chrome, Edge, Brave, Ulaa, and Firefox 140+.',
    tone: 'lime' as const,
  },
];

export type RoadmapStatus = 'shipped' | 'beta' | 'planned';

export const ROADMAP_ITEMS: Array<{
  id: string;
  status: RoadmapStatus;
  badgeLabel: string;
  title: string;
  summary: string;
  bullets: string[];
}> = [
  {
    id: 'markup',
    status: 'shipped',
    badgeLabel: 'Shipped',
    title: 'Mark it up',
    summary:
      'Crop evidence, draw arrows, size brushes and text, cover sensitive details, and embed mic voice notes.',
    bullets: [
      'Adjustable brush stroke (1–28 px) and annotation text (12–72 px)',
      'Crop, arrow, freehand draw, and opaque cover redaction',
      'Voice notes bundled with your screenshot into one WebM file',
    ],
  },
  {
    id: 'record',
    status: 'shipped',
    badgeLabel: 'Shipped',
    title: 'Record',
    summary:
      'Record your screen with optional mic, annotate over the clip, grab still PNG frames, and save as one WebM.',
    bullets: [
      'Tab, window, or full-screen recording with pause and resume',
      'Overlay annotations and post-recording voice note embedding',
    ],
  },
  {
    id: 'write',
    status: 'shipped',
    badgeLabel: 'Shipped',
    title: 'Write it up',
    summary:
      'Send bug reports privately from the site, and try optional text-based AI suggestions inside the editor.',
    bullets: [
      'Public bug report submission form on sdrop.org/report',
      'Optional opt-in AI text annotation suggestions (no image/video generation)',
      'Planned: attach captured frames directly to structured report templates',
    ],
  },
  {
    id: 'clip-trim',
    status: 'planned',
    badgeLabel: 'Planned',
    title: 'Trim recordings',
    summary: 'Timeline trimming would let you remove unwanted time before exporting a recording.',
    bullets: ['This feature is planned.'],
  },
];

// Dates reflect repository changes. Store release dates require publisher confirmation.
export const CHANGELOG_ENTRIES = [
  {
    version: '1.4.8',
    date: '2026-12-19',
    title: 'Area capture, shapes, and shortcuts',
    commit: undefined,
    highlights: [
      'Select a region before opening the screenshot for editing.',
      'Draw outline shapes and add opaque covers in the editor and recording review.',
      'Open area capture or the recorder from the keyboard.',
    ],
  },
  {
    version: '1.4.2',
    date: '2026-12-10',
    title: 'New website and sign-in domain',
    highlights: ['Changed the site, extension host permissions, and Google callback to sdrop.org.'],
    commit: '3714f04',
  },
  {
    version: '1.4.1',
    date: '2026-12-10',
    title: 'Optional Cloudflare Workers AI annotations',
    highlights: ['Added text and position suggestions for visible issues in screenshots and sampled recording frames.'],
    commit: '80f54ca',
  },
  {
    version: '1.3.0',
    date: '2026-12-07',
    title: 'Cross-browser packages and recording tools',
    highlights: ['Packaged the extension for Chromium and Firefox and improved recording and editing controls.'],
    commit: '6559477',
  },
] as const;

export const SNAPDROP_IDENTITY_FAQ = {
  question: 'What is SnapDrop at sdrop.org?',
  answer: "SnapDrop at sdrop.org is a browser extension for capturing and annotating screenshots and screen recordings. Use it to add voice notes, download your work, or save it privately to Google Drive. It is a separate product from the local file-sharing app at snapdrop.net.",
};

export const FAQ_ITEMS = [
  SNAPDROP_IDENTITY_FAQ,
  {
    question: 'How do I take and annotate a screenshot with SnapDrop?',
    answer: "Open SnapDrop from the browser toolbar and choose Capture to take a screenshot of the visible tab. In the editor, crop the image, draw arrows, add text, or cover private details. Download the result as WebP, PNG, or JPEG, or choose Save to Drive.",
    link: { href: '/features', label: 'See capture and annotation tools' },
  },
  {
    question: 'How do I add a voice note to a screenshot, and what file goes to Drive?',
    answer: "Select Voice note in the screenshot editor and record using your microphone. SnapDrop combines the annotated screenshot and the voice note into one playable WebM video. Whether you download it or save it to Google Drive, the screenshot is the image on screen and your voice is the audio track.",
  },
  {
    question: 'Can I use SnapDrop without giving it access to Google Drive?',
    answer: "Yes. Google sign-in is required to use the extension, and Drive access is optional. Leave Drive disconnected to download edited screenshots and WebM recordings directly to your device. If you later want to save a capture to Google Drive, connect Drive before choosing Save to Drive.",
    link: { href: '/docs/oauth', label: 'See Google sign-in and Drive permissions' },
  },
  {
    question: 'How do I install SnapDrop on Chrome, Edge, or Firefox?',
    answer: "Open the SnapDrop Install page, choose your browser, and follow its store or manual installation instructions. SnapDrop supports Chrome, Edge, Brave, Ulaa, and Firefox 140 or later. If a browser does not have a store link on the Install page, use the manual instructions there.",
    link: { href: '/install', label: 'Install the SnapDrop browser extension' },
  },
  {
    question: 'How do I record my screen with audio in SnapDrop?',
    answer: "Open SnapDrop, choose Record screen, and select what to share in your browser’s capture picker. Turn on the microphone to record commentary. When you stop recording, SnapDrop opens a review so you can check the clip and download the WebM file or save it to Google Drive.",
  },
  {
    question: 'Why does the SnapDrop extension ask me to sign in with Google?',
    answer: "The extension asks you to sign in with Google (using the openid scope) to identify your account session, remember AI opt-in locally, and enforce daily rate limits. This website itself is public and does not require sign-in. Connecting Google Drive is a separate, optional step.",
  },
  {
    question: 'What does Google Drive access mean?',
    answer: "SnapDrop requests drive.file when you opt in during sign-in or connect Drive later. SnapDrop can only access files and folders it creates or that you explicitly select with Google Picker—it cannot read unrelated files in your Drive. You can keep Drive disconnected and download your captures locally.",
  },
  {
    question: 'Are SnapDrop captures public?',
    answer: "No. Captures saved to Google Drive are private by default. You can optionally check \"Let anyone with the link view this capture\" for a specific upload. Leave the option unchecked when you want to save the capture to your own Drive without enabling link sharing.",
  },
  {
    question: 'Can I annotate screen recordings?',
    answer: "Yes. After stopping a recording, you can crop, draw, add arrows and text, cover sensitive details, adjust brush and text sizes, add a voice note, grab a PNG still frame, or export one single annotated WebM. Review the clip in the editor before you download or save it.",
  },
  {
    question: 'What does the optional AI feature send?',
    answer: "Optional AI annotations are off by default. If you turn them on, SnapDrop sends a scaled JPEG screenshot or sampled frame to Cloudflare Workers AI to suggest a short text annotation and bounding box for a visible UI error. No audio, full videos, or Drive files are sent.",
  },
  {
    question: 'Does SnapDrop generate images or video with AI?',
    answer: "No. SnapDrop never generates, edits, or synthesizes images or video using AI. The optional AI helper only returns short text annotation suggestions and coordinates. You can use the regular editor to crop, draw arrows, add text, or cover parts of a screenshot or recording.",
  },
  {
    question: 'How do I install SnapDrop manually?',
    answer: "Use the manual instructions on the Install page to build or download a package. In a Chromium browser, extract the ZIP and load the folder in developer mode. In Firefox, open about:debugging and select the extracted manifest.json as a temporary add-on. Firefox removes it when you restart.",
  },
  {
    question: 'How do I change the keyboard shortcut?',
    answer: "Open your browser’s extension shortcuts page and find SnapDrop’s capture action to change its shortcut. The default is Ctrl+Shift+S on Windows and Linux and Cmd+Shift+S on macOS. In Firefox, change it if the shortcut conflicts with the browser’s built-in screenshot tool; the extension shortcut manager lets you choose a different combination.",
  },
  {
    question: 'How do I report a bug or request data deletion?',
    answer: "Use sdrop.org/report to send a private bug report with your browser, what you tried, and what happened. For a privacy question or a data deletion request, use the contact form on the website. If you want to report an issue publicly, use the project’s GitHub Issues page.",
  },
];

export const PAGES = {
  '/': { title: SITE_META.homeTitle, description: SITE_META.homeDescription, label: 'Home', image: 'home' },
  '/features': { title: 'Features and keyboard shortcuts', description: 'Explore SnapDrop screenshot annotations, screen recording, voice notes, Google Drive saves, keyboard shortcuts, and export formats.', label: 'Features', image: 'features' },
  '/install': { title: 'Install the browser extension', description: 'Install SnapDrop for Chrome, Edge, Brave, Ulaa, or Firefox. Open your browser’s store listing or view all installation options.', label: 'Install', image: 'install' },
  '/journey': { title: 'How SnapDrop started', description: 'Anupam describes why he built SnapDrop and how it grew from a screenshot shortcut into a browser extension for editing and recording.', label: 'Our Journey', image: 'journey' },
  '/roadmap': { title: 'Product Roadmap', description: 'SnapDrop screenshot editing, WebM recording and upcoming clip editing features.', label: 'Roadmap', image: 'roadmap' },
  '/faq': { title: 'Screenshot & Screen Recorder FAQ', description: 'Learn how to install SnapDrop, annotate screenshots, record your screen with audio, export a voice note as one WebM file, and save to Google Drive.', label: 'FAQ', image: 'faq' },
  '/privacy': { title: 'Privacy Policy', description: 'See what data SnapDrop accesses, how it uses Google sign-in and Drive, what optional AI processes, and how to delete your data.', label: 'Privacy Policy', image: 'privacy' },
  '/terms': { title: 'Terms of Service', description: 'Read the SnapDrop Terms of Service for Google sign-in, capture ownership, acceptable use, optional AI, and contact information.', label: 'Terms of Service', image: 'terms' },
  '/docs/oauth': { title: 'Google Sign-In and Drive Setup', description: 'Learn how SnapDrop uses Google sign-in and Drive permissions, what each scope allows, and how to revoke access.', label: 'Google sign-in and Drive', image: 'oauth' },
  '/report': { title: 'Report a bug', description: 'Report a SnapDrop extension or website issue privately. Include your browser, the steps you tried, and what happened.', label: 'Report a bug', image: 'report' },
  '/changelog': { title: 'Changelog', description: 'See dated SnapDrop changes for browser packages, capture and annotation tools, and Google sign-in.', label: 'Changelog', image: 'changelog' },
} as const;

export type PagePath = keyof typeof PAGES;
