export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://snapdrop.app';

export const SITE_META = {
  name: 'SnapDrop',
  tagline: 'Screenshots to Google Drive',
  titleDefault: 'SnapDrop — Screenshots to Google Drive',
  titleTemplate: '%s — SnapDrop',
  description:
    'Capture the visible part of a Chrome tab, save it to Google Drive in WebP, PNG, or JPEG, and copy the link. Files are private by default.',
  shortDescription:
    'Capture screenshots from Chrome tabs, save to Google Drive, and copy a link.',
  githubRepo: 'https://github.com/Anupam2005-tech/snapdrop',
  version: '1.0.0',
  defaultFolder: 'snapdrop/photos',
  shortcuts: {
    mac: 'Cmd + Shift + S',
    windowsLinux: 'Ctrl + Shift + S',
  },
} as const;

export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export const NAV_LINKS: NavItem[] = [
  { label: 'Features', href: '/features' },
  { label: 'Install', href: '/install' },
  { label: 'OAuth Guide', href: '/docs/oauth' },
  { label: 'Roadmap', href: '/roadmap' },
  { label: 'FAQ', href: '/faq' },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Features', href: '/features' },
      { label: 'Roadmap', href: '/roadmap' },
      { label: 'Install Guide', href: '/install' },
    ],
  },
  {
    title: 'Documentation',
    links: [
      { label: 'Google Drive OAuth', href: '/docs/oauth' },
      { label: 'FAQ & Troubleshooting', href: '/faq' },
      { label: 'Privacy Policy', href: '/privacy' },
    ],
  },
  {
    title: 'Extension',
    links: [
      { label: 'Source Repository ↗', href: SITE_META.githubRepo, external: true },
      { label: 'Drive API Scopes', href: '/docs/oauth#scopes' },
      { label: 'Security Model', href: '/privacy#security' },
      { label: 'Keyboard Shortcuts', href: '/features#shortcuts' },
    ],
  },
] as const;

export const FEATURES = [
  {
    id: 'capture',
    badge: '01 / CAPTURE',
    title: 'Capture your visible tab.',
    description:
      'Capture what you see on a regular Chrome page using the popup or Ctrl+Shift+S (Cmd+Shift+S on macOS).',
    tone: 'white' as const,
  },
  {
    id: 'drive',
    badge: '02 / DRIVE SYNC',
    title: 'Nested Drive folders on the fly.',
    description:
      'Defaults to snapdrop/photos, suggests existing Google Drive folders as you type, and auto-creates nested paths like Work/QA/2026.',
    tone: 'lilac' as const,
  },
  {
    id: 'formats',
    badge: '03 / FORMATS',
    title: 'WebP, PNG, or JPEG.',
    description:
      'Convert screenshots locally inside Chrome via an offscreen canvas before uploading—WebP by default for crisp, fast uploads.',
    tone: 'lime' as const,
  },
  {
    id: 'privacy',
    badge: '04 / PRIVACY',
    title: 'Private by default.',
    description:
      'Keyboard shortcuts always upload privately. Toggle link sharing per capture in the popup only when you want anyone with the link to view.',
    tone: 'white' as const,
  },
  {
    id: 'history',
    badge: '05 / HISTORY',
    title: 'Searchable local history.',
    description:
      'Browse and filter your last 10 captures locally by filename, Drive folder, or date and re-copy share links anytime.',
    tone: 'lilac' as const,
  },
  {
    id: 'gemini',
    badge: '06 / REPORTS',
    title: 'Optional AI bug reports.',
    description:
      'Turn typed notes into an editable Markdown bug report template—or connect the local Gemini developer gateway for automated drafting.',
    tone: 'lime' as const,
  },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Trigger capture',
    detail:
      'Click the SnapDrop toolbar icon or press Ctrl+Shift+S / Cmd+Shift+S on any regular webpage.',
  },
  {
    step: '02',
    title: 'Process locally',
    detail:
      'SnapDrop converts the screenshot to WebP, PNG, or JPEG locally in Chrome before uploading.',
  },
  {
    step: '03',
    title: 'Upload to Drive',
    detail:
      'SnapDrop resolves or creates your nested destination folder via Google Drive API v3 using Chrome OAuth 2.0.',
  },
  {
    step: '04',
    title: 'Paste the link',
    detail:
      'Your Drive URL lands directly on your clipboard. Files stay private unless you enable link sharing for that upload.',
  },
];

