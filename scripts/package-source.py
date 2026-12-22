from pathlib import Path
import zipfile
r = Path.cwd()
out = r.parent / 'OneAppDock-GitHub-Source-1.3.4.zip'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for folder in ['src', 'assets', 'build', 'scripts', 'tests', '.github']:
        for p in (r / folder).rglob('*'):
            if p.is_file() and '__pycache__' not in str(p) and 'electron-cache' not in str(p) and 'mac-temp' not in str(p):
                z.write(p, str(p.relative_to(r)))
    for name in ['package.json', 'package-lock.json', 'README.md', 'RELEASE-NOTES.md', 'THIRD-PARTY-NOTICE.txt', 'LICENSE', '.gitignore']:
        if (r / name).exists():
            z.write(r / name, name)
print('Source package created:', out, f'({out.stat().st_size:,} bytes)')
