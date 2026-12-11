export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://sdrop.org';

export const SITE_META = {
  name: 'SnapDrop',
  alternateName: ['SnapDrop screenshot extension', 'SnapDrop for Google Drive'] as string[],
  tagline: 'Screenshots that explain themselves.',
  descriptor:
    'SnapDrop is a browser extension that captures screenshots and screen recordings, lets you annotate them and add a voice note, and saves them privately to your Google Drive.',
  homeTitle: 'SnapDrop: Annotate screenshots & recordings to Drive',
  titleTemplate: '%s | SnapDrop',
  homeDescription:
    'SnapDrop captures, annotates and narrates screenshots and screen recordings, then saves them privately to your Google Drive. Works in Chrome, Edge, Brave, Opera, Firefox.',
  shortDescription:
    'Capture, annotate, and add a voice note to screenshots and screen recordings, then save privately to Google Drive.',
  author: {
    name: 'Anupam',
    githubUrl: 'https://github.com/Anupam2005-tech',
  },
  repo: 'https://github.com/Anupam2005-tech/snapdrop',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || '',
  lastUpdated: {
    privacy: '2026-12-11',
    privacyDisplay: 'December 11, 2026',
    terms: '2026-12-11',
    termsDisplay: 'December 11, 2026',
    changelog: '2026-12-11',
  },
  version: process.env.NEXT_PUBLIC_APP_VERSION || '1.4.2',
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
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Install', href: '/install' },
  { label: 'FAQ', href: '/faq' },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Features', href: '/features' },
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
  name: string;
  where: string;
  signInNote: string;
  storeStatus: string;
  storeUrl: string | null;
  storeHost: string;
  packageType: 'chromium' | 'firefox';
  tone: 'white' | 'lilac' | 'lime';
}

export const SUPPORTED_BROWSERS: BrowserEntry[] = [
  {
    name: 'Google Chrome',
    where: 'chrome://extensions',
    signInNote: 'Google sign-in in the extension; Drive access requested when saving.',
    storeStatus: 'Coming soon',
    storeUrl: process.env.CHROME_STORE_URL || null,
    storeHost: 'chromewebstore.google.com',
    packageType: 'chromium',
    tone: 'white',
  },
  {
    name: 'Microsoft Edge',
    where: 'edge://extensions',
    signInNote: 'Google sign-in in the extension; Drive access requested when saving.',
    storeStatus: 'Coming soon',
    storeUrl: process.env.EDGE_STORE_URL || null,
    storeHost: 'microsoftedge.microsoft.com',
    packageType: 'chromium',
    tone: 'lilac',
  },
  {
    name: 'Brave',
    where: 'brave://extensions',
    signInNote: 'Google sign-in in the extension; Drive access requested when saving.',
    storeStatus: 'Coming soon',
    storeUrl: process.env.CHROME_STORE_URL || null,
    storeHost: 'chromewebstore.google.com',
    packageType: 'chromium',
    tone: 'lime',
  },
  {
    name: 'Opera',
    where: 'opera://extensions',
    signInNote: 'Google sign-in in the extension; Drive access requested when saving.',
    storeStatus: 'Coming soon',
    storeUrl: process.env.OPERA_STORE_URL || null,
    storeHost: 'addons.opera.com',
    packageType: 'chromium',
    tone: 'white',
  },
  {
    name: 'Ulaa',
    where: 'ulaa://extensions',
    signInNote: 'Google sign-in in the extension; Drive access requested when saving.',
    storeStatus: 'Coming soon',
    storeUrl: process.env.CHROME_STORE_URL || null,
    storeHost: 'chromewebstore.google.com',
    packageType: 'chromium',
    tone: 'lilac',
  },
  {
    name: 'Firefox 140+',
    where: 'about:debugging',
    signInNote: 'Google sign-in in the extension; Drive access requested when saving.',
    storeStatus: 'Coming soon',
    storeUrl: process.env.FIREFOX_STORE_URL || null,
    storeHost: 'addons.mozilla.org',
    packageType: 'firefox',
    tone: 'lime',
  },
];

