from pathlib import Path
import json
root=Path.cwd()
for file in ['src/main.cjs','src/renderer.js','src/index.html']:
 p=root/file;s=p.read_text(encoding='utf-8-sig');s=s.replace('OneAppDock - Multiple accounts, multiple proxies, zero hassle.','OneAppDock');p.write_text(s,encoding='utf-8')
p=root/'package.json';d=json.loads(p.read_text(encoding='utf-8-sig'));d['build']['productName']='OneAppDock';d['build']['nsis']['shortcutName']='OneAppDock';p.write_text(json.dumps(d,indent=2),encoding='utf-8')
p=root/'scripts/update-svg-catalog.py';s=p.read_text();s=s.replace("data=urllib.request.urlopen(source,timeout=35).read().decode()", "\n if (dest/(slug+'.svg')).exists():data=(dest/(slug+'.svg')).read_text(encoding='utf-8')\n else:\n  try:data=urllib.request.urlopen(urllib.request.Request(source,headers={'User-Agent':'Mozilla/5.0'}),timeout=35).read().decode()\n  except Exception as e:\n   print(name,source,str(e),flush=True);raise")
p.write_text(s)
