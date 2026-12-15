# Threat model: SnapDrop (Chrome extension + web + serverless backend)
<!-- threat-model-format: 1 -->

## System
SnapDrop is a Manifest V3 browser extension (`screenshare-ext/`) that captures visible tabs, opens an in-page/popup editor and recorder, and optionally uploads media to the user's Google Drive. A Next.js web app (`web/`) on Vercel serves the public site and `/api/studio/*` + `/api/report` serverless endpoints for Google OAuth exchange/session management, Drive token/picker brokering, Workers AI analysis, feedback storage, and bug-report delivery. Operators configure Google, Upstash Redis, Cloudflare Workers AI, Resend, and Turnstile via environment variables. Not shipped as runtime product code: `tests/`, `docs/`, `scripts/` packaging helpers, `screenshare-ext/store/` listing assets, `screenshare-ext/key.pem`, `server/` notes, and dev dependencies.

## Principals
- P1 Web visitor / report submitter: unauthenticated internet user of `sdrop.org` and `/api/report`. Controls: HTTP requests, report text/email, Turnstile token, origin/header values. Trusted for: nothing.
- P2 Active-tab page content: scripts/DOM of the webpage where the extension injects overlay/content scripts. Controls: page DOM/state and page-side messaging environment. Trusted for: nothing.
- P3 Signed-in extension user: authenticated SnapDrop/Google account holder using popup/editor/recorder. Controls: capture/record actions, folder/format/audience choices, AI opt-in, selected images/frames, feedback text, sign-out/delete actions. Trusted for: their own local browser context and their own Drive/account actions after explicit consent.
- P4 Google / Cloudflare / Resend / Upstash services: external OAuth, Drive/Picker, Workers AI, email, and Redis providers. Controls: OAuth tokens/claims, Drive metadata/files, AI responses, email acceptance, stored session/rate-limit records. Trusted for: service-specific responses within configured scopes/credentials (assumed).
- P5 Publisher/operator: deploys web app and manages secrets/config/store packages. Controls: env vars, deployment, extension package, store redirect allowlist, model/guidance/limits. Trusted for: correct configuration and secret handling.

## Assets
- A1 Google account binding and SnapDrop session tokens (session bearer, exchange codes, OAuth state/verifier, Drive refresh/access credentials).
- A2 User media and metadata: screenshots/recordings/thumbnails, selected Drive folder/file IDs, share links, local capture history/settings.
- A3 User-submitted report/feedback content and recipient inbox delivery.
- A4 Publisher secrets and quota/budget: Google/Resend/Cloudflare/Upstash/Turnstile keys, AI daily limits, service availability.
- A5 Extension integrity and least-privilege Drive access (only intended account/files/actions).

## Wanted
- W1 Session/OAuth confusion or token theft allowing one principal to act as another SnapDrop account or obtain Drive access. Where: S1, S5, S6. Why: breaks A1/A5 (assumed).
- W2 Unauthorized Drive exposure or upload target abuse (public sharing without intent, shared-folder/private-folder bypass, wrong account/file access). Where: S1, S4, S5. Why: exposes A2 (assumed).
- W3 Untrusted page or message injection causing data exfiltration, unintended capture/editor control, or privilege use of extension APIs. Where: S2, S3. Why: crosses extension trust boundary A2/A5 (assumed).
- W4 Backend request forgery/abuse bypassing origin, auth, rate limits, Turnstile, or quotas to leak data, spam reports, or consume paid AI/resources. Where: S5, S7, S8. Why: impacts A3/A4 (assumed).
- W5 Sensitive-data leakage through logs, storage, URLs, or shipped artifacts (secrets, tokens, report content, unintended media persistence). Where: S1, S2, S4, S5, S8, S9. Why: impacts A1-A4 (assumed).

## Not wanted

