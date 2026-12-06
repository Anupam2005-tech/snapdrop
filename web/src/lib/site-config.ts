export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://snapdrop.app';

export const SITE_META = {
  name: 'SnapDrop',
  tagline: 'Screenshots to Google Drive',
  titleDefault: 'SnapDrop — Screenshots to Google Drive',
  titleTemplate: '%s — SnapDrop',
  description:
    'Capture your Chrome tab in WebP, PNG, or JPEG, save it directly to nested Google Drive folders, and copy a shareable link in one click.',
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
      { label: 'LLMs Index', href: '/llms.txt' },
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
    title: 'Instant tab & area capture.',
    description:
      'Snap the visible viewport of any normal browser tab from the popup or press Ctrl+Shift+S (Cmd+Shift+S on macOS).',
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
      'Chrome converts the visible tab image into WebP, PNG, or JPEG locally in an offscreen document—no third-party image servers.',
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
      'Turn selected frames and typed notes into an editable AI bug report.',
    bullets: [
      'Structured Markdown bug report composer (live prototype)',
      'Optional local Gemini gateway for draft generation',
      'One-click copy to clipboard with attached Drive evidence links',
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
      'SnapDrop requests two minimal scopes: https://www.googleapis.com/auth/drive.file (to create folders and files opened or created by SnapDrop) and https://www.googleapis.com/auth/drive.metadata.readonly (for folder path autocomplete). It cannot read or modify unrelated Drive files.',
  },
  {
    question: 'Why do I need Google Chrome instead of unbranded Chromium or Brave?',
    answer:
      'SnapDrop authenticates using chrome.identity.getAuthToken(), which relies on Google Chrome’s built-in Google account integration. Unbranded Chromium builds or forks without Google OAuth client support cannot complete that flow.',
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

