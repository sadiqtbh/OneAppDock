from pathlib import Path
import xml.etree.ElementTree as E
for p in Path('assets/svgl').glob('*.svg'):
 try:E.parse(p)
 except Exception as e:print(p,e)
