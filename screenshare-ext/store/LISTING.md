# Chrome Web Store Listing

## Extension Name

**SnapDrop** — Screenshot to Google Drive

## Short Description (132 chars max)

Capture screenshots from tabs, save to Google Drive and copy a link.

## Detailed Description

**Snap screenshots. Save to Drive. Share instantly.**

SnapDrop captures your browser tabs and uploads screenshots directly to your Google Drive.

### How It Works

1. Open the tab you want to capture.
2. Click Capture Screenshot, crop or annotate the image, then pick PNG, JPEG or WebP.
3. **Set your folder** — defaults to `snapdrop/photos`; custom paths supported
4. Download the edited image or click Save to Drive. Use the sharing checkbox to let anyone with that link view it.

### Key Features

- **Screen recording**. Choose Record Screen, pick a source and download a silent WebM.
- **Tab screenshots**. Capture the visible part of your active tab.
- **Image formats**. Save as PNG, JPEG or WebP.
- **Smart Autocomplete**: Folder suggestions from your Drive as you type
- **Automatic Folder Creation**: Nested folders like `Work/Screenshots/2026` are created on the fly
- **Drive sharing**. Files are private by default, with optional viewing access by link.
- **Link copy**. Copy the Drive link after uploading.
- **Keyboard Shortcut**: `Ctrl+Shift+S` (Windows/Linux) or `Cmd+Shift+S` (Mac)
- **Local History**: Last 10 captures with thumbnails — re-copy links anytime
- **Direct uploads**. Screenshots go straight to your chosen Drive folder.

## Permission Justifications

| Permission | Why It's Needed |
|-----------|-----------------|
| `scripting` | Open the editor or recorder panel on the active webpage |
| `activeTab` | Capture the currently visible tab as a screenshot |
| `tabs` | Find the active tab when opening a panel |
| `identity` | Authenticate with Google to access your Drive |
| `storage` | Save your preferences (folder path, format) and capture history |
| `clipboardWrite` | Copy Drive links and report drafts to your clipboard |
| `notifications` | Show an error when the capture shortcut cannot open the editor |
| `offscreen` | Process full-screen captures and format conversion without UI |
| `desktopCapture` | Reserved for earlier screen capture experiments |
| `https://www.googleapis.com/*` | Communicate with Google Drive API for uploads, folder listing, and permissions |

## Screenshots Checklist

1. **Onboarding View** — Logo, 3-step feature list, "Connect Google Drive" CTA (380×520)
2. **Main capture view** with folder autocomplete, format dropdown and optional link sharing
3. **Success state** with a Drive URL and sharing status
4. **History panel** with search, thumbnails and link copy buttons
5. **Settings panel** with default folder, format and the disconnect button

## Review Notes for Google

- This extension uses OAuth 2.0 with Google Drive API
- The `drive.file` scope restricts access to only files created by this extension
- `drive.metadata.readonly` supports finding Drive folders by name.
- Screenshots are processed locally and uploaded directly to Drive.
- Google sign-in unlocks capture and recording. Optional AI annotations send selected images to Google Cloud Vertex AI. Formspree delivers bug reports.
