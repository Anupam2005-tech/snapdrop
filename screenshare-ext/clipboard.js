let _offscreenReady = false;

async function ensureOffscreen() {
  if (_offscreenReady) return;
  try {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: [
        chrome.offscreen.Reason.BLOBS,
        chrome.offscreen.Reason.DISPLAY_MEDIA,
        chrome.offscreen.Reason.CLIPBOARD,
      ],
      justification: 'Image cropping, screen capture, and clipboard operations.',
    });
    _offscreenReady = true;
  } catch (e) {
    // "Only a single offscreen document may be created" — already exists, that's fine
    if (e.message && e.message.includes('single')) {
      _offscreenReady = true;
    } else {
      throw e;
    }
  }
}

export async function copyToClipboard(text) {
  if (!chrome.offscreen) return navigator.clipboard.writeText(text);
  await ensureOffscreen();
  const response = await chrome.runtime.sendMessage({ target: 'offscreen', action: 'COPY_TEXT', text });
  if (!response?.success) throw new Error(response?.error || 'Clipboard copy failed.');
}
