from pathlib import Path
import zipfile,shutil,hashlib,json,re
r=Path.cwd();o=r/'release-final';v='1.3.4'
shutil.copy2(r/f'release/OneAppDock-Setup-{v}-x64.exe',o/f'OneAppDock-Setup-{v}-x64.exe');shutil.copy2(r/f'release/OneAppDock-Portable-{v}-x64.exe',o/'OneAppDock.exe')
# Portable integration test dependency lookup, with explicit local override.
for p in (r/'tests').glob('*.cjs'):
 s=p.read_text(encoding='utf-8-sig');s=re.sub(r"process\.env\.ONEAPPDOCK_PLAYWRIGHT_PATH\|\|'C:/Users/[^']+/playwright'","process.env.ONEAPPDOCK_PLAYWRIGHT_PATH||'playwright'",s);p.write_text(s,encoding='utf-8')
fixtures=r/'tests/fixtures';fixtures.mkdir(exist_ok=True)
# No fixture cert/key is bundled: tests/protocol-check.cjs generates a self-signed
# localhost cert at runtime with openssl (and skips with a clear message if openssl
# is unavailable). Never bundle or trust a pre-made test TLS identity.
(fixtures/'README.txt').write_text('No TLS fixture is bundled. protocol-check.cjs generates a self-signed localhost cert at runtime via openssl, or skips if openssl is unavailable.\n')
with zipfile.ZipFile(o/f'OneAppDock-GitHub-Source-{v}.zip','w',zipfile.ZIP_DEFLATED) as z:
 for folder in ['src','assets','build','scripts','tests','.github']:
  for p in (r/folder).rglob('*'):
   if p.is_file() and '__pycache__' not in str(p):z.write(p,str(p.relative_to(r)))
 for name in ['package.json','package-lock.json','README.md','RELEASE-NOTES.md','THIRD-PARTY-NOTICE.txt','.gitignore']:z.write(r/name,name)
for folder,filename in [('Screenshots','OneAppDock-Real-Screenshots.zip'),('Microsoft-Store','OneAppDock-Microsoft-Store-Preparation.zip')]:
 with zipfile.ZipFile(o/filename,'w',zipfile.ZIP_DEFLATED) as z:
  for p in (o/folder).rglob('*'):
   if p.is_file():z.write(p,str(p.relative_to(o/folder)))
(o/'START-HERE.txt').write_text('''OneAppDock 1.3.4 final files
OneAppDock.exe: portable self-extracting Windows app; run directly, no installer needed.
OneAppDock-Setup-1.3.4-x64.exe: Windows installer.
GitHub-Source ZIP: extract into a repository and upload. Includes build workflow; no repository has been published automatically.
Screenshots: 9 real packaged-app captures with sample accounts.
Microsoft-Store preparation: listing text and instructions; NOT a certified or upload-ready Store binary. Exact identity or trusted EXE signing remains required.
SHA256SUMS.txt: file integrity checksums.
Binaries are unsigned. Existing installed app and user profiles have not been modified.
''')
lines=[]
for p in sorted(o.glob('*')):
 if p.is_file() and p.suffix in ['.exe','.zip']:lines.append(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name)
(o/'SHA256SUMS.txt').write_text('\n'.join(lines)+'\n')
allzip=r.parent/f'OneAppDock-Final-{v}.zip'
with zipfile.ZipFile(allzip,'w',zipfile.ZIP_DEFLATED,compresslevel=1) as z:
 for p in o.iterdir():
  if p.is_file():z.write(p,p.name)
print('ALL FILES:',allzip,allzip.stat().st_size)
print('\n'.join(lines))
