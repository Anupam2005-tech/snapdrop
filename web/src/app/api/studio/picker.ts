export function pickerPage(token: string, redirect: string) {
  const key = process.env.GOOGLE_PICKER_API_KEY,
    project = process.env.GOOGLE_PROJECT_NUMBER;
  if (!key || !project)
    return Response.json(
      { error: "Folder picker unavailable" },
      { status: 503 },
    );
  const config = JSON.stringify({ key, project, token, redirect }).replaceAll(
    "<",
    "\\u003c",
  );
  const nonce = crypto.randomUUID();
  return new Response(
    `<!doctype html><html lang="en"><title>Choose a Drive folder</title><body><p id="message">Opening Google Drive folders…</p>
<script nonce="${nonce}" src="https://apis.google.com/js/api.js"></script>
<script nonce="${nonce}">const config=${config};
gapi.load('picker',()=>{
const view=new google.picker.DocsView(google.picker.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes('application/vnd.google-apps.folder');
new google.picker.PickerBuilder().setOrigin(location.origin).setAppId(config.project).setDeveloperKey(config.key).setOAuthToken(config.token).addView(view).setCallback(event=>{
if(event.action==='picked'||event.action==='cancel'){
const target=new URL(config.redirect);target.hash=new URLSearchParams({folder:event.docs?.[0]?.id||''}); location.replace(target.href);
}}).build().setVisible(true);});</script></body></html>`,
    {
      headers: {
        "Content-Type": "text/html;charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}' 'strict-dynamic' https://apis.google.com; frame-src https://*.google.com; connect-src https://*.googleapis.com https://*.google.com; style-src 'unsafe-inline'; img-src https: data:; frame-ancestors 'none'; base-uri 'none'`,
      },
    },
  );
}
