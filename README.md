# SnapDrop

SnapDrop opens a visible-tab screenshot in a local editor. Crop it, add annotations, then download the image or save it to Google Drive. Record Screen opens a separate recorder for local WebM videos.

Screenshot processing runs in the browser and uploads go directly to your Drive via OAuth 2.0. The optional Gemini report prototype sends the notes you select through a local developer gateway. See [the privacy policy](screenshare-ext/store/PRIVACY.md).

---

## Features

- **Instant Tab Capture**: Capture the visible viewport of the active tab from the popup or via keyboard shortcut.
- **Google Drive Auto-Upload & Folder Creation**: Defaults to `snapdrop/photos`, supports nested paths (e.g. `Work/Screenshots/2026`), and auto-creates missing folders.
- **Folder Autocomplete**: Suggests existing folders from your Google Drive as you type.
- **Format selection.** Supports WebP (default), PNG and JPEG.
- **Drive access.** Uploads are private by default. In the editor, select “Let anyone with the link view this capture” to grant read access by link for that upload.
- **Local capture history.** Search the last 10 captures by filename, folder or date and copy their links again.
- **Synced Settings**: Saves your default folder and format in `chrome.storage.sync`.

---

## Project Structure

```text
chrome_Extension/
├── README.md
└── screenshare-ext/           # Load THIS folder as the unpacked Chrome extension
    ├── manifest.json          # Extension manifest (MV3, OAuth2 config, shortcuts)
    ├── background.js          # Service worker (capture, Drive API v3, history, shortcuts)
    ├── content.js             # Page overlay script
    ├── offscreen.html         # Offscreen document host
    ├── offscreen.js           # Offscreen clipboard & image helpers
    ├── popup/
    │   ├── popup.html         # Popup UI (onboarding, capture, history, settings)
    │   ├── popup.js           # Capture, recorder, report and history entry points
    │   └── popup.css          # Popup styling
    ├── icons/                 # Pre-generated extension icons (16, 32, 48, 128) & master_icon.png
    ├── generate-icons.js      # Node script to regenerate PNG icons from master_icon.png
    ├── package.json           # Icon generator dependencies (canvas)
    ├── key.pem                # Extension signing key matching manifest.json "key"
    └── store/
        ├── LISTING.md         # Chrome Web Store listing copy
        └── PRIVACY.md         # Privacy policy
```

---

## Prerequisites

