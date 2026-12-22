'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const version = pkg.version;
const ASAR_SRC = path.join(ROOT, 'release', 'linux-unpacked', 'resources', 'app.asar');
const ICON_ICNS = path.join(ROOT, 'build', 'icon.icns');
const CACHE_DIR = path.join(ROOT, 'build', 'electron-cache');
const OUT_DIR = path.join(ROOT, 'release');

if (!fs.existsSync(ASAR_SRC)) throw new Error('app.asar not found at ' + ASAR_SRC);
if (!fs.existsSync(ICON_ICNS)) throw new Error('icon.icns not found at ' + ICON_ICNS);

for (const arch of ['arm64', 'x64']) {
  const zipName = `electron-v44.4.5-darwin-${arch}.zip`;
  const zipPath = path.join(CACHE_DIR, zipName);
  if (!fs.existsSync(zipPath)) {
    console.error('Missing ' + zipPath);
    continue;
  }

  const workDir = path.join(ROOT, 'build', `mac-temp-${arch}`);
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });

  console.log(`[mac-${arch}] Extracting Electron.app...`);
  execSync(`tar.exe -xf "${zipPath}" -C "${workDir}"`);

  const electronApp = path.join(workDir, 'Electron.app');
  const targetApp = path.join(workDir, 'OneAppDock.app');
  fs.renameSync(electronApp, targetApp);

  console.log(`[mac-${arch}] Customizing OneAppDock.app...`);
  const origBin = path.join(targetApp, 'Contents', 'MacOS', 'Electron');
  const newBin = path.join(targetApp, 'Contents', 'MacOS', 'OneAppDock');
  fs.renameSync(origBin, newBin);

  const resDir = path.join(targetApp, 'Contents', 'Resources');
  fs.copyFileSync(ASAR_SRC, path.join(resDir, 'app.asar'));
  fs.copyFileSync(ICON_ICNS, path.join(resDir, 'icon.icns'));
  fs.copyFileSync(ICON_ICNS, path.join(resDir, 'electron.icns'));

  const plistPath = path.join(targetApp, 'Contents', 'Info.plist');
  let plist = fs.readFileSync(plistPath, 'utf8');
  plist = plist.replace(/<key>CFBundleDisplayName<\/key>\s*<string>[^<]*<\/string>/, '<key>CFBundleDisplayName</key>\n\t<string>OneAppDock</string>');
  plist = plist.replace(/<key>CFBundleName<\/key>\s*<string>[^<]*<\/string>/, '<key>CFBundleName</key>\n\t<string>OneAppDock</string>');
  plist = plist.replace(/<key>CFBundleIdentifier<\/key>\s*<string>[^<]*<\/string>/, '<key>CFBundleIdentifier</key>\n\t<string>com.oneappdock.desktop</string>');
  plist = plist.replace(/<key>CFBundleExecutable<\/key>\s*<string>[^<]*<\/string>/, '<key>CFBundleExecutable</key>\n\t<string>OneAppDock</string>');
  plist = plist.replace(/<key>CFBundleIconFile<\/key>\s*<string>[^<]*<\/string>/, '<key>CFBundleIconFile</key>\n\t<string>icon.icns</string>');
  plist = plist.replace(/<key>CFBundleVersion<\/key>\s*<string>[^<]*<\/string>/, `<key>CFBundleVersion</key>\n\t<string>${version}</string>`);
  plist = plist.replace(/<key>CFBundleShortVersionString<\/key>\s*<string>[^<]*<\/string>/, `<key>CFBundleShortVersionString</key>\n\t<string>${version}</string>`);

  const perms = `\t<key>NSMicrophoneUsageDescription</key>\n\t<string>OneAppDock requires microphone access for WhatsApp, Messenger, and voice calls.</string>\n\t<key>NSCameraUsageDescription</key>\n\t<string>OneAppDock requires camera access for video calls.</string>\n</dict>`;
  plist = plist.replace(/<\/dict>\s*<\/plist>/, `${perms}\n</plist>`);
  fs.writeFileSync(plistPath, plist, 'utf8');

  const frameworksDir = path.join(targetApp, 'Contents', 'Frameworks');
  if (fs.existsSync(frameworksDir)) {
    for (const item of fs.readdirSync(frameworksDir)) {
      if (item.endsWith('.app')) {
        const helperPlistPath = path.join(frameworksDir, item, 'Contents', 'Info.plist');
        if (fs.existsSync(helperPlistPath)) {
          let hplist = fs.readFileSync(helperPlistPath, 'utf8');
          hplist = hplist.replace(/<key>CFBundleDisplayName<\/key>\s*<string>[^<]*<\/string>/, '<key>CFBundleDisplayName</key>\n\t<string>OneAppDock Helper</string>');
          hplist = hplist.replace(/<key>CFBundleIdentifier<\/key>\s*<string>[^<]*<\/string>/, `<key>CFBundleIdentifier</key>\n\t<string>com.oneappdock.desktop.helper</string>`);
          fs.writeFileSync(helperPlistPath, hplist, 'utf8');
        }
      }
    }
  }

  const outZip = path.join(OUT_DIR, `OneAppDock-${version}-mac-${arch}.zip`);
  if (fs.existsSync(outZip)) fs.unlinkSync(outZip);
  console.log(`[mac-${arch}] Compressing into ${outZip}...`);
  execSync(`tar.exe -a -cf "${outZip}" -C "${workDir}" OneAppDock.app`);

  const downloadDest = path.join(os.homedir(), 'Downloads', `OneAppDock-${version}-mac-${arch}.zip`);
  fs.copyFileSync(outZip, downloadDest);
  console.log(`[mac-${arch}] Copied to ${downloadDest} (${fs.statSync(outZip).size} bytes)`);

  fs.rmSync(workDir, { recursive: true, force: true });
}

console.log('macOS packages built successfully!');
