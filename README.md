# SnapDrop

SnapDrop opens a visible-tab screenshot in a local editor. Crop it, add annotations, then download the image or save it to Google Drive. Record Screen opens a separate recorder for local WebM videos.

Screenshot processing runs in the browser and uploads go directly to your Drive via OAuth 2.0. Cloudflare Workers AI can annotate captures with consent. Resend handles bug reports. See [the privacy policy](screenshare-ext/store/PRIVACY.md).

## Install SnapDrop 1.4.8

| Browser | Install |
| --- | --- |
| Chrome, Brave, and Ulaa | [Chrome Web Store](https://chromewebstore.google.com/detail/snapdrop/fkedghbhemhmiejepkmgmokocaniolbf) |
| Microsoft Edge | [SnapDrop installation page](https://sdrop.org/install#browsers) |
| Firefox 140+ | [Mozilla Add-ons](https://addons.mozilla.org/en-US/firefox/addon/snapdrop/) |

Open the extension after installing and sign in with Google. For local builds, see [Build the 1.4.8 packages](#build-the-148-packages).

---

## Features

- **Capture area.** Select part of the visible tab before annotating.
- **Shapes and covers.** Add colored outlines or opaque covers with a rectangle, square, circle, ellipse, or triangle.
- **Shortcuts.** Use Alt/Option + Shift + A to select an area and Alt/Option + Shift + R to open the recorder. The browser prompts you to choose what to share. Press T for Text, X for Cover, or S for Shape in the editor.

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

1. **Google Chrome** for the unpacked development steps below. See the install table for other browsers.
2. **A Google Account** to sign in from the extension.
3. **Git** (or download the repository as a ZIP).
4. A configured publisher backend for Google sign-in.
5. **Node.js (Optional)**: Only needed if you plan to modify `screenshare-ext/icons/master_icon.png` and regenerate icons. Pre-built icons are already included.

---

## Development quick start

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

### Step 2: Configure publisher sign-in

Follow [Studio deployment](docs/STUDIO-RELEASE.md) for OAuth, Google Picker, Cloudflare Workers AI and store distribution. Store users only sign in with Google.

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

1. Open **Google Chrome**.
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

### Bug reports

The hosted form sends text privately through Resend. AI is available in annotation tools after opt-in.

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

See [Cloudflare migration](docs/CLOUDFLARE-MIGRATION.md) for Workers hosting, the D1 import, and account counts.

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
| **"OAuth2 not granted or revoked" / `bad client id` / Access blocked** | You are likely not listed as a Test User on the bundled OAuth Client ID, or you changed the Extension ID. Check the publisher backend settings and the extension callback URL using [Step 2](#step-2-configure-publisher-sign-in). |
| **Manifest error when loading unpacked** | Make sure you select the `screenshare-ext/` directory (which contains `manifest.json`), not the outer `snapdrop/` repository root. |
| **Keyboard shortcut (`Ctrl+Shift+S` / `Cmd+Shift+S`) does nothing** | Check `chrome://extensions/shortcuts` to confirm no OS or extension shortcut conflict exists, and ensure the active tab is a normal webpage (Chrome blocks extensions from capturing restricted pages like `chrome://*` or the Chrome Web Store). |
| **Capture fails on `chrome://` or blank pages** | Chrome's security model prevents `captureVisibleTab` on internal `chrome://` pages, `chrome-extension://` pages, and the Chrome Web Store. Test on any regular `https://` webpage. |


## Build the 1.4.8 packages

From the repository root, run:

```bash
python3 scripts/package-extension.py --out ./dist
```

| ZIP | Use |
| --- | --- |
| `SnapDrop-1.4.8-chromium.zip` | Unpacked development on Chromium browsers |
| `SnapDrop-1.4.8-chrome-store.zip` | Chrome Web Store submission for Chrome, Brave, and Ulaa |
| `SnapDrop-1.4.8-edge.zip` | Microsoft Edge Add-ons submission |
| `SnapDrop-1.4.8-firefox.zip` | Mozilla Add-ons submission or temporary local testing |

See [Studio deployment and store distribution](docs/STUDIO-RELEASE.md) for publisher setup and signing.
