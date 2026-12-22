from PIL import Image
from pathlib import Path
import os, sys
p=Path(os.environ.get('ONEAPPDOCK_BRAND_SOURCE','assets/brand-source.png'))
if not p.is_file(): sys.exit('Set ONEAPPDOCK_BRAND_SOURCE to the source brand image path (or place it at assets/brand-source.png).')
im=Image.open(p).convert('RGBA');print('Generated',im.size,'alpha',im.getextrema()[3]);im.resize((4096,4096),Image.Resampling.LANCZOS).save('assets/OneAppDock-4K-transparent.png');im.resize((512,512),Image.Resampling.LANCZOS).save('assets/logo-3d-transparent.png');im.resize((256,256),Image.Resampling.LANCZOS).save('assets/logo.png');im.resize((256,256),Image.Resampling.LANCZOS).save('assets/app.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
