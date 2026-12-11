# SnapDrop branding and OAuth verification

## Changes

- Restored local copies of Archivo Black and DM Sans so production builds do not require a Google Fonts request.
- Added the SnapDrop purpose, public-access notice, Google scopes and data use, privacy, terms, and contact links to the initial homepage HTML.
- Finished the install, features, FAQ, journey, roadmap, report, and changelog pages. Removed public claims about unconfirmed pricing and AI bug-report editing.
- Consolidated site copy and metadata in one config. The live extension version comes from its manifest at build time. The site generates its sitemap, social images, and crawler text from the configuration. The `llms.txt` routes follow an emerging convention and do not guarantee discovery or citations.
- Preserved the extension source. The production site serves the public pages without JavaScript or sign-in, and redirects requests with the www host to the apex when they reach Next.js.

## Google review checklist

| Item | Result | Evidence |
| --- | --- | --- |
| Public homepage and legal pages | Local pass, public pending | Production build returned 200 directly for Googlebot, Google-InspectionTool, and a mobile Chrome user agent. Browser checks passed with JavaScript disabled. The workspace network denied connections to the production host. |
| App name and purpose | Local pass | Homepage H1 and title contain SnapDrop. Logo alt, Open Graph site name, application-name, schema, footer, and the Google-access section identify the product. |
| Public privacy and terms links | Local pass | Verified links in both the homepage content and the footer. Both legal pages have matching canonical URLs in the sitemap and return 200 without a redirect. |
| Google limited use and retention disclosures | Local pass, legal review pending | Privacy HTML contains data and retention details, Google OAuth scopes, the Limited Use statement, AI disclosure, and instructions for revoking access or requesting deletion. |
| Acceptable use and AI imagery | Local pass, legal review pending | Terms prohibit non-consensual intimate imagery and explain applicable restrictions. Homepage, privacy, terms, and FAQ describe text annotation suggestions. |
| Site logo matches Google consent screen | Owner verification pending | Site header and favicon use the same purple S SVG. Google Console branding was unavailable to verify. |
| Contact email | Owner verification pending | The site links to the private contact form. A public email appears after setting `NEXT_PUBLIC_SUPPORT_EMAIL`. |
| Domain ownership and live www DNS | Owner verification pending | Search Console ownership must be verified by the owner. The local production build returned a 308 for a www-host request. |

## Verification output

- Production build, content and security lint, TypeScript check, and diff whitespace check passed.
- Node and Chromium suites passed 29 tests. They include mobile overflow, navigation by keyboard, Escape focus restoration, and public content without JavaScript.
- The route verifier passed 11 pages, their internal links and anchors, the sitemap and robots rules, and all 11 Open Graph PNGs at 1200 × 630. Every JSON-LD block parsed and had a Schema.org context and type. The homepage, installation, FAQ, and breadcrumb types were checked. This is a local structural check.
- Baseline build at `2b05064` failed while fetching Google Fonts. Before values below come from that source revision. After values were read from the rendered local production HTML.

## Page metadata

