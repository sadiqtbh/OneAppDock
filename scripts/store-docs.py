from pathlib import Path
import json
r=Path.cwd();out=r/'release-final';store=out/'Microsoft-Store';store.mkdir(parents=True,exist_ok=True)
(store/'SUBMISSION-STATUS.md').write_text('''# Microsoft Store submission preparation — OneAppDock 1.3.4
Status: PREPARED, NOT SUBMISSION-READY. No Store identity was provided and current EXEs are unsigned.

## Packaged AppX route
Copy exact values from Partner Center > Product identity into environment variables STORE_IDENTITY_NAME, STORE_PUBLISHER, STORE_PUBLISHER_DISPLAY_NAME. In the supplied source run npm ci, then node scripts/build-store.cjs. Output: release-store. Do not invent identity values. Validate the resulting package with the Windows App Certification Kit and test installation/startup/proxies/reset before submission. Store-distributed packages are signed by Microsoft; direct sideload distribution has separate signing requirements. Packaged startup/shortcut APIs require separate compatibility validation.

## EXE route
Use OneAppDock-Setup-1.3.4-x64.exe only after trusted Authenticode signing of the installer AND its contained PE files. Rebuild with a trusted signing certificate; current files are NotSigned. Host the immutable versioned installer at a public HTTPS URL. Silent install parameter: /S (NSIS); silent installation has not been tested in this release review. Supply the URL and installer metadata in Partner Center. Do not submit the portable wrapper as the installer.

## Still required from publisher
- Partner Center account, reserved app name and exact identity for packaged route.
- Working public privacy policy and support/contact URLs, age rating answers, markets and listing declarations.
- Trusted signing for EXE route, then final certification and clean-machine install testing.

References:
https://learn.microsoft.com/en-us/windows/apps/publish/get-started
https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/app-package-requirements
''')
(store/'LISTING-COPY.txt').write_text('''Name: OneAppDock
Short description: Multiple accounts, multiple proxies, zero hassle.
Publisher/developer: Yeasin Arafat Sadiq
Website: https://www.oneappdock.com/

Description:
Bring your everyday web apps into one Windows workspace. Add multiple accounts for the same service, keep their sign-ins separate, and switch between compact tabs or an optional split view.
Configure a separate HTTP, HTTPS or SOCKS5 proxy for each account. Saving settings and testing connectivity are separate actions. Proxy credentials are protected using Windows encryption.
Choose from 31 services or add a custom website, personalize your layout and theme, and manage accounts from one place.

Features:
- Multiple accounts with separate sessions
- Optional per-account proxy configuration
- Searchable service catalog and custom website icons
- Paired service tabs and optional split view
- Light, dark, and system themes
- Clear all app data with confirmation

Third-party services require internet access and may require their own accounts. Availability and sign-in support are controlled by those services. OneAppDock is a separate app and is not endorsed by their owners.

Privacy URL: publisher must provide a verified public URL.
Support URL/contact: publisher must provide a verified public URL or address.
''')
(store/'BUILD-INSTRUCTIONS.ps1').write_text('''# Run from the extracted source folder after entering your exact Partner Center identity.
$env:STORE_IDENTITY_NAME = Read-Host 'Package/Identity/Name'
$env:STORE_PUBLISHER = Read-Host 'Package/Identity/Publisher (CN=...)'
$env:STORE_PUBLISHER_DISPLAY_NAME = Read-Host 'PublisherDisplayName'
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
node scripts/build-store.cjs
if ($LASTEXITCODE -ne 0) { throw 'Store build failed' }
''')
(out/'VERIFICATION.md').write_text('''# OneAppDock 1.3.4 release verification
Passed: 8 core tests; desktop UI/session isolation; authenticated proxy routing; HTTPS TLS and SOCKS5 remote DNS; failed-proxy no direct fallback; DPAPI credential encryption; top navigation/dark theme; passcode restart; paired tabs/split geometry; custom URL/icon handling; 31 SVG catalog/order/search; reset cancel and confirmed restart.
Optimization: resize of the active native page updates bounds without hiding/reloading it or reapplying its proxy. Six-page cache bound remains in place. No broad speedup percentage is claimed.
Screenshots: captured from the packaged renderer using a clean sample profile, not generated artwork.
Limitations: unsigned binaries, not Microsoft Store certified, no actual Store identity supplied, installed upgrade/silent install and every third-party authenticated workflow not certified. Data reset preserves downloaded files outside the app profile.
''')
(r/'.gitignore').write_text('node_modules/\nrelease/\nrelease-final/\nrelease-store/\ntest-results/\n*.pfx\n*.p12\n.env*\n__pycache__/\n')
print(out)