export const ROADMAP_ITEMS = [
  {
    id: 'markup',
    release: 'v1.1 · In design',
    title: 'Mark it up.',
    summary:
      'Crop the evidence, draw an arrow and add a note exactly where it belongs.',
    bullets: [
      'Precision crop & highlight boxes before upload',
      'Callout arrows and blurred redaction rectangles',
      'Zero-latency canvas overlay inside the extension',
    ],
    tone: 'white' as const,
  },
  {
    id: 'video',
    release: 'v1.2 · Planned',
    title: 'Roll tape.',
    summary:
      'Record a walkthrough, trim the clip and pull out the frame that tells the story.',
    bullets: [
      'Tab & desktop capture via Chrome desktopCapture API',
      'In-browser trim bar with frame-accurate still extraction',
      'Direct WebM/MP4 upload to your chosen Drive folder',
    ],
    tone: 'lilac' as const,
  },
  {
    id: 'reports',
    release: 'v1.3 · Prototype live',
    title: 'Write it up.',
    summary:
      'Write an editable Markdown bug report from typed notes. Selected frame support is planned.',
    bullets: [
      'Structured Markdown bug report composer (live prototype)',
      'Optional local Gemini gateway for draft generation',
      'Copy editable Markdown to the clipboard',
    ],
    tone: 'lime' as const,
  },
];

export const FAQ_ITEMS = [
  {
    question: 'What is SnapDrop and how does it work?',
    answer:
      'SnapDrop is a Manifest V3 Chrome extension that captures a screenshot of your active browser tab, converts it locally to WebP, PNG, or JPEG, uploads it directly to your Google Drive folder (creating nested paths automatically), and copies the Drive URL to your clipboard.',
  },
  {
    question: 'Are SnapDrop screenshots public by default?',
    answer:
      'No. All captures uploaded via keyboard shortcuts or default settings are private to your Google Drive account. You can optionally check "Let anyone with the link view this capture" in the extension popup for an individual upload.',
  },
  {
    question: 'Does SnapDrop store my screenshots or OAuth tokens on external servers?',
    answer:
      'No. Screenshot encoding runs locally inside your browser, uploads go directly from Chrome to the Google Drive API, OAuth tokens are managed by Chrome’s identity API, and your last 10 captures are stored locally in chrome.storage.local.',
  },
  {
    question: 'Which Google Drive permissions (OAuth scopes) does SnapDrop require?',
    answer:
      'SnapDrop requests drive.file to create and manage files the app can access, and drive.metadata.readonly to find folders by name. The metadata scope does not grant access to file contents.',
  },
  {
    question: 'Does SnapDrop work in Edge, Brave, Opera, or Firefox?',
    answer:
      'The current extension targets desktop Google Chrome. Edge, Brave and Opera share many Chrome extension APIs, but SnapDrop’s Google Drive sign-in depends on Chrome account integration. Firefox also needs a different background setup. These browsers are not currently supported.',
  },
  {
    question: 'Do I need an API key to write a bug report?',
    answer:
      'You can write and copy a Markdown report from the built-in template without credentials. Gemini generation requires a Google Gemini API key configured on the local developer gateway. The report editor asks for a separate gateway access token. Only the typed notes you submit are sent to Gemini.',
  },
  {
    question: 'Can I configure my own Google Cloud OAuth Client ID?',
    answer:
      'Yes. Follow our dedicated Google Drive OAuth guide at /docs/oauth to create a Chrome Extension OAuth 2.0 Client ID in Google Cloud Console, enable the Google Drive API, and paste your Client ID into screenshare-ext/manifest.json.',
  },
  {
    question: 'What keyboard shortcuts trigger a capture?',
    answer:
      'Press Ctrl + Shift + S on Windows or Linux, or Cmd + Shift + S on macOS. You can customize the shortcut anytime at chrome://extensions/shortcuts.',
  },
  {
    question: 'Why does capture fail on chrome:// pages or the Chrome Web Store?',
    answer:
      'Chrome’s security model blocks chrome.tabs.captureVisibleTab on internal browser pages (chrome://), extension pages, and the Chrome Web Store. Test SnapDrop on any regular https:// website.',
  },
];

