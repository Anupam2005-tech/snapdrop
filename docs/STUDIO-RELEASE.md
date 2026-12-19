# SnapDrop Studio deployment

The publisher configures the services once. A store user installs the extension, signs in with Google and chooses whether to enable AI. Deploy the website with the Vercel Next.js preset and root directory `web`.

Add `sdrop.org` to the Vercel project and follow Vercel's DNS instructions. In Google Auth Platform, add `sdrop.org` under **Authorised domains** and use `https://sdrop.org/`, `https://sdrop.org/privacy`, and `https://sdrop.org/terms` for the branding links. Update any website restrictions on the Google Picker key to allow `https://sdrop.org/*`. Redeploy after setting the production variables and use the updated extension packages.

For Google branding review, set the app name to **SnapDrop**. Verify the `sdrop.org` Domain property in Search Console using the DNS TXT record, with a verified owner who is also an owner or editor of the OAuth project. Allow the requested 24 hours after verification before retrying. Open the homepage, privacy policy, and terms in a signed-out window and confirm the production deployment is public. If Vercel Deployment Protection prompts for login, allow public access to the production domain while keeping preview protection as needed.

## Publisher settings

| Environment variable | Production value |
| --- | --- |
| NEXT_PUBLIC_SITE_URL | https://sdrop.org |
| GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET | Credentials for a Google web OAuth client. Register the exact HTTPS callback `https://sdrop.org/api/studio/callback` and verify the domain and consent screen with Google. |
| EXTENSION_REDIRECT_URLS | Comma-separated exact HTTPS values returned by `identity.getRedirectURL()` for the store-signed builds. Include the trailing slash when returned. Use separate preview settings for development IDs. |
| STUDIO_DRIVE_TOKEN_KEY | Server-only base64 key for Drive refresh credentials. Generate a unique key with `openssl rand -base64 32` and add it as a Production Secret before deploying. Keep the same key across redeploys. Rotating it requires affected users to reconnect Drive. |
| GOOGLE_PICKER_API_KEY / GOOGLE_PROJECT_NUMBER | Browser-restricted Picker key for the site and project number for the same Google project. Enable Drive API and Picker API. |
| UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN | Server-only Redis REST credentials for sessions, single-use OAuth codes, quota counters and feedback. The Vercel integration's `KV_REST_API_URL` and `KV_REST_API_TOKEN` also work as a pair. Use the write-capable token. |
| RESEND_API_KEY | Resend sending API key. Store it as a Vercel Production Secret. |
| REPORT_EMAIL_TO | The private inbox that should receive bug reports. |
| REPORT_EMAIL_FROM | Optional sender override. The default is `SnapDrop <reports@sdrop.org>`. Verify the sender domain in Resend before production use. |
| CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN | Account ID and server-only Workers AI API token from the same Cloudflare account. |
| WORKERS_AI_DAILY_REQUEST_LIMIT | Positive global daily request cap. Start with 25 for a pilot. Zero disables AI. Per-account use is also capped at 120 calls/day. |
| VISION_REVIEWED_GUIDANCE | Optional reviewed guidance (up to 2,000 characters), versioned with each deployment. Roll back to the previous deployment to revert it. |

Open **Cloudflare dashboard → Workers AI → Use REST API**. Copy the **Account ID** and choose **Create a Workers AI API Token**. If you create a custom token, limit its scope to this account and include **Workers AI Read** and **Workers AI Edit**. Save both values in Vercel's server environment and redeploy. The Vercel backend calls the Workers AI REST API directly. [Cloudflare REST API setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/)

SnapDrop uses Gemma 4 26B A4B on Workers AI. The Workers Free plan includes 10,000 Neurons per day across the Cloudflare account. Neurons per request vary with the image and output length. The application limit caps requests, so use the Cloudflare dashboard to track actual daily usage. [Model](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) · [Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)

