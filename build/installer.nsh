!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Welcome to OneAppDock Setup"
  !define MUI_WELCOMEPAGE_TEXT "OneAppDock - Multiple accounts, multiple proxies, zero hassle.$\r$\n$\r$\nDeveloped by Yeasin Arafat Sadiq.$\r$\n$\r$\nDownload / update: www.oneappdock.com$\r$\n$\r$\nThis wizard will install OneAppDock on your computer. Your existing accounts and settings will be preserved."
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customInstall
  ; A new install gets a new token. The app acknowledges it only after setup.
  System::Call 'kernel32::GetTickCount() i .r0'
  FileOpen $1 "$INSTDIR\resources\setup-token.txt" w
  FileWrite $1 "${VERSION}-${__DATE__}-${__TIME__}-$0"
  FileClose $1
!macroend
