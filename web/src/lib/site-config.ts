export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://snapdrop.app';

export const SITE_META = {
  name: 'SnapDrop',
  tagline: 'Capture, Annotate, Narrate & Record',
  titleDefault: 'SnapDrop — Screenshots & Screen Recordings to Drive',
  titleTemplate: '%s — SnapDrop',
  description:
    'Capture tabs, annotate with pen, arrows, and text, embed voiceover notes into a single file, and save privately to Google Drive across Chrome, Edge, Opera, Ulaa, Brave, and Firefox.',
  shortDescription:
    'Crop, annotate, narrate with your mic, and record screens across Chrome, Edge, Opera, Ulaa, Brave, and Firefox 140+.',
  githubRepo: 'https://github.com/Anupam2005-tech/snapdrop',
  version: '1.3.0',
  defaultFolder: 'snapdrop/photos',
  shortcuts: {
    mac: 'Cmd + Shift + S',
    windowsLinux: 'Ctrl + Shift + S',
  },
} as const;

export interface NavItem {
  label: string;
  href: string;
}

// Keep top navbar minimal per user design: Our Journey + Get SnapDrop CTA
export const NAV_LINKS: NavItem[] = [
  { label: 'Our Journey', href: '/journey' },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Our Journey', href: '/journey' },
      { label: 'Features', href: '/features' },
      { label: 'Roadmap', href: '/roadmap' },
    ],
  },
  {
    title: 'Browsers & Setup',
    links: [
      { label: 'Install Guide', href: '/install' },
      { label: 'Supported Browsers', href: '/install#browsers' },
      { label: 'Google Drive OAuth', href: '/docs/oauth' },
      { label: 'Keyboard Shortcuts', href: '/features#shortcuts' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'FAQ & Troubleshooting', href: '/faq' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Security Model', href: '/privacy#security' },
      { label: 'Source Repository ↗', href: SITE_META.githubRepo, external: true },
    ],
  },
] as const;

export const SUPPORTED_BROWSERS = [
  {
    name: 'Google Chrome',
    engine: 'Chromium · MV3',
    packageFile: 'SnapDrop-1.3.0-chromium.zip',
    extensionsUrl: 'chrome://extensions',
    driveAuth: 'Native Chrome Google sign-in (getAuthToken)',
    tone: 'white' as const,
  },
  {
    name: 'Microsoft Edge',
    engine: 'Chromium · MV3',
    packageFile: 'SnapDrop-1.3.0-chromium.zip',
    extensionsUrl: 'edge://extensions',
    driveAuth: 'Web OAuth (--web-client-id) or local downloads',
    tone: 'lilac' as const,
  },
  {
    name: 'Brave',
    engine: 'Chromium · MV3',
    packageFile: 'SnapDrop-1.3.0-chromium.zip',
    extensionsUrl: 'brave://extensions',
    driveAuth: 'Web OAuth (--web-client-id) or local downloads',
    tone: 'lime' as const,
  },
  {
    name: 'Opera',
    engine: 'Chromium · MV3',
    packageFile: 'SnapDrop-1.3.0-chromium.zip',
    extensionsUrl: 'opera://extensions',
    driveAuth: 'Web OAuth (--web-client-id) or local downloads',
    tone: 'white' as const,
  },
  {
    name: 'Ulaa',
    engine: 'Chromium · MV3',
    packageFile: 'SnapDrop-1.3.0-chromium.zip',
    extensionsUrl: 'ulaa://extensions',
    driveAuth: 'Web OAuth (--web-client-id) or local downloads',
    tone: 'lilac' as const,
  },
  {
    name: 'Firefox 140+',
    engine: 'Gecko · WebExtensions',
    packageFile: 'SnapDrop-1.3.0-firefox.zip',
    extensionsUrl: 'about:debugging',
    driveAuth: 'Web OAuth (--web-client-id) or local downloads',
    tone: 'lime' as const,
  },
];

