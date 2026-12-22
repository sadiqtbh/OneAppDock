from pathlib import Path
import concurrent.futures, json, os, shutil, urllib.request

root = Path(__file__).resolve().parents[1]
target = root / 'assets' / 'ui'
target.mkdir(exist_ok=True)
supplied = {'plus':'icons8-add-48.png','globe':'icons8-imac-settings-48.png','download':'icons8-downloads-48.png','loading':'icons8-loading.gif'}
for name, filename in supplied.items():
    shutil.copy2(Path(os.environ.get('ONEAPPDOCK_ICON_SOURCE_DIR', Path.home() / 'Downloads')) / filename, target / (name + Path(filename).suffix))
names = {'arrow':'forward','back':'back','close':'delete-sign','gear':'settings','user':'user','bell':'bell','paint':'paint-palette','layout':'split-vertical','sun':'sun','pin':'pin','mail':'new-post','grid':'squared-menu','info':'info','help':'help','chat':'chat','trash':'trash','reorder':'sorting-arrows','up':'chevron-up','down':'chevron-down','eye':'visible','external':'external-link','check':'checkmark','refresh':'refresh','key':'key','lock':'lock','minus':'minus','photo':'image','note':'note','clip':'attach','people':'groups','calendar':'calendar'}
manifest = {k:{'file':k+Path(v).suffix,'source':'User supplied Icons8 asset: '+v} for k,v in supplied.items()}
def download(item):
    key,slug=item
    url='https://img.icons8.com/fluency-systems-regular/48/'+slug+'.png'
    with urllib.request.urlopen(url,timeout=30) as response: data=response.read()
    if not data.startswith(b'\x89PNG\r\n\x1a\n'): raise ValueError(url)
    (target/(key+'.png')).write_bytes(data)
    return key,{'file':key+'.png','source':url}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    for future in concurrent.futures.as_completed([pool.submit(download,item) for item in names.items()]):
        try:
            key,value=future.result();manifest[key]=value
        except Exception as error:
            print('Missing icon:',error)
(target/'sources.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print('Bundled',len(manifest),'Icons8 Windows UI assets, including the four supplied files.')