export const OAUTH_SCOPES = [
  {
    scope: 'openid',
    whenRequested: 'When you sign in to SnapDrop inside the extension popup',
    purpose:
      'Verifies your Google identity token and reads your unique Google account identifier so SnapDrop can maintain your extension session and daily AI limits.',
  },
  {
    scope: 'https://www.googleapis.com/auth/drive.file',
    whenRequested: 'Only when you click Save to Drive or Choose existing folder',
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
      'Crop, draw, add arrows and text, and cover sensitive info. Undo anything.',
    tone: 'white' as const,
  },
  {
    id: 'voiceover',
    badge: '02 / VOICE NOTE',
    title: 'Say it out loud',
    description:
      "Add a voice note to a screenshot or recording. It's saved in the same file, so there's nothing extra to attach. (Screenshot + voice saves as one WebM; plain screenshots save as WebP, PNG or JPEG.)",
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
      'Organized folders like Work/QA/2026. Private by default, one click to copy a link if you choose to share.',
    tone: 'white' as const,
  },
  {
    id: 'browsers',
    badge: '05 / BROWSERS',
    title: 'Works where you work',
    description: 'Chrome, Edge, Brave, Opera, Ulaa and Firefox 140+.',
    tone: 'lilac' as const,
  },
  {
    id: 'reports',
    badge: '06 / BETA',
    title: 'Write it up',
    description:
      'Turn your notes into an editable Markdown bug report, with optional AI cleanup.',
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
    era: 'Chapter 03 · Voice notes and six browsers',
    title: 'Explain what happened and ship across browsers.',
    story:
      'Screenshots alone often miss context, so I added screen recording, overlay annotations on video, and microphone voice notes embedded into a single file. Then I added multi-browser packaging for Chrome, Edge, Brave, Opera, Ulaa, and Firefox 140+.',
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
  tone: 'white' | 'lilac' | 'lime';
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
    tone: 'white',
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
      'Planned: timeline clip trimming before export',
    ],
    tone: 'lilac',
  },
  {
    id: 'write',
    status: 'beta',
    badgeLabel: 'Beta',
    title: 'Write it up',
    summary:
      'Send bug reports privately from the site, and try optional text-based AI suggestions inside the editor.',
    bullets: [
      'Public bug report submission form on sdrop.org/report',
      'Optional opt-in AI text annotation suggestions (no image/video generation)',
      'Planned: attach captured frames directly to structured report templates',
    ],
    tone: 'lime',
  },
];