## Validation
- V1 A finding names the concrete entry point, reachable principal, controlled input, and code path to the affected operation (file + symbol).
- V2 Auth/session findings show how a request obtains, reuses, or confuses account/session/token state across extension and `/api/studio/*` handlers.
- V3 Drive exposure findings show the selected folder/file audience decision and the exact API call/path that creates, uploads, shares, or returns access.
- V4 Injection/XSS/message findings show untrusted data crossing a trust boundary and the sink (DOM, `postMessage`, extension messaging, HTML response, email body/headers, or API request).
- V5 Abuse/cost findings show a missing or bypassable control (origin, auth, rate limit, Turnstile, quota, size cap) with a reproducible request shape; DoS claims require an unauthenticated or low-privilege single-request amplification path (assumed).

## Surfaces
### S1 Popup onboarding/settings/history UI
- paths: `screenshare-ext/popup/popup.html`, `screenshare-ext/popup/popup.js`, `screenshare-ext/popup/*.css`
- reached by: P3, P2
- input: button clicks, folder/format settings, consent toggles, account action dialogs, history search/filter values, runtime message responses.
- invariants:
  - I1 Capture/record/save/sign-in actions are initiated by explicit user UI actions and routed through background message types, not page-controlled code. Enforced: `screenshare-ext/popup/popup.js` `startCapture`, `screenshare-ext/popup/popup.js` `signInButton.addEventListener`.
  - I2 Account deletion requires explicit confirmation text before dispatching delete action. Enforced: `screenshare-ext/popup/popup.js` `$('#delete-confirm').oninput`.
  - I3 History rendering only exposes Drive links for recognized `drive.google.com` URLs and uses DOM APIs/text content for dynamic values. Enforced: `screenshare-ext/popup/popup.js` `renderHistory`.
- sinks: `chrome.runtime.sendMessage`, `chrome.storage.*`, clipboard write, `window.open`/anchor navigation.

### S2 Extension background service worker
- paths: `screenshare-ext/background.js`, `screenshare-ext/studio/transfers.js`, `screenshare-ext/clipboard.js`, `screenshare-ext/offscreen.*`
- reached by: P3, P2
- input: runtime messages, command shortcuts, sender URL/tab identity, OAuth redirect results, Drive/API responses, stored session/settings/history, staged blobs.
- invariants:
  - I4 Studio AI/feedback/withdraw requests are accepted only from extension pages with expected URLs and supported operations. Enforced: `screenshare-ext/background.js` `handleMessage` (`STUDIO_REQUEST` case).
  - I5 Editor capture/close/retake messages are bound to known editor tab/session/claim/document/frame state. Enforced: `screenshare-ext/background.js` `editorRequest`.
  - I6 Drive upload defaults to private and rejects non-owner/shared folder permissions unless link sharing is explicitly requested. Enforced: `screenshare-ext/background.js` `requirePrivateFolder`, `screenshare-ext/background.js` `saveEditedImage`.
  - I7 OAuth web-auth flow accepts only the extension redirect URL and validated code/folder responses; account changes invalidate stale session use. Enforced: `screenshare-ext/background.js` `authorize`, `screenshare-ext/background.js` `requireSession`.
- sinks: `fetch` to `sdrop.org`/Google APIs, `chrome.tabs.captureVisibleTab`, `chrome.scripting.executeScript`, `chrome.identity.launchWebAuthFlow`, `chrome.storage.*`, IndexedDB transfer store, clipboard/notifications.

### S3 Injected overlay/content scripts and editor/recorder pages
- paths: `screenshare-ext/content.js`, `screenshare-ext/overlay.js`, `screenshare-ext/studio/*.html`, `screenshare-ext/studio/*.js`
- reached by: P2, P3
- input: runtime messages from background, `window.postMessage` events, page DOM context, user edits/recording controls, selected media frames.
- invariants:
  - I8 Overlay accepts `postMessage` only from the extension origin and the expected iframe window before acting. Enforced: `screenshare-ext/content.js` `window.addEventListener`.
  - I9 Screenshot overlay only handles editor messages for the active claim and focuses/locks UI without exposing privileged extension APIs to page scripts. Enforced: `screenshare-ext/overlay.js` `chrome.runtime.onMessage.addListener`.
  - I10 AI analysis is opt-in per account and sends only selected frame/image payloads through background-mediated studio requests (no direct secret-bearing provider call from extension). Enforced: `screenshare-ext/studio/vision.js` `mountVision`, `screenshare-ext/studio/vision.js` `analyze`.
