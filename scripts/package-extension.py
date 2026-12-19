"""Build a manual Chromium ZIP and submission ZIPs for Chrome, Edge, and Firefox."""
import argparse
import json
from urllib.parse import urlparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

parser = argparse.ArgumentParser()
parser.add_argument('--out', type=Path, required=True)
targets = ('chromium', 'chrome-store', 'firefox', 'edge')
parser.add_argument(
    '--target', choices=targets, action='append',
    help='Build this target only. Repeat to select multiple targets. Defaults to all targets.',
)

parser.add_argument('--report-site', default='https://sdrop.org')
args = parser.parse_args()
site = urlparse(args.report_site)
if site.scheme != 'https' or not site.hostname or site.username or site.password or site.query or site.fragment:
    parser.error('--report-site requires an HTTPS site URL')
root = Path(__file__).resolve().parents[1] / 'screenshare-ext'
args.out.mkdir(parents=True, exist_ok=True)
assets = [root / name for name in ('background.js', 'manifest.json', 'content.js', 'overlay.js', 'clipboard.js', 'offscreen.js', 'offscreen.html')]
for folder in ('popup', 'studio'):
    assets.extend((root / folder).glob('*.*'))
assets.extend((root / 'icons').glob('icon*.png'))
assets.extend(path for path in (root / 'fonts').glob('*') if path.is_file())
for browser in dict.fromkeys(args.target or targets):
    manifest = json.loads((root / 'manifest.json').read_text())
    manifest['host_permissions'] = [args.report_site.rstrip('/') + '/*' if host == 'https://sdrop.org/*' else host for host in manifest['host_permissions']]
    if browser != 'chromium':
        # Keep the stable unpacked ID only in the manual Chromium package.
        manifest.pop('key', None)
    if browser == 'firefox':
        manifest['background'] = {'scripts': ['background.js'], 'type': 'module'}
        manifest['browser_specific_settings'] = {'gecko': {
            'id': 'snapdrop@anupam2005-tech.github.io', 'strict_min_version': '140.0',
            'data_collection_permissions': {'required': ['authenticationInfo'], 'optional': ['websiteContent', 'personalCommunications']},
        }, 'gecko_android': {'strict_min_version': '142.0'}}
        for perm in ('desktopCapture', 'offscreen'):
            manifest['permissions'].remove(perm)
    name = f"SnapDrop-{manifest['version']}-{browser}.zip"
    with ZipFile(args.out / name, 'w', compression=ZIP_DEFLATED) as archive:
        for path in assets:
            if browser == 'firefox' and path.name in ('offscreen.html', 'offscreen.js'):
                continue
            if browser == 'firefox' and path.name == 'clipboard.js':
                data = (root / 'clipboard-firefox.js').read_bytes()
            elif path.name == 'manifest.json':
                data = json.dumps(manifest, indent=2).encode()
            elif path.name == 'background.js':
                data = path.read_text().replace("const studioSite = 'https://sdrop.org';", 'const studioSite = ' + json.dumps(args.report_site.rstrip('/')) + ';').encode()
            elif path.name == 'popup.js':
                data = path.read_text().replace("'https://sdrop.org/report'", json.dumps(args.report_site.rstrip('/') + '/report')).encode()
            else:
                data = path.read_bytes()
            if browser == 'firefox' and path.suffix == '.js':
                data = data.replace(b'chrome.', b'browser.')
            archive.writestr(str(path.relative_to(root)), data)
    print(args.out / name)
