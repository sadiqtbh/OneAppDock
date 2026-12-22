from pathlib import Path
r=Path.cwd(); (r/'.github/workflows').mkdir(parents=True,exist_ok=True)
(r/'.gitignore').write_text('node_modules/\nrelease/\ntest-results/\n*.pfx\n*.p12\n.env*\n!\.env.example\n__pycache__/\n')
(r/'.github/workflows/build.yml').write_text('''name: Build Windows release
on:
  workflow_dispatch:
  push:
    tags: ['v*']
permissions:
  contents: read
jobs:
  build:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run dist
        env:
          CSC_IDENTITY_AUTO_DISCOVERY: 'false'
      - uses: actions/upload-artifact@v4
        with:
          name: OneAppDock-Windows
          path: |
            release/OneAppDock-Setup-*.exe
            release/OneAppDock-Portable-*.exe
''')
(r/'README.md').write_text('''# OneAppDock
Multiple accounts, multiple proxies, zero hassle.

Developed by Yeasin Arafat Sadiq. https://www.oneappdock.com/

## Windows release 1.3.4
- 31 services, local SVG logos, searchable service cards, custom websites and optional uploaded icons.
- Isolated account sign-ins and per-account HTTP/HTTPS/SOCKS5 proxies. Failed proxies do not silently fall back to direct connections.
- Proxy passwords protected by Windows encryption. Saving and testing are separate actions.
- Compact paired service tabs, optional split view, light/dark themes and top/left navigation.
- Clear all app data in Settings > General: one confirmation, then restart at Welcome. Downloaded files outside the profile are retained.
- Transparent app icon installed outside the archive for Windows shortcut compatibility.
- Native page resize reuses the current view; at most six cached native pages across accounts.

## Build
Install Node.js 22+ on Windows, then run `npm ci`, `npm test`, and `npm run dist`.
Artifacts are in `release`. GitHub Actions builds installers for version tags or manual workflow runs.
The EXE is unsigned until a trusted signing certificate is configured. This is not a Microsoft Store approved release.

## Tests
`npm test` runs core validation. Desktop integration scripts in tests use Playwright Electron and disposable profiles. Run them on Windows with Playwright installed (or set ONEAPPDOCK_PLAYWRIGHT_PATH). Protocol tests require a local test TLS certificate, never a production signing key.

## Data
Local profile: %APPDATA%/OneAppDock Desktop. Never commit that directory, session profiles, credentials, or signing keys. User data is not included in the source archive.

## Rights and attribution
OneAppDock is a separate third-party app, not affiliated with the services it displays. Logos belong to their owners. Service vectors: SVGL and Simple Icons; exact sources: assets/service-catalog.json. Interface assets: Icons8. See THIRD-PARTY-NOTICE.txt. No open-source license grant is implied by this source distribution.
''',encoding='utf-8')
# Make integration test Playwright resolution portable (env override or installed package).
import re
for p in (r/'tests').glob('*.cjs'):
 s=p.read_text(encoding='utf-8-sig')
 s2=re.sub(r"require\('C:/Users/[^']+/playwright'\)", "require(process.env.ONEAPPDOCK_PLAYWRIGHT_PATH||'playwright')", s)
 if s2!=s:p.write_text(s2,encoding='utf-8')
(r/'RELEASE-NOTES.md').write_text('''# OneAppDock 1.3.4
- Clean OneAppDock branding and transparent Windows icon resource.
- 31 service cards with local SVG logos and search.
- Clear all app data with confirmation and clean Welcome restart.
- Reuse native views during resizing to avoid flicker and redundant proxy setup.
- Separate sign-ins and proxy routes are retained for every account.

This build is unsigned. Windows may display an unknown publisher warning. Store submission is pending identity/signing requirements. Installed upgrade behavior and all third-party authenticated workflows have not been exhaustively certified.
''')