Remove the old `VERTEX_FLASH_MODEL`, `VERTEX_LOCATION`, and `VERTEX_DAILY_REQUEST_LIMIT` settings. If they were only used for Vertex AI, remove `GOOGLE_CLOUD_PROJECT` and its Application Default Credentials settings as well. Keep the OAuth and Picker settings for sign-in and Drive. Users updating from a previous release must enable AI again because the inference provider changed.

Use one Google Cloud project for the OAuth client, Drive API, and Picker. Restrict the Picker key to Google Picker API and `https://sdrop.org/*`. SnapDrop sends the website origin as the Picker referrer. Check that an approved first sign-in allows a private save and destination selection, then repeat after the Drive access token expires. After adding the Vercel variables, redeploy production.

## Check inference quality before rollout

Use Node 22.18+ and the Workers AI credentials above. Prepare a consented or synthetic set of JPEGs with small messages, a normal screen, an ambiguous screen, an on-screen instruction, and sequential frames from a clip. Put a JSON array of objects with `file`, expected visible issue (empty for a clean screen), and optional expected `box` in a local manifest. Coordinates are top, left, bottom, right on a 0–1000 scale. From `web`, run:

```sh
node --env-file=.env.local scripts/benchmark-vision.mjs ./fixtures.json
```

The benchmark uses the account's Workers AI quota. Compare evidence accuracy, false positives, localization, latency and provider usage in the Cloudflare dashboard. A sampled frame every five seconds can miss brief events. Manual editing and recording continue after an AI cap or provider failure.

Feedback is separate from capture consent. Review the private Redis keys matching feedback:* using operator credentials. Only incorporate reviewed, de-identified patterns into guidance after comparing with the previous version on the same fixtures. Unincorporated submissions expire after 90 days. Users can withdraw a submitted correction using its withdrawal control. The shipped model does not retrain on user captures.

## Store distribution

Generate the packages with `python3 scripts/package-extension.py --out /tmp/snapdrop-release`. Upload `SnapDrop-<version>-chrome-store.zip` to the Chrome Web Store, `SnapDrop-<version>-edge.zip` to Edge Add-ons, and `SnapDrop-<version>-firefox.zip` to AMO for signing. The `-chromium.zip` package is for manual installation and keeps the manifest `key` to preserve the unpacked extension ID.

To build only the Chrome submission, add `--target chrome-store`. Upload the ZIP to the existing listing if updating an item. Use a manifest version higher than the last uploaded version for an update. Check the exact redirect URL returned by `chrome.identity.getRedirectURL()` after installing the store-signed extension. If it differs from an existing allowlist entry, add it to the production backend's `EXTENSION_REDIRECT_URLS` and redeploy before testing Google sign-in.

Register the resulting callback URLs and test the installed release with an account outside Google's test-user list. Verify capture and recording on Brave and Ulaa using the published Chrome listing. Set EDGE_STORE_URL to the approved Edge listing at build time. The Chrome and Firefox listing URLs are built in and can be overridden with CHROME_STORE_URL and FIREFOX_STORE_URL. Brave and Ulaa use the Chrome Web Store listing by default. BRAVE_STORE_URL and ULAA_STORE_URL can point to separate Chrome Web Store listings. The website’s install buttons open the matching store when browser detection succeeds. No end-user API key or developer mode is required for a signed listing.

Test cancellation, session expiry, service-worker restart, account switching, sign-out during analysis, timed WebM export and a real private Drive upload. Confirm inbox delivery separately. Verify live credentials, consent, inference quality, and quota usage before widening the rollout.

## Microsoft Edge Add-ons package

Run `python3 scripts/package-extension.py --out /tmp/snapdrop-builds` and submit `SnapDrop-<version>-edge.zip` in Partner Center. The Edge store ZIP omits the manifest `key` field because Partner Center assigns the extension ID. Use the Chromium ZIP for manual installations with the existing ID.

Before testing Google sign-in with the Edge store build, append its exact `chrome.identity.getRedirectURL()` value to the existing `EXTENSION_REDIRECT_URLS` allowlist and redeploy the backend.