1. **Google Chrome** (recommended over unbranded Chromium/Brave/Edge, because this extension uses `chrome.identity.getAuthToken()`, which relies on Chrome's built-in Google account sign-in).
2. **A Google Account** signed into your Chrome profile (with Chrome Sync / account sign-in enabled for `chrome.identity`).
3. **Git** (or download the repository as a ZIP).
4. **Google Cloud Project OAuth Client ID** (see [Step 2: Configure Google Drive OAuth](#step-2-configure-google-drive-oauth) if the bundled client ID is restricted to the original author's test users).
5. **Node.js (Optional)**: Only needed if you plan to modify `screenshare-ext/icons/master_icon.png` and regenerate icons. Pre-built icons are already included.

---

## Quick Start (All Platforms)

### Step 1: Clone the Repository

#### macOS / Linux (Terminal)
```bash
git clone https://github.com/Anupam2005-tech/snapdrop.git
cd snapdrop
```

#### Windows (PowerShell or Command Prompt)
```powershell
git clone https://github.com/Anupam2005-tech/snapdrop.git
cd snapdrop
```

*(Alternatively, download the ZIP from GitHub and extract it.)*

---

### Step 2: Configure Google Drive OAuth

`screenshare-ext/manifest.json` includes the original author's `oauth2.client_id` and a pinned `"key"`. If your Google account is not authorized on the author's OAuth consent screen (e.g., if the app is in **Testing** mode in Google Cloud), connecting Drive will fail with an OAuth access/verification error.

To use your own Google Cloud OAuth Client ID:

1. **Load the extension first** (see Step 3 below) and copy its **Extension ID** from `chrome://extensions` (for example, `abcdefghijklmnopqrstuvwxyzabcdef`).
   - *Tip:* Because `screenshare-ext/manifest.json` contains a `"key"` field, Chrome assigns the same Extension ID on every machine. If you want a fresh Extension ID, remove `"key"` from `screenshare-ext/manifest.json` and reload the extension first.
2. Open the [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
3. Enable the **Google Drive API**:
   - Go to **APIs & Services → Library**
   - Search for **Google Drive API** and click **Enable**.
4. Configure the **OAuth consent screen**:
   - Go to **APIs & Services → OAuth consent screen** (or **Google Auth Platform**).
   - Choose **External** (or Internal for Google Workspace).
   - Fill in app name (`SnapDrop`), support email, and developer contact email.
   - Add the two scopes used in `screenshare-ext/manifest.json`:
     - `https://www.googleapis.com/auth/drive.file`
     - `https://www.googleapis.com/auth/drive.metadata.readonly`
   - Under **Audience / Test users**, add the Google email address(es) you will sign in with.
5. Create the **OAuth 2.0 Client ID**:
   - Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
   - Set **Application type** to **Chrome Extension**.
   - Paste your **Extension ID** into the **Item ID** field and click **Create**.
6. Copy the generated **Client ID** and replace `oauth2.client_id` in `screenshare-ext/manifest.json`:
   ```json
   "oauth2": {
     "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
     "scopes": [
       "https://www.googleapis.com/auth/drive.file",
       "https://www.googleapis.com/auth/drive.metadata.readonly"
     ]
   }
   ```
7. Go back to `chrome://extensions` and click the **Reload** icon on the SnapDrop card.

---

### Step 3: Load the Unpacked Extension in Chrome

Follow the instructions for your operating system below. **Always select the `screenshare-ext` subfolder**, not the root repository folder.

#### macOS

1. Open **Google Chrome** and make sure you are signed into a Chrome profile with your Google account.
2. Navigate to `chrome://extensions` in the address bar.
3. Toggle **Developer mode** ON in the top-right corner.
4. Click **Load unpacked**.
5. In the Finder dialog, navigate to your cloned folder and select `snapdrop/screenshare-ext` (where `manifest.json` lives), then click **Select**.
6. Click the **Extensions** puzzle icon in Chrome's toolbar and pin **SnapDrop** for quick access.
7. **macOS Permissions & Notifications**:
   - To see error notifications from keyboard-shortcut captures, open **System Settings → Notifications → Google Chrome** and allow notifications.
   - Default capture shortcut on macOS: **`Cmd + Shift + S`**. You can customize this at `chrome://extensions/shortcuts`.

#### Windows

1. Open **Google Chrome** and sign into a Chrome profile with your Google account.
2. Navigate to `chrome://extensions` in the address bar.
3. Toggle **Developer mode** ON in the top-right corner.
4. Click **Load unpacked**.
5. Browse to `<your-clone-location>\snapdrop\screenshare-ext` and click **Select Folder**.
6. Click the **Extensions** puzzle icon in Chrome's toolbar and pin **SnapDrop**.
7. **Windows Notes & Shortcuts**:
   - Default capture shortcut on Windows: **`Ctrl + Shift + S`**. If another app or browser feature intercepts `Ctrl+Shift+S`, rebind it at `chrome://extensions/shortcuts`.
   - Ensure notifications for **Google Chrome** are enabled under **Windows Settings → System → Notifications** (and not blocked by Do Not Disturb / Focus Assist).

#### Linux

1. Open **Google Chrome** (note: `chrome.identity.getAuthToken()` requires official Google Chrome; open-source Chromium builds without Google API keys or browsers like Brave/Vivaldi generally cannot complete `getAuthToken()` OAuth flows).
2. Ensure you are signed into a Chrome profile with your Google account.
3. Navigate to `chrome://extensions` in the address bar.
4. Toggle **Developer mode** ON in the top-right corner.
5. Click **Load unpacked**.
6. Select `<your-clone-location>/snapdrop/screenshare-ext` and click **Open**.
7. Click the **Extensions** puzzle icon in Chrome's toolbar and pin **SnapDrop**.
8. **Linux Notes & Shortcuts**:
   - Default capture shortcut on Linux: **`Ctrl + Shift + S`**. Customize it at `chrome://extensions/shortcuts` if it conflicts with your desktop environment or window manager.
   - Desktop notifications depend on your DE notification daemon (`libnotify` / GNOME / KDE notifications).

---

### Step 4: Capture, edit or record

1. Open SnapDrop on a regular webpage and click **Capture Screenshot**. The screenshot opens in a panel over the webpage.
2. Drag with **Crop** to keep an area, or use **Draw**, **Arrow**, **Text** and **Cover** to annotate it. Undo and redo work across crops and annotations.
3. Choose PNG, JPEG or WebP. **Download image** saves locally. **Google Drive** opens upload options. **Save to Drive** asks for sign-in if needed and uploads the edited image to your chosen folder. Use a private folder unless you explicitly want link sharing.
4. For video, choose **Record Screen** in the popup. Click **Start recording**, select a source in the Chrome picker, then stop and download the silent WebM.
5. The capture shortcut (`Ctrl+Shift+S` or `Cmd+Shift+S`) opens the same editor. Use **Minimize** to collapse either panel and **Restore** to resume. Keep the page open until you save your work.

### Optional Gemini report prototype

Open **Write a bug report** from the popup to turn typed notes into an editable Markdown template. To test generation with Gemini, run the developer gateway on the same machine as Chrome:

1. Set `GEMINI_API_KEY` through your local secret manager or shell environment and set `GEMINI_MODEL` to a supported Gemini Pro model ID available to your API project. Check the model's pricing and quota before testing.
2. Generate a local access token with `openssl rand -hex 24` and set it as `SNAPDROP_GATEWAY_TOKEN`. Keep the Gemini key and access token out of source control.
3. Run `node server/gemini.mjs` with Node 22 or newer from the repository root. The service binds to `127.0.0.1:8787`. Set `SNAPDROP_REQUEST_LIMIT` to cap Gemini requests per server run (default 20).
4. Enter notes, review them, expand **Draft with Gemini**, paste the local access token, and select **Generate draft**. Allow Chrome's connection request for the local gateway.

The local gateway is for development. Public access needs a hosted HTTPS gateway with user authentication and durable quotas. Gemini output is an editable draft. Review it for accuracy before sharing.

### Browser compatibility without a paid backend

Desktop Google Chrome is the current target. Brave, Opera, and Edge can load many Chromium extensions, but SnapDrop depends on Chrome account integration for `chrome.identity.getAuthToken()`. Loading successfully is only the first check. Verify screenshot capture, Google sign-in, Drive upload, sharing permissions, clipboard and shortcuts in each browser.

1. Start with a local download mode. The capture and conversion flow can work without Drive sign-in or Gemini. Use the same capture and UI code on Chromium browsers. Add a browser adapter for clipboard, permissions and capture availability where the APIs differ.
2. Port Firefox separately with a Firefox manifest, background scripts in place of Chrome's extension service worker, and a normal extension document for clipboard work in place of `chrome.offscreen`. Test locally with Mozilla's `web-ext run` or Firefox's temporary add-on loader. Release Firefox builds need Mozilla signing, including builds distributed outside AMO. See the [MDN manifest reference](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/background) and [extension signing guide](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/).
3. To share Drive sign-in across browsers, prototype `identity.launchWebAuthFlow()` with a Google-supported OAuth client and a verified HTTPS callback. Check Google’s redirect and verification rules for each store build before relying on this approach. If using a web application OAuth client, exchange codes on the server and keep its client secret there. Review Google’s verification requirements for Drive metadata access, or redesign folder selection around narrower access. Local download is the path that avoids hosting and OAuth verification entirely.

Local development and manual browser testing can be done for free. Official store publishing, verified OAuth, and hosted services have separate terms and limits. Check the current requirements before promising free distribution or Drive support in every browser.

## Automated testing

From the repository root, run the Node 22+ tests for the capture worker and Gemini gateway:

```sh
node --test tests/capture.test.mjs tests/gateway.test.mjs
```

Run the full suite with Playwright and Chromium available:

```sh
SNAPDROP_CHROMIUM_PATH=/usr/bin/chromium node --test tests/*.test.mjs
```

If Playwright is missing, run `npm install --no-save --package-lock=false playwright` from the repository root. Set `SNAPDROP_CHROMIUM_PATH` to your Chromium binary. If you install the bundled browser with `npx playwright install chromium`, omit that variable.

The browser suite drives the real popup, screenshot editor, recorder and report editor in headless Chromium using mock extension APIs. Worker tests exercise the capture and clipboard message handlers with mock Chrome and Drive responses. Gateway tests start the actual HTTP server with a fake Gemini provider on an available local port. All suites run without API keys or a Google account.

### Website

The Next.js site is in `web/`. Run `npm ci` and `npm run dev` from that directory. Set `NEXT_PUBLIC_SITE_URL` to the verified production domain before building so canonical URLs, social links and the sitemap match the deployment. For production checks, run `npm run build`, `npm start`, then `node scripts/verify-live.mjs`. Set `SNAPDROP_WEB_URL=http://127.0.0.1:3000` when running the browser suite from the repo root to include production site navigation and logo checks.

The sitemap stays discoverable in `robots.txt` and the optional `llms.txt` is available by direct URL. Search engines and answer engines decide which pages to crawl and cite. The site describes current capabilities directly and labels roadmap items separately.

---

## Optional: Regenerating Extension Icons (Development)

The repository already includes pre-generated icons in `screenshare-ext/icons/` (`icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`). You only need Node.js if you want to regenerate icons from `screenshare-ext/icons/master_icon.png`.

Because `screenshare-ext/package.json` uses the native `canvas` (`^3.2.3`) package, installing dependencies from scratch may require native graphics libraries if prebuilt binaries are unavailable for your OS/Node version.

### macOS
```bash
# Install native dependencies (via Homebrew) if canvas needs to compile from source
brew install pkg-config cairo pango libpng jpeg giflib librsvg pixman

cd screenshare-ext
npm install
npm run icons
```

### Windows
1. Install [Node.js LTS](https://nodejs.org/).
2. If `npm install` cannot download a prebuilt `canvas` binary for your Node version, install **Visual Studio Build Tools** (with *"Desktop development with C++"*) and GTK/Cairo prerequisites per the [`node-canvas` Windows guide](https://github.com/Automattic/node-canvas/wiki/Installation:-Windows).
3. Run:
   ```powershell
   cd screenshare-ext
   npm install
   npm run icons
   ```

### Linux (Debian / Ubuntu)
```bash
# Install native build dependencies if canvas needs to compile from source
sudo apt-get update
sudo apt-get install -y build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev

cd screenshare-ext
npm install
npm run icons
```

*(For Fedora/RHEL: `sudo dnf install gcc-c++ cairo-devel pango-devel libjpeg-turbo-devel giflib-devel`.)*

---

## Troubleshooting

| Issue | Cause & Fix |
| :--- | :--- |
| **"OAuth2 not granted or revoked" / `bad client id` / Access blocked** | You are likely not listed as a Test User on the bundled OAuth Client ID, or you changed the Extension ID. Follow [Step 2](#step-2-configure-google-drive-oauth) to create your own Chrome Extension OAuth Client ID and update `screenshare-ext/manifest.json`. |
| **`getAuthToken` fails on Linux or non-Chrome browsers** | `chrome.identity.getAuthToken` requires official **Google Chrome** signed into a Chrome profile. It will not work in unbranded Chromium or most Chrome forks. |
| **Manifest error when loading unpacked** | Make sure you select the `screenshare-ext/` directory (which contains `manifest.json`), not the outer `snapdrop/` repository root. |
| **Keyboard shortcut (`Ctrl+Shift+S` / `Cmd+Shift+S`) does nothing** | Check `chrome://extensions/shortcuts` to confirm no OS or extension shortcut conflict exists, and ensure the active tab is a normal webpage (Chrome blocks extensions from capturing restricted pages like `chrome://*` or the Chrome Web Store). |
| **Capture fails on `chrome://` or blank pages** | Chrome's security model prevents `captureVisibleTab` on internal `chrome://` pages, `chrome-extension://` pages, and the Chrome Web Store. Test on any regular `https://` webpage. |


### SnapDrop 1.3 browser packages

Run `python3 scripts/package-extension.py --out /tmp/snapdrop-builds`. Extract the Chromium package and load its folder with developer mode in Chrome, Brave, Edge, Opera or Ulaa. For Firefox 140 or newer, extract the Firefox package and select its manifest in about:debugging → This Firefox → Load Temporary Add-on. A permanent Firefox installation requires Mozilla signing.

For Drive outside Google Chrome, register a Google OAuth **Web application** client with the exact URL returned by `chrome.identity.getRedirectURL()` in each installed extension's background console. Enable the Drive API and authorize your test accounts on the Google consent screen. Rebuild with `--web-client-id YOUR_PUBLIC_CLIENT_ID` and reload the extension. The client ID is public. The browser keeps the access token in session storage. Local image and video downloads require no account.

After stopping a recording, expand Google Drive to choose a folder, set link access and upload the WebM. The private default requires a private destination folder.

### Hosted bug reports

Deploy the Next.js site with its Node runtime. The popup and footer open the same `/report` page. Package the extension with `--report-site https://your-deployed-site` if its address differs from the default. Set `REPORT_RECIPIENT_EMAIL` privately in the website deployment and activate that mailbox with FormSubmit. FormSubmit receives the report text when the user clicks Send. Provider acceptance confirms submission, not inbox delivery.

Set `GEMINI_API_KEY` and `GEMINI_MODEL` on the website server to enable the sparkle action. Only text submitted for polishing goes to Gemini. Keep these variables server-only. The route limits body size and requests per server instance. For multiple instances configure a shared rate limit at your hosting edge.