export const JOURNEY_MILESTONES = [
  {
    era: 'Chapter 01 · The Spark (v1.0)',
    title: 'Tired of messy Downloads folders.',
    story:
      'SnapDrop started with one simple itch: taking a quick screenshot during QA or code reviews should not leave dozens of unnamed PNGs cluttering your desktop. One shortcut should capture your tab, send it to an organized Google Drive folder, and put the link on your clipboard.',
    tone: 'white' as const,
  },
  {
    era: 'Chapter 02 · Local Studio & Privacy (v1.1 – v1.2)',
    title: 'Edit and redact before anything leaves your browser.',
    story:
      'Teams needed to crop out personal emails, draw an arrow to the exact button, and scribble quick notes before uploading. We built an in-page annotation canvas directly inside the extension with adjustable ink and text sizes, undo/redo, and private-by-default Drive permissions.',
    tone: 'lilac' as const,
  },
  {
    era: 'Chapter 03 · Voiceover & Every Browser (v1.3)',
    title: 'Say what happened. Ship on Chrome, Edge, Opera, Ulaa, Brave & Firefox.',
    story:
      'Sometimes a screenshot alone misses context—so we added WebM screen recording, live annotations on video, and built-in microphone voiceovers embedded into a single file. Then we engineered multi-browser packaging and Web OAuth so everyone on Edge, Opera, Ulaa, Brave, Firefox 140+, and Chrome gets the same workflow.',
    tone: 'lime' as const,
  },
];

export const FEATURES = [
  {
    id: 'capture',
    badge: '01 / STUDIO',
    title: 'Capture, crop & annotate.',
    description:
      'Snap your active tab and open the SaaS editor right over the page. Crop, draw freehand, place arrows, type sized text notes, and redact sensitive blocks with full undo/redo.',
    tone: 'white' as const,
  },
  {
    id: 'voiceover',
    badge: '02 / VOICEOVER',
    title: 'Mic voice notes in one single file.',
    description:
      'Click the mic button in either Screenshot Editor or Screen Recorder to explain what happened. SnapDrop embeds your voice directly into one single WebM file for download or Drive.',
    tone: 'lilac' as const,
  },
  {
    id: 'screen-recording',
    badge: '03 / VIDEO',
    title: 'Annotate & record your screen.',
    description:
      'Record any tab, window, or monitor with optional live microphone audio, pause/resume, draw or crop over the recorded video, and export still PNG frames or a single WebM.',
    tone: 'lime' as const,
  },
  {
    id: 'browsers',
    badge: '04 / MULTI-BROWSER',
    title: 'Chrome, Edge, Opera, Ulaa, Brave & Firefox.',
    description:
      'Dedicated Chromium and Firefox 140+ packages built from one codebase via scripts/package-extension.py, with native Chrome auth and Web OAuth support.',
    tone: 'white' as const,
  },
  {
    id: 'drive',
    badge: '05 / DRIVE SYNC',
    title: 'Private Drive uploads & link copy.',
    description:
      'Auto-creates nested folders like Work/QA/2026, keeps uploads private by default, lets you toggle link sharing per upload, and shows instant Saved confirmation with copyable links.',
    tone: 'lilac' as const,
  },
  {
    id: 'gemini',
    badge: '06 / REPORTS',
    title: 'Editable & AI bug reports.',
    description:
      'Turn notes into a structured Markdown bug report template offline, or connect the local Gemini developer gateway for automated drafting and one-click copy.',
    tone: 'lime' as const,
  },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Capture or record',
    detail:
      'Open SnapDrop in Chrome, Edge, Opera, Ulaa, Brave, or Firefox 140+ and choose Capture Screenshot or Record Screen.',
  },
  {
    step: '02',
    title: 'Annotate & narrate',
    detail:
      'Crop, draw arrows, adjust brush/text sizes, and click the Mic to talk through what happened.',
  },
  {
    step: '03',
    title: 'Package as one file',
    detail:
      'Your annotated image or video and recorded voiceover are embedded together locally into a single file—zero separate audio attachments.',
  },
  {
    step: '04',
    title: 'Download or Drive',
    detail:
      'Save locally in WebP/PNG/JPEG/WebM or upload straight to Google Drive with instant link copying and Saved confirmation.',
  },
];

