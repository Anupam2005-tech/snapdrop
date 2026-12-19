# Move SnapDrop to Cloudflare Workers and D1

The Worker uses OpenNext and the `SNAPDROP_DB` D1 binding. SnapDrop keeps its Google OAuth client, callback at `https://sdrop.org/api/studio/callback`, and store extension IDs. D1 stores the same opaque session token hashes and encrypted Drive refresh credentials. Keep the existing `STUDIO_DRIVE_TOKEN_KEY` when switching hosts.

## Rehearse locally and on preview

- From `web/`, run `npm ci`, `npm run d1:local`, `npm run build:cloudflare`, and `npm run preview:cloudflare`. See the configured port in Wrangler's output.
- Create separate D1 databases named `snapdrop-preview` and `snapdrop`. Replace the two example database IDs in `web/wrangler.jsonc` with the corresponding Cloudflare IDs. Apply the schema with `npx wrangler d1 migrations apply SNAPDROP_DB --remote` in preview and add `--env production` for production.
- Configure the public build settings from the current deployment, including the store URLs, support email, demo upload date, and Turnstile site key. On the Worker, set Google OAuth credentials, `EXTENSION_REDIRECT_URLS`, `GOOGLE_PROJECT_NUMBER`, `GOOGLE_PICKER_API_KEY`, `STUDIO_DRIVE_TOKEN_KEY`, Workers AI credentials and quota, `TURNSTILE_SECRET` (or the existing `TURNSTILE_SECRET_KEY`), `TURNSTILE_HOSTNAMES`, `RESEND_API_KEY`, and report sender and recipient. Store credentials as Worker secrets. See [Studio deployment](STUDIO-RELEASE.md) for the credential names and values. Use separate OAuth and Turnstile preview settings and register the exact preview callback and host.
- Set the preview Worker's `STUDIO_OAUTH_ORIGIN` to its HTTPS origin and register that origin plus `/api/studio/callback` in the preview Google OAuth client. Production defaults to `https://sdrop.org` unless you set a different origin.
- Deploy preview with `npm run deploy:cloudflare` after building. Use synthetic accounts to test sign-in, picker, Drive save and refresh, sign-out on one browser, deletion on two browsers, optional AI feedback, and verified delivery for both website forms. Check that the public routes, CDN assets, sitemap, canonical URLs, and headers behave as expected.

## Cut over production

1. Deploy the production Worker without attaching `sdrop.org` yet. Confirm that `SNAPDROP_STORAGE=d1` and its database ID points at the empty production D1 database. Keep the Worker URL separate while you rehearse. Use `npm run deploy:cloudflare -- --env production`.
2. Pause SnapDrop backend writes on the old Vercel deployment with `SNAPDROP_MAINTENANCE=1` and redeploy that setting once the current backend includes maintenance support. Finish any pending account deletions before pausing. Wait at least five minutes after the pause takes effect for sign-in states and the report rate-limit window to expire.
3. From the repo root, export using the production Redis credentials already configured in the shell. Run `node scripts/export-upstash-to-d1.mjs /secure/path/snapdrop-import.sql`. The tool reads Redis and creates a private SQL file. It prints counts only. Keep the file outside the repo because it contains account IDs, session hashes, and encrypted credentials.
4. From `web/`, run `npx wrangler d1 execute SNAPDROP_DB --env production --remote --file /secure/path/snapdrop-import.sql`. The target must be empty before the final import. Compare the imported counts with the export and confirm a known session still resolves with the same credentials. The import can infer accounts from current sessions. Older starting dates and accounts without sessions have no reliable historical record.
5. Once smoke tests pass, attach `sdrop.org` to the production Worker through its Cloudflare **Domains & Routes** settings. Verify the exact existing OAuth callback works at the live URL and monitor form delivery, sign-in, Drive access and account deletion. Keep the old backend paused. If a problem appears after D1 accepts writes, roll back to a D1-compatible Worker version or pause writes while fixing it.
6. Archive or remove the private import file using your existing retention policy. Retire Vercel and the old Upstash data only after the cutover is verified and removal is approved.

## View signed-in accounts

In **Cloudflare → Workers & Pages → D1 → snapdrop → Console**, run `SELECT COUNT(*) AS users FROM accounts;`. For account IDs and activity, run `SELECT id, first_sign_in, last_sign_in FROM accounts ORDER BY last_sign_in DESC LIMIT 100;`. Dates are Unix milliseconds and may be empty on imported rows until sign-in is observed. Account deletion removes the account from the count. The database has no public user-list endpoint.

SnapDrop keeps Google Drive files in the user's Drive when they delete their SnapDrop account. A short-lived deletion receipt supports retries. The Worker removes expired sign-in tokens, receipts, deletion markers, feedback, and rate counters hourly.