- sinks: DOM insertion/shadow DOM UI, iframe loading of extension pages, `window.postMessage`, `chrome.runtime.sendMessage`, media capture/canvas encoding.

### S4 Drive upload and sharing pipeline
- paths: `screenshare-ext/background.js`, `screenshare-ext/studio/transfers.js`
- reached by: P3, P4
- input: edited screenshot/recording blob, folder selection/path, share/audience choice, Drive API responses.
- invariants:
  - I11 Uploaded media type is constrained for recordings and file IDs/folder IDs are validated before use. Enforced: `screenshare-ext/background.js` `saveRecording`, `screenshare-ext/background.js` `pickDriveFolder`.
  - I12 Drive API requests use bearer tokens from studio session exchange and retry only after token invalidation on 401. Enforced: `screenshare-ext/background.js` `driveFetch`, `screenshare-ext/background.js` `getAuthToken`.
  - I13 Staged transfer blobs are one-use, owner-checked, and expired entries are cleaned. Enforced: `screenshare-ext/studio/transfers.js` `stageImage`, `screenshare-ext/studio/transfers.js` `takeImage`, `screenshare-ext/studio/transfers.js` `clearExpired`.
- sinks: Google Drive/Picker endpoints, local IndexedDB/session/local storage, clipboard.

### S5 Studio OAuth/session/account API
- paths: `web/src/app/api/studio/[operation]/route.ts`, `web/src/app/api/studio/accounts.ts`
- reached by: P1, P3, P4, P5
- input: query params (`redirect`, `challenge`, `state`, `purpose`), JSON payloads, bearer tokens, OAuth callback params, env config.
- invariants:
  - I14 Login redirect/challenge and picker redirect are validated against registered HTTPS extension redirect URLs and proof format before issuing OAuth flows/codes. Enforced: `web/src/app/api/studio/[operation]/route.ts` `GET` (`login`/`callback`), `web/src/app/api/studio/[operation]/route.ts` `registered`.
  - I15 OAuth state/exchange/picker tickets are single-use, short-lived Redis records bound to verifier/challenge/session hash. Enforced: `web/src/app/api/studio/[operation]/route.ts` `GET`/`POST`, `web/src/app/api/studio/accounts.ts` `redis`.
  - I16 Session-bearing operations require a valid bearer session; drive-token/picker-ticket require active session and account-bound stored refresh credential. Enforced: `web/src/app/api/studio/[operation]/route.ts` `POST`, `web/src/app/api/studio/accounts.ts` `sessionFor`.
  - I17 Drive refresh credentials are encrypted with server-side key material before Redis storage and decrypted only for the bound account. Enforced: `web/src/app/api/studio/accounts.ts` `sealRefreshToken`, `web/src/app/api/studio/accounts.ts` `openRefreshToken`.
- sinks: Google OAuth/Drive token endpoints, Redis/Upstash, JSON responses, redirect responses.

### S6 Drive folder picker endpoint
- paths: `web/src/app/api/studio/picker.ts`, `web/src/app/api/studio/[operation]/route.ts`
- reached by: P3, P4
- input: picker ticket, redirect URL, Drive access token, Google Picker responses.
- invariants:
  - I18 Picker page is served only for a valid, unexpired ticket mapped to an active session and registered redirect. Enforced: `web/src/app/api/studio/[operation]/route.ts` `GET` (`picker`).
  - I19 Picker HTML escapes config and uses a per-response nonce/CSP limiting scripts/frames/connections. Enforced: `web/src/app/api/studio/picker.ts` `pickerPage`.
