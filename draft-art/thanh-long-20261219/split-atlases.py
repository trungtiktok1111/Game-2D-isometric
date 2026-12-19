"""Extract individual PNG files without resampling from GitHub's packed atlases."""
import json
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent
out=root/'tiles';out.mkdir(exist_ok=True)
data=json.loads((root/'atlas-manifest.json').read_text())['tiles']
cache={}
for name,item in data.items():
 f=item['atlas']
 if f not in cache:cache[f]=Image.open(root/f).convert('RGBA')
 x,y,w,h=item['rect']
 cache[f].crop((x,y,x+w,y+h)).save(out/(name+'.png'))
print(f'Extracted {len(data)} individual PNGs.')