export const ROADMAP_ITEMS = [
  {
    id: 'markup',
    release: 'v1.3 · Shipped',
    title: 'Mark it up.',
    summary:
      'Crop evidence, draw arrows, size brushes & text, cover secrets, and embed mic voiceovers.',
    bullets: [
      'Adjustable pen/brush stroke & annotation text sizes',
      'Crop, arrow, freehand ink, and opaque cover redaction',
      'Mic voice notes embedded into a single WebM file',
    ],
    tone: 'white' as const,
  },
  {
    id: 'video',
    release: 'v1.3 · Shipped + Clip trim planned',
    title: 'Roll tape.',
    summary:
      'Record screens with live mic, annotate recorded clips, grab PNG frames, and upload as one WebM.',
    bullets: [
      'Live mic + screen recording across Chromium & Firefox 140+',
      'Overlay annotations & post-recording voiceover baking',
      'Planned: timeline clip trimming before export',
    ],
    tone: 'lilac' as const,
  },
  {
    id: 'reports',
    release: 'v1.3 · Prototype live',
    title: 'Write it up.',
    summary:
      'Turn notes into editable Markdown bug reports with optional local Gemini draft generation.',
    bullets: [
      'Structured Markdown bug report composer',
      'Optional local Gemini developer gateway',
      'Planned: attach selected video frames automatically',
    ],
    tone: 'lime' as const,
  },
];

export const FAQ_ITEMS = [
  {
    question: 'Which browsers does SnapDrop support?',
    answer:
      'SnapDrop v1.3 supports Google Chrome, Microsoft Edge, Brave, Opera, Ulaa, and Firefox 140+. Use scripts/package-extension.py to generate both the Chromium ZIP and the Firefox 140+ ZIP.',
  },
  {
    question: 'How does the microphone voiceover feature work?',
    answer:
      'Click the Mic / Voice note button in either the Screenshot Editor or Screen Recorder. After granting microphone access, speak to explain what happened. SnapDrop embeds your audio with your annotated image or video locally into ONE single WebM file for download or Google Drive upload.',
  },
  {
    question: 'Can I annotate and crop screen recordings too?',
    answer:
      'Yes. After stopping a screen recording, SnapDrop opens the full SaaS annotation toolbar (Crop, Draw, Arrow, Text, Cover, Ink color, brush/text size controls, Undo/Redo, plus Save frame PNG and post-recording voiceover).',
  },
  {
    question: 'Are SnapDrop uploads public by default?',
    answer:
      'No. Drive saves are private by default. You can optionally check "Let anyone with the link view this capture" before saving to Drive.',
  },
  {
    question: 'How does Google Drive sign-in work on Edge, Opera, Ulaa, Brave, and Firefox?',
    answer:
      'Google Chrome uses built-in chrome.identity.getAuthToken(). On Edge, Opera, Ulaa, Brave, and Firefox 140+, SnapDrop uses launchWebAuthFlow() when packaged with --web-client-id YOUR_PUBLIC_CLIENT_ID. Local image/video/voiceover downloads work on every browser without any Google account.',
  },
  {
    question: 'Does SnapDrop store my media or OAuth tokens on external servers?',
    answer:
      'No. All image/video encoding, voiceover muxing, and annotations run locally inside your browser. Uploads go straight from your browser to Google Drive.',
  },
  {
    question: 'Which Google Drive OAuth scopes does SnapDrop use?',
    answer:
      'SnapDrop uses drive.file (create and manage files SnapDrop creates) and drive.metadata.readonly (folder autocomplete). It cannot read unrelated Drive files.',
  },
  {
    question: 'Why does capture fail on browser internal pages like chrome:// or about:?',
    answer:
      'Browser security policies forbid extensions from capturing internal settings pages or extension store pages. Test SnapDrop on any normal https:// webpage.',
  },
];
