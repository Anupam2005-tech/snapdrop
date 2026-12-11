# SnapDrop Website & Extension Facts Audit

This is the discovery snapshot. See [verification](VERIFICATION.md) for the implemented checks and [owner review](REVIEW-NEEDED.md) for unresolved claims.

**Branch:** `fix/branding-seo-geo-google`  
**Audit Date:** 2026-12-11  
**Rule:** Every factual claim on `https://sdrop.org` must trace to verified source code or be flagged `[VERIFY]` in `REVIEW-NEEDED.md`.

| Claim | Page(s) | Verified? | Source `file:line` | Action |
| :--- | :--- | :--- | :--- | :--- |
| Product name is exactly `SnapDrop`; extension version is `1.4.2` | All | Yes | `screenshare-ext/manifest.json:3-4` | Standardize `SnapDrop` everywhere; read `version` from `screenshare-ext/manifest.json` at build time |
| Supported browsers: Chrome, Edge, Brave, Opera, Ulaa, Firefox 140+ | `/`, `/install`, `/features` | Yes | `scripts/package-extension.py:17-33`, `README.md:265` | Use exact 6-browser table; remove "Chrome only" language |
| Sign-in uses `openid` scope only and extracts opaque Google `sub` account ID (no name, email, or photo) | `/`, `/privacy`, `/docs/oauth` | Yes | `web/src/app/api/studio/[operation]/route.ts:81,106` | State `openid` scope accurately; flag `[VERIFY]` if Cloud Console consent screen displays anything else |
| Google Drive access uses `https://www.googleapis.com/auth/drive.file` only (for files/folders created or opened via Google Picker) | `/`, `/privacy`, `/docs/oauth` | Yes | `web/src/app/api/studio/[operation]/route.ts:79-80`, `web/src/app/api/studio/picker.ts:18-23` | Remove stale `drive.metadata.readonly` claims; state `drive.file` consistently |
| In extension v1.4.2, signing in with Google is required before opening Capture Screenshot or Record Screen; Drive access is requested separately on Save/Picker | `/`, `/privacy`, `/terms`, `/docs/oauth` | Yes | `screenshare-ext/popup/popup.js:49-51`, `screenshare-ext/background.js:282-310` | Add public-site clarity (`This website is public...`); explain extension sign-in honestly |
| SnapDrop backend runs on Vercel (`/api/studio/*`, `/api/report`) + Upstash Redis (PKCE state 5m, exchange code + short-lived Drive token 60s, hashed session 7d, feedback 90d, rate-limit counters 1m/1d) | `/privacy` | Yes | `web/src/app/api/studio/[operation]/route.ts:70-218`, `web/src/app/api/report/handler.ts:63-119` | Disclose Vercel + Upstash Redis storage and exact TTLs accurately in Privacy table |
| Bug reports submitted via `/report` are forwarded to Web3Forms (`WEB3FORMS_ACCESS_KEY`) | `/privacy`, `/report` | Yes | `web/src/app/api/report/handler.ts:111-140` | Disclose Web3Forms in Privacy table and add visible contact email (`[VERIFY]`) |
| Optional AI annotations are opt-in (off by default), send JPEG-scaled single screenshots/sampled frames (`<= 1280px`, `<= 730 KB` base64) to Cloudflare Workers AI (`@cf/google/gemma-4-26b-a4b-it`), and return text + box only | `/`, `/privacy`, `/terms`, `/faq` | Yes | `screenshare-ext/studio/vision.js:121-240`, `web/src/lib/vision-model.ts:1-71` | Remove stale Gemini copy; document Cloudflare Workers AI & no image/video generation |
| SnapDrop does NOT generate, edit, or synthesize images or video with AI | `/`, `/privacy`, `/terms`, `/faq` | Yes | `web/src/lib/vision-model.ts:30-71` | Explicitly state this in Home, Privacy, Terms, and FAQ |
| Plain screenshots export `WebP` (default), `PNG`, or `JPEG`; screenshots with voiceover and screen recordings export as a single browser-muxed `video/webm` (plus still `PNG` frame export from recordings) | `/`, `/features`, `/faq` | Yes | `screenshare-ext/studio/media-embed.js:158-390`, `screenshare-ext/background.js:12,363-378` | Document exact formats in `/features` HTML table |
| Browser limits: stroke width `1–28px`, annotation text size `12–72px`, note max `200` chars, local capture history max `10` items | `/features`, `/privacy` | Yes | `screenshare-ext/studio/editor.html:59,96,101`, `screenshare-ext/background.js:255` | Use exact verified limits on `/features` and `/privacy` |
| Default shortcut: `Ctrl+Shift+S` (Windows/Linux) and `Cmd+Shift+S` (macOS); conflicts with Firefox built-in Screenshots shortcut | `/features`, `/install`, `/faq` | Yes | `screenshare-ext/manifest.json:35-43` | Document per OS and note Firefox conflict |
| Website analytics & extension telemetry: None | `/privacy` | Yes | Codebase grep (`web/src`, `screenshare-ext`) | Explicitly state "None" in Privacy table |
| Browser store listings status | `/install`, `site.ts` | Pending (`[VERIFY]`) | `web/src/app/install/page.tsx:26-31` | Replace per-line "Store link pending" with single "Browser stores: coming soon" block |
| Free pricing (`$0`) | `/`, `/faq`, JSON-LD | `[VERIFY]` | `web/src/app/layout.tsx:96` | Flag for owner confirmation in `REVIEW-NEEDED.md` |
| Support email address | `/`, `/privacy`, `/terms`, `/report` | Missing (`[VERIFY]`) | Not present in `web/src/lib/site-config.ts` | Use `[VERIFY: support email]` placeholder/link to `/report` and flag in `REVIEW-NEEDED.md` |
| Header logo (`/icon.svg`) vs OG/manifest logo (`/snapdrop-logo.png`) vs OAuth consent screen logo | All | `[VERIFY]` | `web/src/app/icon.svg`, `web/public/snapdrop-logo.png` | Use unified purple "S" icon across header, favicon, apple-icon, and manifest; owner confirms exact match with Cloud Console |

