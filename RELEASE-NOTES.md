# OneAppDock 1.3.4
- Added Home button across all apps, service tabs, and workspace options for instant return to the service homepage (e.g. facebook.com).
- Updated Messenger companion service URL to https://www.messenger.com/.
- Fixed WhatsApp microphone permissions and voice/talk support with automatic media grants, device permission handler, conditional WebRTC UDP policy, and unthrottled audio playback.
- Fixed native notifications: clicking Windows toast notifications now smoothly restores and focuses OneAppDock, with full Store AppX and Win32 AUMID support.
- Unified official HD branding icon across Windows, desktop shortcuts, taskbar, and Microsoft Store with complete transparent AppX tile and unplated assets (eliminating any black background box after install).
- Added Microsoft Store AppX configuration and manifest capabilities (runFullTrust, microphone, webcam).

# OneAppDock 1.3.2
- Clean OneAppDock branding and transparent Windows icon resource.
- 31 service cards with local SVG logos and search.
- Clear all app data with confirmation and clean Welcome restart.
- Reuse native views during resizing to avoid flicker and redundant proxy setup.
- Separate sign-ins and proxy routes are retained for every account.

This build is unsigned. Windows may display an unknown publisher warning. Store submission is pending identity/signing requirements. Installed upgrade behavior and all third-party authenticated workflows have not been exhaustively certified.