- sinks: HTML response, Google Picker JS/API, redirect back to extension.

### S7 AI analysis and feedback endpoints
- paths: `web/src/app/api/studio/[operation]/route.ts`, `web/src/lib/vision-model.ts`, `web/src/app/api/studio/accounts.ts`
- reached by: P3, P4, P5
- input: bearer session, provider name, base64 JPEG image, feedback/withdraw IDs and text, env limits/guidance.
- invariants:
  - I20 Analyze/feedback/withdraw require authenticated session and account-consistent extension routing; analyze requires expected provider and enabled AI. Enforced: `screenshare-ext/background.js` `handleMessage` (`STUDIO_REQUEST`), `web/src/app/api/studio/[operation]/route.ts` `POST`.
  - I21 Feedback is bounded, rate-limited per account/day window, and withdraw deletes account-scoped feedback keys. Enforced: `web/src/app/api/studio/[operation]/route.ts` `POST` (`feedback`/`withdraw`), `web/src/app/api/studio/accounts.ts` `saveFeedback`.
  - I22 Vision requests use server-side Workers AI credentials, bounded prompt/output handling, and JSON parsing with field validation. Enforced: `web/src/lib/vision-model.ts` `workersAiCredentials`, `web/src/lib/vision-model.ts` `inspectFrame`.
- sinks: Cloudflare Workers AI API, Redis/Upstash, JSON responses.

### S8 Bug report endpoint
- paths: `web/src/app/api/report/route.ts`, `web/src/app/api/report/handler.ts`, `web/src/app/report/*`
- reached by: P1, P4, P5
- input: report JSON (`text`, `email`, `action`, `turnstileToken`), Origin/Host/forwarded headers, env secrets.
- invariants:
  - I23 Report handler rejects non-JSON, bad origin, oversized payloads, invalid email/text/action, and missing/invalid Turnstile when configured. Enforced: `web/src/app/api/report/handler.ts` `handleReport`.
  - I24 Report submission is rate-limited before external email delivery and uses server-side Resend credentials. Enforced: `web/src/app/api/report/handler.ts` `checkRateLimit`, `web/src/app/api/report/handler.ts` `handleReport`.
- sinks: Upstash rate-limit Redis, Turnstile verify API, Resend email API, JSON responses.

### S9 Build/release/config and public site deployment
- paths: `scripts/package-extension.py`, `web/next.config.ts`, `web/scripts/security-check.mjs`, `web/package.json`, `screenshare-ext/manifest.json`
- reached by: P5
- input: build args/env vars, manifest/source files, deployment config, store packaging options.
- invariants:
  - I25 Extension packaging includes an allowlisted runtime asset set and rewrites site/report URLs for target builds. Enforced: `scripts/package-extension.py` `assets`, `scripts/package-extension.py` archive loop.
  - I26 Web security/static checks require key security headers and block unsafe source patterns before build. Enforced: `web/scripts/security-check.mjs` required header/pattern checks.
- sinks: release ZIP artifacts, deployed web config/headers, published extension package.

## Global invariants
- G1 Secrets and service credentials are server-side/operator config inputs and must not be emitted to clients or committed runtime logs beyond minimal operational errors. Enforced: `web/src/app/api/studio/[operation]/route.ts` env reads, `web/src/app/api/report/handler.ts` env reads, `web/src/lib/vision-model.ts` `workersAiCredentials`.
- G2 Cross-account actions require an authenticated SnapDrop session bound to the same Google account for extension Drive/AI operations. Enforced: `screenshare-ext/background.js` `requireSession`, `screenshare-ext/background.js` `signInStudio`, `web/src/app/api/studio/[operation]/route.ts` `POST` (`exchange`/session checks).
- G3 Browser-to-extension privileged operations are mediated by extension runtime messaging and sender/state checks, not by arbitrary webpage scripts. Enforced: `screenshare-ext/background.js` `handleMessage`, `screenshare-ext/background.js` `editorRequest`, `screenshare-ext/content.js` message handlers.
