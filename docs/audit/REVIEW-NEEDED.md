# Items Requiring Owner Verification & Legal Review (`[VERIFY]`)

Please review and confirm each item below before merging/resubmitting to Google Cloud OAuth verification:

1. **Support / Contact Email (`supportEmail`):**
   - No official support email exists in `site-config.ts`. Currently marked `[VERIFY: support email]` in `web/src/config/site.ts` and linked to `/report` as fallback. Please provide your public support email (e.g. `support@sdrop.org` or `bhowmikanupam33@gmail.com`) so it displays verbatim on `/`, `/privacy`, `/terms`, `/report`, and the footer.

2. **Pricing (`$0` / Free):**
   - `SoftwareApplication` JSON-LD and `/faq` state SnapDrop is free. Please confirm SnapDrop has no paid tiers or planned paywalls before keeping `"Free"` / `price: "0"`.

3. **OAuth Consent Screen Logo Asset:**
   - The website uses `web/src/app/icon.svg` (purple "S") for header & favicon, and `web/public/snapdrop-logo.png` (192x192 PNG) for `manifest.webmanifest` and OpenGraph images. Please verify that the purple "S" icon uploaded to Google Cloud Console → OAuth Branding matches `web/public/snapdrop-logo.png` / `web/src/app/icon.svg`.

4. **OAuth Sign-In Scope & User Profile Fields:**
   - Code (`web/src/app/api/studio/[operation]/route.ts:81,106`) requests only `["openid"]` for sign-in and reads only `sub` (opaque Google account ID)—NOT `name`, `email`, or `photo`. Please confirm your Cloud Console Data Access scopes match `openid` + `https://www.googleapis.com/auth/drive.file` only.

5. **Third-Party Processors & Retention (Legal Review):**
   - **Privacy Policy (`/privacy`)** and **Terms (`/terms`)** were written to match the codebase (`Vercel`, `Upstash Redis`, `Cloudflare Workers AI`, `Formspree`, `Google Drive API`). Please review all legal wording (including Acceptable Use, NCII ban, Children's Privacy, Disclaimers, and Retention windows) with legal counsel if needed.

6. **Store Links & GitHub Releases:**
   - `CHROME_STORE_URL`, `EDGE_STORE_URL`, `OPERA_STORE_URL`, `FIREFOX_STORE_URL` are unset, and no GitHub Release ZIPs exist yet. Once published/released, set the URLs in `web/src/config/site.ts` (or env) and upload prebuilt `SnapDrop-<version>-chromium.zip` and `SnapDrop-<version>-firefox.zip` to GitHub Releases.

7. **Hosting & Domain Configuration (Manual Dashboard Actions):**
   - Verify `sdrop.org` (DNS TXT) in Google Search Console under the Google Cloud project owner's account.
   - Fix `https://www.sdrop.org` (`HTTP 502`) in Vercel Project → Settings → Domains so `www.sdrop.org` performs a `301`/`308` redirect to `https://sdrop.org`.
   - Ensure Vercel Attack Challenge Mode / Bot Protection is disabled for Googlebot / `Google-InspectionTool`.
   - Update README intro and GitHub repository description to match `SnapDrop: screenshots that explain themselves.`

