from pathlib import Path
import concurrent.futures,json,re,urllib.request
root=Path(__file__).resolve().parents[1]
file=root/'src/renderer.js'
text=file.read_text(encoding='utf-8')
match=re.search(r'const serviceIcons=(.*?);\n',text)
icons=json.loads(match.group(1))
def get(item):
    name,icon=item
    url=icon['source'].replace('/color/','/fluency/')
    if name=='Yahoo': url='https://img.icons8.com/fluency/48/yahoo-mail-app.png'
    try:
        with urllib.request.urlopen(url,timeout=30) as r:data=r.read()
        if not data.startswith(b'\x89PNG'):raise ValueError('Invalid icon')
        (root/'src'/icon['data']).resolve().write_bytes(data)
        return name,{**icon,'source':url,'bytes':len(data)}
    except Exception as e:
        print(name,'retained existing Icons8 brand icon:',str(e))
        return name,icon
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    updated=dict(pool.map(get,icons.items()))
file.write_text(text[:match.start(1)]+json.dumps(updated)+text[match.end(1):],encoding='utf-8')
(root/'assets/icons8/sources.json').write_text(json.dumps(updated,indent=2),encoding='utf-8')
print('Fluency service icons:',sum('/fluency/' in i['source'] for i in updated.values()),'of',len(updated))

