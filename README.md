<div align="center">

<img src="https://oneappdock.com/assets/press/oneappdock-icon.png" alt="OneAppDock icon" width="128" height="128" />

# OneAppDock

**All your web apps and multiple accounts in one dock.**

Log out to log in, every day? OneAppDock keeps every web app and account in one place — free, isolated per account, zero telemetry.

[![GitHub stars](https://img.shields.io/github/stars/sadiqtbh/OneAppDock-Multi-Platform-Version?style=for-the-badge)](https://github.com/sadiqtbh/OneAppDock-Multi-Platform-Version/stargazers) ![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android-0078D6?style=for-the-badge) [![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE) ![Price](https://img.shields.io/badge/Price-Free-brightgreen?style=for-the-badge)

[Demo](#demo) · [Features](#features) · [Download](#download) · [Official links](#official-links)

</div>

## Demo

<div align="center">

<img src="https://oneappdock.com/assets/windows-polished.webp" alt="OneAppDock on Windows" width="850" />

*OneAppDock on Windows — every service and account in one dock.*

</div>

## Features

### 1. 30+ built-in services + custom URLs

Gmail, WhatsApp, Slack, ChatGPT and 30+ more, plus any custom URL you add.

<div align="center">

<img src="https://oneappdock.com/assets/catalog.webp" alt="30+ built-in services + custom URLs" width="850" />

</div>

### 2. Isolated storage per account

Each account is fully isolated, so multiple logins never clash.

<div align="center">

<img src="https://oneappdock.com/assets/quick-access.webp" alt="Isolated storage per account" width="850" />

</div>

### 3. Up to 4 tabs side-by-side

On Windows, view up to 4 tabs side-by-side, with per-account proxies.

<div align="center">

<img src="https://oneappdock.com/assets/settings.webp" alt="Up to 4 tabs side-by-side" width="850" />

</div>

### 4. Also on Android

The same dock and accounts on your phone.

<div align="center">

<img src="https://oneappdock.com/assets/android-polished.webp" alt="Also on Android" width="850" />

</div>

### 5. Zero telemetry

No account. No subscription. Zero telemetry.

> Note: this source tree is version **1.3.4** (see `package.json`). Released builds may be newer per platform — check the app page for current versions.

## Download

| Platform | Get it |
|---|---|
| Windows | [Microsoft Store](https://apps.microsoft.com/detail/9nsz4xc8zwf3) |
| Android | [APK.com](https://oneappdock.apk.com) · [APKPure](https://apkpure.com/oneappdock/com.oneappdock.app) · [Softonic](https://oneappdock.en.softonic.com/android) |
| All platforms | [oneappdock.com](https://oneappdock.com) |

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

## Official links

- Official website: https://oneappdock.com
- Press kit: https://oneappdock.com/presskit
- App page: https://sadiqtbh.dev/apps/oneappdock
- Microsoft Store: https://apps.microsoft.com/detail/9nsz4xc8zwf3
- APK.com (Android): https://oneappdock.apk.com
- APKPure (Android): https://apkpure.com/oneappdock/com.oneappdock.app
- Softonic (Android): https://oneappdock.en.softonic.com/android

## Privacy

No account. No subscription. Zero telemetry.

## License

MIT — see [LICENSE](LICENSE). Third-party notices: [THIRD-PARTY-NOTICE.txt](THIRD-PARTY-NOTICE.txt).

Source: this repository. Issues and feedback welcome.

---

## 👨‍💻 Developer & Attribution

Developed by **Yeasin Arafat Sadiq**  
🌐 **Official Website**: [https://oneappdock.com](https://oneappdock.com)  
👨‍💻 **Developer Portfolio**: [https://www.sadiqtbh.dev](https://www.sadiqtbh.dev)  
🐙 **GitHub Profile**: [@sadiqtbh](https://github.com/sadiqtbh)