| Route | Before title | After title | Before description | After description | Canonical | H1s |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | Screenshots & Screen Recordings to Drive | SnapDrop: Annotate screenshots & recordings to Drive | Capture tabs, annotate with pen, arrows, and text, embed voiceover notes into a single file, and save privately to Google Drive across Chrome, Edge, Opera, Ulaa, Brave, and Firefox. | Capture, annotate, and narrate screenshots and screen recordings with SnapDrop. Download a single file or save it privately to Google Drive. | `https://sdrop.org` | 1 |
| `/features` | Features, Voiceover & Shortcuts | Features and keyboard shortcuts \| SnapDrop | Explore SnapDrop v1.3 features: tab capture, annotation studio with adjustable brush & text sizes, mic voiceover embedded into a single file, screen recording, and multi-browser support for Chrome, Edge, Opera, Ulaa, Brave, and Firefox 140+. | Explore SnapDrop screenshot annotations, screen recording, voice notes, Google Drive saves, keyboard shortcuts, and export formats. | `https://sdrop.org/features` | 1 |
| `/install` | Install SnapDrop Across Browsers | Install the browser extension \| SnapDrop | Install SnapDrop v1.4 on Google Chrome, Microsoft Edge, Brave, Opera, Ulaa, and Firefox 140+ using scripts/package-extension.py or unpacked loading. | Install SnapDrop for Chrome, Edge, Brave, Opera, Ulaa, or Firefox. See browser store availability and instructions for manual installation. | `https://sdrop.org/install` | 1 |
| `/journey` | Our Journey — How SnapDrop Started | How SnapDrop started \| SnapDrop | The story of how SnapDrop evolved from a simple Chrome screenshot-to-Drive tool into a multi-browser annotation, screen recording, and voiceover studio for Chrome, Edge, Opera, Ulaa, Brave, and Firefox. | Anupam describes why he built SnapDrop and how it grew from a screenshot shortcut into a browser extension for editing and recording. | `https://sdrop.org/journey` | 1 |
| `/roadmap` | Product Roadmap | Product Roadmap \| SnapDrop | SnapDrop screenshot editing, WebM recording and upcoming clip editing features. | SnapDrop screenshot editing, WebM recording and upcoming clip editing features. | `https://sdrop.org/roadmap` | 1 |
| `/faq` | FAQ & Troubleshooting | FAQ & Troubleshooting \| SnapDrop | Answers to common questions about SnapDrop Chrome extension: privacy, Google Drive OAuth scopes, Chrome vs Chromium support, shortcuts, and troubleshooting. | Answers to common SnapDrop questions about browsers, Google sign-in and Drive access, private captures, AI annotations, and keyboard shortcuts. | `https://sdrop.org/faq` | 1 |
| `/privacy` | Privacy Policy | Privacy Policy \| SnapDrop | Read the SnapDrop Privacy Policy: what Google account and Drive data is accessed, how captures and voice notes stay in your browser, optional AI details, retention, and deletion. | See what data SnapDrop accesses, how it uses Google sign-in and Drive, what optional AI processes, and how to delete your data. | `https://sdrop.org/privacy` | 1 |
| `/terms` | Terms of Service | Terms of Service \| SnapDrop | Read the SnapDrop Terms of Service: extension license, Google accounts, user-owned captures, acceptable use including AI non-consensual imagery bans, disclaimers, and contact. | Read the SnapDrop Terms of Service for Google sign-in, capture ownership, acceptable use, optional AI, and contact information. | `https://sdrop.org/terms` | 1 |
| `/docs/oauth` | Google Sign-In and Drive Setup | Google Sign-In and Drive Setup \| SnapDrop | Understand how SnapDrop requests Google sign-in (openid) and Google Drive access (drive.file) across Chrome, Edge, Brave, Opera, Ulaa, and Firefox 140+, and how to revoke access. | Learn how SnapDrop uses Google sign-in and Drive permissions, what each scope allows, and how to revoke access. | `https://sdrop.org/docs/oauth` | 1 |
| `/report` | Report a bug | Report a bug \| SnapDrop | Tell SnapDrop what happened so we can investigate. | Report a SnapDrop extension or website issue privately. Include your browser, the steps you tried, and what happened. | `https://sdrop.org/report` | 1 |
| `/changelog` | — | Changelog \| SnapDrop | — | See dated SnapDrop changes for browser packages, capture and annotation tools, and Google sign-in. | `https://sdrop.org/changelog` | 1 |

## Mobile Lighthouse

Measured with Lighthouse 13.8.0 and headless Chromium against the local production build. Scores range from 0 to 100.

| Route | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| `/` | 99 | 100 | 100 | 100 |
| `/features` | 98 | 100 | 100 | 100 |
| `/install` | 99 | 100 | 100 | 100 |
| `/journey` | 100 | 100 | 100 | 100 |
| `/roadmap` | 99 | 100 | 100 | 100 |
| `/faq` | 100 | 100 | 100 | 100 |
| `/privacy` | 100 | 100 | 100 | 100 |
| `/terms` | 100 | 100 | 100 | 100 |
| `/docs/oauth` | 100 | 100 | 100 | 100 |
| `/report` | 100 | 100 | 100 | 100 |
| `/changelog` | 100 | 100 | 100 | 100 |
