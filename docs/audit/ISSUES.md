# SnapDrop Website Audit — Issues & Google Verification Mapping

This is the pre-change audit. See [verification](VERIFICATION.md) for local results and the remaining production checks.

## 1. Google OAuth Branding Verification Mapping (6 Rejection Reasons)

| # | Google Cloud Rejection Reason | Root Cause Found | Planned Fix |
| :--- | :--- | :--- | :--- |
| 1 | Home page URL `https://sdrop.org` "is not registered to you" | Domain ownership in Google Search Console (and `https://www.sdrop.org` returns HTTP `502` instead of redirecting cleanly) | Human verifies `sdrop.org` via DNS TXT in Search Console + adds to Authorized domains; fix `www.sdrop.org` 502 in Vercel Domain settings |
| 2 | Privacy policy at `https://sdrop.org/privacy` "does not have sufficient content" | Current `/privacy` is ~470 words without TOC, At-a-glance, structured Data Accessed table, Who We Are, Children's Privacy, or explicit AI non-generation / retention details | Rebuild `/privacy` with all 14 required sections (~1,400+ words), TOC, Data Accessed table, verbatim Limited Use statement, and `#security` anchor |
| 3 | "Home page is behind a login page" | No HTTP auth wall (`HTTP/2 200` for Googlebot), **but** home body says `"Google sign-in unlocks the capture tools"` and repeats `"Sign in"` 11 times in raw HTML / duplicate marquee | Add explicit public-site notice at top of `/`, remove duplicate `"Sign in"` text from marquee, and clarify extension sign-in vs public website |
| 4 | "Home page does not explain the purpose of your app" | Home H1 is only `"SnapDrop"`, title is missing `"SnapDrop"`, and there is no dedicated Google data-use explanation on `/` | Update H1 to `SnapDrop: screenshots that explain themselves.`, refine hero + "What is SnapDrop?", and add **"Why SnapDrop asks for Google access"** section on `/` |
| 5 | OAuth app name `snapdrop` does not match app name on home page | `<title>` renders `Screenshots & Screen Recordings to Drive`, logo `alt=""` is empty, `h1` lacked descriptor | Unify exact `SnapDrop` across H1, `<title>`, `og:site_name`, `application-name`, logo `alt="SnapDrop logo"`, JSON-LD, and footer + add banned-variant build check |
| 6 | "Not compliant with Google APIs Terms of Service" (AI NCII note) | `/privacy`, `/`, and `/faq` lacked explicit statements that SnapDrop's optional AI does not generate or distribute images/video and `/terms` needed clear termination/non-generation language | Add explicit AI non-generation statement on `/`, `/privacy`, `/terms`, and `/faq` alongside Acceptable Use (banning NCII, AI-generated intimate imagery, CSAM, abuse + termination) |

---

## 2. Crawler-Access Audit Summary (`https://sdrop.org`)
- `curl -sIL https://sdrop.org` → `HTTP/2 200` (Vercel edge cache `HIT`), `73,599` bytes.
- `curl -sIL http://sdrop.org` → `308 Permanent Redirect` → `https://sdrop.org/`.
- `curl -sIL https://www.sdrop.org` → **`HTTP/2 502`** (needs Vercel/DNS fix so `www` 301/308 redirects to apex `https://sdrop.org`).
- `Googlebot`, `Google-InspectionTool`, and Mobile Chrome UAs all receive `HTTP/2 200` with full SSR HTML (`<h1 id="hero-heading">SnapDrop</h1>`). No Turnstile/WAF/cookie/login modal blocks crawlers.
- `robots.txt` allows `/`, `Googlebot`, `GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`; disallows `/api/`; points to `https://sdrop.org/sitemap.xml`.

---

## 3. Issues by Page & System

### Global / Cross-Cutting
- **Config duplication:** `web/src/lib/site-config.ts` hardcodes `version: '1.4.2'` and copies data separately; replace with `web/src/config/site.ts` reading `screenshare-ext/manifest.json` at build time.
- **Branding & Banned Jargon:** `site-config.ts`, `page.tsx`, `features/page.tsx`, `install/page.tsx`, `faq/page.tsx`, `Footer.tsx`, and `llms.txt` still contain `v1.3`, `v1.4`, `package-extension.py`, `SaaS`, `getAuthToken`, `deterministic`, `screenshare-ext/`, `Load SnapDrop in Chrome`, `Store link pending`, and `Made with love`.
- **Navbar & Footer:** Navbar currently only shows `Our Journey` + `Get SnapDrop`; update to `Features · How it works · Install · FAQ · [Get SnapDrop]` and move `Our Journey` + `Changelog` to Footer alongside `Privacy Policy`, `Terms of Service`, and `Built by Anupam`.
- **SEO Metadata & Assets:** `web/src/lib/seo.ts` injects a deprecated `<meta name="keywords">` tag; home `<title>` drops `SnapDrop`; `apple-icon` is missing; only root `/opengraph-image` exists (missing per-route OG images for top-level routes); `/changelog` does not exist yet.
- **Accessibility:** `BrowserMatrix` duplicates text in marquee (needs clean HTML `<table>` for screen readers + `aria-hidden="true"` marquee strip); logo `<img alt="">` should be `alt="SnapDrop logo"`; decorative arrows should be `aria-hidden="true"`.

### Page-Specific Issues
- **`/` (`page.tsx`):** H1 is bare `SnapDrop`; missing public-site notice and `"Why SnapDrop asks for Google access"` section; still includes Python/ZIP Quick Start block; "Write it up" feature card body says `"Send an issue privately to SnapDrop."` (broken mismatch).
- **`/privacy` (`privacy/page.tsx`):** Insufficient depth (~470 words); missing TOC, At-a-glance, Data Accessed table, Who We Are, Children's Privacy, Retention/Deletion instructions, and explicit AI non-generation statement.
- **`/terms` (`terms/page.tsx`):** Needs plain-language structure covering license, user content, Acceptable Use (explicit NCII/AI-NCII/CSAM ban + termination), AI non-generation statement, disclaimers, and contact.
- **`/docs/oauth` (`docs/oauth/page.tsx`):** Only 5 lines of compressed JSX; needs full per-browser sign-in & Drive consent documentation matching `/privacy`.
- **`/features` (`features/page.tsx`):** Still says `v1.3`, `SaaS`, duplicates 4-step workflow and bug report block, lacks clean HTML tables for shortcuts, formats, and limits.
- **`/install` (`install/page.tsx`):** Shows `v1.4`, `Store link pending`, `screenshare-ext/ directly`, and prominent Python instructions instead of "Browser stores: coming soon" + Early Access manual ZIPs + collapsed "For developers".
- **`/journey` (`journey/page.tsx`):** Uses third-person plural (`we`) and `SaaS editor` jargon; needs first-person solo voice (`I built...`) and accurate `"What stays on your device"` section.
- **`/roadmap` (`roadmap/page.tsx`):** Hardcodes `v1.3`, mentions `inside Chrome` instead of `in your browser`.
- **`/faq` (`faq/page.tsx`):** Hardcodes `v1.3`, `getAuthToken`, `SaaS`; missing key questions (Google sign-in, AI non-generation, pricing, `snapdrop.net` disambiguation, store status).
- **`/report` (`report/page.tsx`):** Needs guidance on what to include, expected response expectations, GitHub issues link, and support email placeholder.