export const CHANGELOG_ENTRIES = [
  {
    version: '1.4.2',
    date: '2026-12-10',
    title: 'sdrop.org Studio Auth, Google Picker & Cloudflare Workers AI',
    highlights: [
      'Updated extension host permissions and auth endpoints to https://sdrop.org.',
      'Added server-assisted PKCE sign-in (openid) and separate drive.file authorization with Google Picker folder selection.',
      'Added opt-in Cloudflare Workers AI text/box annotation suggestions for visible UI errors (text/box only; no image or video generation).',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-07',
    title: 'Screen Recording Annotations, Single-File Voice Notes & Cross-Browser Packages',
    highlights: [
      'Added microphone voice note embedding into a single WebM file for both screenshots and screen recordings.',
      'Added full annotation toolbar (Crop, Draw, Arrow, Text, Cover, Ink, stroke/text sizes, Undo/Redo) to Screen Recorder.',
      'Added Chromium (Chrome, Edge, Brave, Opera, Ulaa) and Firefox 140+ extension packaging.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-06-24',
    title: 'Initial SnapDrop Release',
    highlights: [
      'Active tab screenshot capture in WebP, PNG, and JPEG.',
      'Nested Google Drive folder creation and private-by-default uploads.',
      'Local 10-item capture history with search and one-click link copy.',
    ],
  },
] as const;

export const FAQ_ITEMS = [
  {
    question: 'Which browsers does SnapDrop support?',
    answer:
      'SnapDrop supports Google Chrome, Microsoft Edge, Brave, Opera, Ulaa, and Firefox 140+. All Chromium browsers use the Chromium package, and Firefox 140+ uses the Firefox WebExtension package.',
  },
  {
    question: 'Why does the SnapDrop extension ask me to sign in with Google?',
    answer:
      'The extension asks you to sign in with Google (using the openid scope) to identify your account session, sync AI opt-in preferences, and enforce daily rate limits. This website itself is public and does not require sign-in.',
  },
  {
    question: 'What does Google Drive access mean?',
    answer:
      'When you choose Save to Drive or Choose existing folder, SnapDrop requests the drive.file scope. SnapDrop can only access files and folders it creates or that you explicitly select with Google Picker—it cannot read unrelated files in your Drive.',
  },
  {
    question: 'Are SnapDrop captures public?',
    answer:
      'No. Captures saved to Google Drive are private by default. You can optionally check "Let anyone with the link view this capture" for a specific upload.',
  },
  {
    question: 'How do voice notes work and what file type is saved?',
    answer:
      'Click the microphone button in the screenshot editor or screen recorder to add a voice note. Screenshots with a voice note and screen recordings save as one single WebM file in your browser; plain screenshots without audio save as WebP, PNG, or JPEG.',
  },
  {
    question: 'Can I annotate screen recordings?',
    answer:
      'Yes. After stopping a recording, you can crop, draw, add arrows and text, cover sensitive details, adjust brush and text sizes, add a voice note, grab a PNG still frame, or export one single annotated WebM.',
  },
  {
    question: 'What does the optional AI feature send?',
    answer:
      'Optional AI annotations are off by default. If you turn them on, SnapDrop sends a scaled JPEG screenshot or sampled frame to Cloudflare Workers AI to suggest a short text annotation and bounding box for a visible UI error. No audio, full videos, or Drive files are sent.',
  },
  {
    question: 'Does SnapDrop generate images or video with AI?',
    answer:
      'No. SnapDrop never generates, edits, or synthesizes images or video using AI. The optional AI helper only returns short text annotation suggestions and coordinates.',
  },
  {
    question: 'Is SnapDrop free?',
    answer:
      'Yes, SnapDrop is free to use and open source. Check the repository and installation page for current distribution details.',
  },
  {
    question: 'Why is SnapDrop not in browser stores yet?',
    answer:
      'Store listings and OAuth branding verification are currently in progress. Until store links are published, you can install SnapDrop manually from the Install page.',
  },
  {
    question: 'How do I install SnapDrop manually?',
    answer:
      'Visit the Install page to download a release archive (when available) or build locally, then load the unpacked folder in your Chromium browser or as a temporary add-on in Firefox about:debugging.',
  },
  {
    question: 'How do I change the keyboard shortcut?',
    answer:
      'Open your browser’s extension shortcuts page (such as chrome://extensions/shortcuts or Firefox Manage Extension Shortcuts) to rebind the default Ctrl+Shift+S / Cmd+Shift+S shortcut. On Firefox, rebinding avoids a conflict with built-in Firefox Screenshots.',
  },
  {
    question: 'Is SnapDrop related to snapdrop.net?',
    answer:
      'No. SnapDrop (sdrop.org) is an unrelated browser extension for capturing, annotating, narrating, and saving screenshots and recordings to Google Drive. It is not affiliated with the snapdrop.net local file-sharing web app.',
  },
  {
    question: 'How do I report a bug or request data deletion?',
    answer:
      'Use the bug report form at sdrop.org/report or open an issue on the SnapDrop GitHub repository. You can also revoke Google access anytime at myaccount.google.com/permissions.',
  },
];

