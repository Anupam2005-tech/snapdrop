# SnapDrop Studio deployment

The publisher configures the services once. A store user installs the extension, signs in with Google and chooses whether to enable AI. Deploy the website with the Vercel Next.js preset and root directory `web`.

## Publisher settings

| Environment variable | Production value |
| --- | --- |
| NEXT_PUBLIC_SITE_URL | https://snapdrop.runs-on.dev |
| GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET | Credentials for a Google web OAuth client. Register the exact HTTPS callback `https://snapdrop.runs-on.dev/api/studio/callback` and verify the domain and consent screen with Google. |
| EXTENSION_REDIRECT_URLS | Comma-separated exact HTTPS values returned by `identity.getRedirectURL()` for the store-signed builds. Include the trailing slash when returned. Use separate preview settings for development IDs. |
| GOOGLE_PICKER_API_KEY / GOOGLE_PROJECT_NUMBER | Browser-restricted Picker key for the site and project number for the same Google project. Enable Drive API and Picker API. |
| UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN | Server-only Redis REST credentials for sessions, single-use OAuth codes, quota counters and feedback. |
| FORMSPREE_FORM_ID | xvkrgbab. Verify the notification inbox in Formspree. |
| GOOGLE_CLOUD_PROJECT / VERTEX_LOCATION | Vertex project and supported model location. Use global when available. |
| VERTEX_FLASH_MODEL | Exact supported Gemini Flash vision model ID validated for this project. Leave unset to disable analysis. |
| VERTEX_DAILY_REQUEST_LIMIT | Positive global daily request cap. Zero disables AI. Per-account use is also capped at 120 calls/day. Requests incur Google Cloud charges. |
| VISION_REVIEWED_GUIDANCE | Optional reviewed guidance (up to 2,000 characters), versioned with each deployment. Roll back to the previous deployment to revert it. |

Enable Vertex AI API and provide Application Default Credentials for a service account with Vertex AI access. On Vercel use workload identity federation or a publisher-managed credential file accessible to the server-side Google auth library. Secrets and service-account keys belong outside the extension ZIP and outside git. Configure Google billing and quota alerts independently of the application request limit.

## Check inference quality before rollout

Use Node 22.18+ and authenticated Google Cloud ADC. Prepare a consented or synthetic set of JPEGs with small messages, a normal screen, an ambiguous screen, a malicious on-screen instruction, and sequential frames from a clip. Put a JSON array of objects with `file`, expected visible issue (empty for a clean screen), and optional expected `box` in a local manifest. Coordinates are top, left, bottom, right on a 0–1000 scale. Set VERTEX_FLASH_MODEL and VERTEX_PRO_MODEL to the exact models available in your project. From web run:

```sh
node scripts/benchmark-vision.mjs ./fixtures.json
```

The benchmark calls both models and incurs inference charges. Compare evidence accuracy, false positives, localization, latency and provider usage in Cloud Billing. Enable screenshots for a preview cohort before recording analysis. A sampled frame every five seconds can miss brief events. Manual editing and recording continue after an AI cap or provider failure.

Feedback is separate from capture consent. Review the private Redis keys matching feedback:* using operator credentials. Only incorporate reviewed, de-identified patterns into guidance after comparing with the previous version on the same fixtures. Unincorporated submissions expire after 90 days. Users can withdraw a submitted correction using its withdrawal control. The shipped model does not retrain on user captures.

## Store distribution

Generate both submission ZIPs with `python3 scripts/package-extension.py --out /tmp/snapdrop-release`. Upload Chromium to Chrome Web Store, Edge Add-ons and Opera Add-ons. Submit Firefox to AMO for signing. Register the resulting callback URLs and test the installed release with an account outside Google's test-user list. Verify capture and recording on Brave and Ulaa using the published Chromium listing. Set CHROME_STORE_URL, EDGE_STORE_URL, OPERA_STORE_URL and FIREFOX_STORE_URL to their approved listings, then rebuild the site. The install page displays availability for each store. No end-user API key or developer mode is required for a signed listing.

Test cancellation, session expiry, service-worker restart, account switching, sign-out during analysis, timed WebM export and a real private Drive upload. Confirm inbox delivery separately. Keep Vertex disabled until live credentials, consent, quality and spend have been verified.
