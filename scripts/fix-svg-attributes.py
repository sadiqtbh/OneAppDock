from pathlib import Path
import re
for p in Path('assets/svgl').glob('*.svg'):
 s=p.read_text();s=re.sub(r'(<svg fill="[^"]+")(?: fill="[^"]+")+',r'\1',s);p.write_text(s,encoding='utf-8')
p=Path('scripts/update-svg-catalog.py');s=p.read_text();s=s.replace("data=data.replace('<svg '","data=re.sub(r'(<svg[^>]*?) fill=\"[^\"]*\"',r'\\1',data)\n  data=data.replace('<svg '");p.write_text(s)
