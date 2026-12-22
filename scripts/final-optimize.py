from pathlib import Path
import json
r=Path.cwd();p=r/'src/main.cjs';s=p.read_text();needle=' const generation=++viewGeneration;for(const entry of views.values())'
s=s.replace(needle," const cached=views.get(id),mode=secondRect?'split':options.secondary===true&&pair?'secondary':'primary';\n if(active===id&&cached?.displayMode===mode){cached.view.setBounds(primaryRect);if(cached.secondary&&mode!=='primary')cached.secondary.view.setBounds(secondRect||primaryRect);cached.lastUsed=Date.now();return;}\n"+needle)
s=s.replace('active=id;entry.lastUsed=Date.now();','active=id;entry.displayMode=mode;entry.lastUsed=Date.now();');p.write_text(s)
for f in ['package.json','package-lock.json']:
 p=r/f;d=json.loads(p.read_text());d['version']='1.3.4'
 if f=='package-lock.json':d['packages']['']['version']='1.3.4'
 p.write_text(json.dumps(d,indent=2))
p=r/'src/renderer.js';s=p.read_text(encoding='utf-8');s=s.replace("appVersion='1.3.0'","appVersion='1.3.4'");p.write_text(s,encoding='utf-8')
p=r/'tests/packaged-check.cjs';p.write_text(p.read_text().replace("'1.3.1'","'1.3.4'"))
p=r/'src/reference-ui.js';s=p.read_text(encoding='utf-8').replace('Windows 11 interface icons and app icons from','Windows 11 interface icons from').replace('Icons8 ↗</button></p></div>','Icons8 ↗</button>. Service logos: SVGL and Simple Icons; source URLs are included with the app.</p></div>');p.write_text(s,encoding='utf-8')
