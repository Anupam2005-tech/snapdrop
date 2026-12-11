# Privacy Policy for SnapDrop

**Last updated:** December 2026

## Overview

SnapDrop is a browser extension for capturing screenshots and screen recordings. You can download captures or choose to save them to Google Drive. Read the [SnapDrop Privacy Policy](https://sdrop.org/privacy) for the current policy, including Google sign-in, OAuth scopes, and data retention.

SnapDrop's use and transfer of information received from Google APIs adhere to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.

## Data Collection

SnapDrop processes screenshots in Chrome and sends them to Google Drive when you click Save to Drive. Formspree delivers submitted bug reports with your reply email address.

### What We Access

- **Screenshots**: Captured images are processed locally in your browser and uploaded directly to your Google Drive account. If you enable AI annotations, SnapDrop sends selected images through its backend to Cloudflare Workers AI for inference.
- **Google Drive**: The extension requires permission to create files and folders in your Google Drive. It only writes to the `snapdrop/` folder or folders you specify. It cannot read, modify, or delete other files.
- **Active Tab**: Used only to capture the visible portion of the current tab when you initiate a screenshot.
- **Notifications**: Shows an error when the capture shortcut cannot open the editor.
- **Clipboard**. Copies Drive links or report drafts when requested.

## Data Storage

The editor transfers screenshot blobs through extension-local IndexedDB and deletes each blob when received. Interrupted transfers are cleaned up on a later transfer or browser startup once five minutes old. Recording downloads stay local. Save to Drive transfers the WebM through the same temporary storage and uploads it directly to your chosen Google Drive folder. Link sharing requires an explicit selection.

- **OAuth Tokens**: Google sign-in codes are exchanged by the publisher backend. Account IDs and expiring, revocable session records are held in Redis. Single-use OAuth exchange records expire after one minute. The extension keeps session and Drive access tokens in session storage. When you grant Drive access during sign-in or later, the backend can keep an encrypted refresh credential until the SnapDrop session expires or you sign out or delete your account.
- **Settings** (folder path, format preference, capture mode): Stored locally using `chrome.storage.sync`, synced across your Chrome browsers via your Google account.
- **Capture History** (thumbnail data URLs, filenames, timestamps, links): Stored locally using `chrome.storage.local`. This data never leaves your browser.

## Third-Party Services

SnapDrop sends screenshot files and folder and permission requests to Google Drive. Link sharing is optional for each capture. Check the destination folder's access when saving private files.

When AI is enabled, screenshots and sampled recording frames are sent to Cloudflare Workers AI. Shared correction text is reviewed separately and expires after 90 days. Formspree processes your report and emails it to the maintainers when you choose to send it. Upstash Redis holds rate-limit counters, session records, and separately submitted correction text. Report submissions go to Formspree.

## Data Retention

- **Uploaded images**: Remain in your Google Drive until you manually delete them.
- **Local history**: Stores the last 10 captures. You can clear this at any time via Chrome's extension data management.
- **Reports**. The form keeps your draft open until you submit it. The recipient can retain submitted reports in their inbox.

## Your Control

- You can sign out or delete your SnapDrop account in Settings. Deleting removes account-linked SnapDrop data and revokes sessions. Files you saved to Drive or downloaded remain where you saved them.
- You can revoke the extension's OAuth access via your [Google Account Permissions](https://myaccount.google.com/permissions).
- You can remove all extension data by uninstalling the extension from `chrome://extensions`.

## Changes to This Policy

If this policy changes, you will be notified via the extension's update notes on the Chrome Web Store.

## Contact

For questions or concerns, please open an issue on the extension's GitHub repository.
