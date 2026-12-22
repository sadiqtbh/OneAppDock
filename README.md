# OneAppDock

**Log out to log in, every day? All your web apps and multiple accounts in one dock — free, isolated per account, zero telemetry.**

![OneAppDock demo](docs/demo.gif) <!-- SLOT: 6-10s GIF, switch accounts. No GIF = do not launch yet. -->

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE) [![Price: free](https://img.shields.io/badge/price-free-brightgreen)]()

**Download:** Microsoft Store: https://apps.microsoft.com/detail/9nsz4xc8zwf3 · Press kit: https://oneappdock.com/presskit · App page: https://sadiqtbh.dev/apps/oneappdock

> Note: this source tree is version **1.3.4** (see `package.json`). Released builds may be newer per platform — check the app page for current versions.

## Features
- 30+ built-in services + custom URLs
- Isolated storage per account
- Up to 4 tabs side-by-side on Windows
- Per-account proxies
- Zero telemetry

## Build from source
Requires Node.js 22+.

```sh
npm install
npm test
npm start          # run the Electron app
npm run dist       # Windows installer + portable (electron-builder)
npm run dist:linux # Linux AppImage/deb/tar.gz
npm run dist:mac   # macOS dmg/zip
```

Microsoft Store AppX packaging: `node scripts/build-store.cjs` with Partner Center identity variables (`STORE_IDENTITY_NAME`, `STORE_PUBLISHER`, `STORE_PUBLISHER_DISPLAY_NAME`) set in your environment — never commit them.

## Privacy
No account. No subscription. Zero telemetry.

## License
MIT — see [LICENSE](LICENSE). Third-party notices: [THIRD-PARTY-NOTICE.txt](THIRD-PARTY-NOTICE.txt).

Source: this repository. Issues and feedback welcome.

Built by **Yeasin Arafat Sadiq**, software developer — https://sadiqtbh.dev · All apps: https://sadiqtbh.dev/apps
