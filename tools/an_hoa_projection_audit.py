"""Visual diagnostic: overhead concept versus the game's actual 2:1 projection.

The right panel is a construction view computed from the tile plan, not artwork.
"""
from pathlib import Path
import importlib.util
import argparse
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description='Compare an overhead concept image with An Hòa Thôn game projection')
parser.add_argument('source',type=Path,help='Overhead concept image supplied for the review')
parser.add_argument('--output',type=Path,default=ROOT/'design/maps/an-hoa-thon-projection-audit.jpg')
args=parser.parse_args()
SOURCE=args.source
TARGET=args.output
spec=importlib.util.spec_from_file_location('layout',ROOT/'tools/an_hoa_layout.py')
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
W,H=1600,940
im=Image.new('RGB',(W,H),'#1c2724');d=ImageDraw.Draw(im)
def font(size,bold=False):
    p='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf'
    return ImageFont.truetype(p,size)
f24=font(24,True);f18=font(18);f16=font(16)
d.text((24,18),'KIỂM GÓC AN HÒA THÔN · ẢNH CŨ / LƯỚI GAME',font=f24,fill='#eee1bb')
d.text((28,66),'Ảnh cũ: trục đường nằm ngang và đứng trên màn hình',font=f18,fill='#d9d3bb')
d.text((824,66),'Lưới game: trục đường nghiêng +1:2 và −1:2',font=f18,fill='#d9d3bb')
source=Image.open(SOURCE).convert('RGB').resize((768,432),Image.Resampling.LANCZOS)
im.paste(source,(24,115))
# Reference street axes: a near-horizontal market road and a near-vertical
# route through the reed marsh. The brackets mark projection, not navigation.
d=ImageDraw.Draw(im,'RGBA')
d.line([(44,319),(745,319)],fill=(246,107,75,205),width=5)
d.line([(563,207),(563,460)],fill=(246,107,75,205),width=5)
d.rectangle((24,115,791,547),outline=(235,207,150,255),width=2)

# Draw the exact 64x32 isometric projection at 1/21.333 of game screen size:
# each ground tile's axes become (1.5,.75) and (-1.5,.75).
S=3; cx=1195; top=145
base=Image.new('RGB',(768*S,432*S),'#314133');b=ImageDraw.Draw(base)
colors={0:'#65844f',1:'#b59a68',2:'#3c7883',3:'#946d40',4:'#a9a397',5:'#8c9b51',6:'#6b5743'}
for y,row in enumerate(mod.terrain):
    for x,v in enumerate(row):
        u=(x-y)*1.5+384; vv=(x+y)*.75+30
        u*=S;vv*=S
        b.polygon(((u,vv-.75*S),(u+1.5*S,vv),(u,vv+.75*S),(u-1.5*S,vv)),fill=colors[v])
base=base.resize((768,432),Image.Resampling.LANCZOS)
im.paste(base,(808,115));d=ImageDraw.Draw(im,'RGBA')
d.rectangle((808,115,1575,547),outline=(235,207,150,255),width=2)
def pt(x,y): return (808+384+(x-y)*1.5,115+30+(x+y)*.75)
for (x,y),label in [((82,120),'Cổng'),((111,106),'Đình'),((151,119),'Cầu'),((175,100),'Bãi lau')]:
    u,v=pt(x,y)
    d.ellipse((u-6,v-6,u+6,v+6),fill=(243,217,128,255),outline=(26,33,31,255),width=2)
    d.text((u+8,v-18),label,font=f16,fill=(253,236,189,255),stroke_width=2,stroke_fill=(22,31,27,255))

# A big 12x5 tile base gives an unambiguous footprint scale/reference.
def tile_pt(x,y): return (1060+(x-y)*16,654+(x+y)*8)
corners=[tile_pt(0,0),tile_pt(12,0),tile_pt(12,5),tile_pt(0,5)]
d.polygon(corners,fill=(92,110,92,255),outline=(245,192,111,255),width=4)
d.text((827,590),'Chân đình 12×5 ô khi chiếu đúng góc:',font=f18,fill='#eee1bb')
d.line((tile_pt(0,0),tile_pt(12,0)),fill='#e96e4f',width=5)
d.line((tile_pt(0,0),tile_pt(0,5)),fill='#54b5ac',width=5)
d.text((827,855),'Ảnh cũ chỉ giữ làm ý tưởng bố cục. Hình bên phải là hình học chuẩn, chưa phải art.',font=f18,fill='#e4d1a8')
im.save(TARGET,quality=65,optimize=True)
print(TARGET)
