from PIL import Image,ImageDraw,ImageFont
import json,os,hashlib,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); temp=sys.argv[1] if len(sys.argv)>1 else '/tmp/audit407'
items=json.load(open(temp+'/inventory.json'))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
def fit(im,w,h):
 im=im.convert('RGBA'); im.thumbnail((w,h),Image.Resampling.LANCZOS);return im
def sheet(group, prefix, cols, rows, w,h):
 for i in range(0,len(group),cols*rows):
  part=group[i:i+cols*rows]; canvas=Image.new('RGB',(cols*w,((len(part)+cols-1)//cols)*h),'#222920');d=ImageDraw.Draw(canvas)
  for j,c in enumerate(part):
   x=j%cols*w;y=j//cols*h;d.rectangle((x+2,y+2,x+w-2,y+h-2),fill='#47523a',outline='#8b9479');d.text((x+6,y+5),f"{c['index']:03d} {c['kind']}",font=small,fill='white')
   if c.get('src'):
    im=fit(Image.open(root+'/'+c['src']),w-10,h-32);canvas.paste(im,(x+(w-im.width)//2,y+29+(h-32-im.height)//2),im)
   elif c.get('mob'):
    p=f"{temp}/thumbs/{c['index']}.png";im=Image.open(p).convert('RGBA');im=im.resize((im.width*2,im.height*2),Image.Resampling.NEAREST) if w>=270 else im;im=fit(im,w-10,h-30);canvas.paste(im,(x+(w-im.width)//2,y+25+(h-30-im.height)//2),im)
   else:
    for k,t in enumerate(['grass','snow','sand','lava']):
     im=fit(Image.open(f"{temp}/thumbs/{c['index']}-{t}.png"),w//2-8,(h-30)//2-6);canvas.paste(im,(x+k%2*(w//2)+4,y+28+k//2*((h-30)//2)),im)
  canvas.save(f"{temp}/{prefix}-{i//(cols*rows)+1:02}.jpg",quality=90)
sheet([c for c in items if c.get('src')],'props',5,4,240,220)
sheet([c for c in items if c.get('gnd')],'ground',3,2,300,170)
# pairs ordered by base monster ID (normal and boss) will both be visible
sheet([c for c in items if c.get('mob')],'mob',6,5,200,146)
