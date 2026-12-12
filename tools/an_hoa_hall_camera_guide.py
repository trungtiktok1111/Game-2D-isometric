"""Exact 2:1 projected construction guide, independent of generated art."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'design/maps/an-hoa-dinh-camera-guide.png'
im=Image.new('RGB',(1280,720),'#e7e2d6')
d=ImageDraw.Draw(im)
try:
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19)
 title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
except OSError:
 font=title=ImageFont.load_default()
def point(x,y,z=0): return (520+32*x-32*y,280+16*x+16*y-z)
# 12 x 5 cells projected by the actual game's 64 x 32 tile axes.
A,B,C,D=point(0,0),point(12,0),point(12,5),point(0,5)
Ah,Bh,Ch,Dh=[(x,y-175) for x,y in (A,B,C,D)]
d.polygon((D,C,Ch,Dh),fill='#bba784',outline='#76583a',width=3)
d.polygon((B,C,Ch,Bh),fill='#988e78',outline='#76583a',width=3)
d.polygon((Ah,Bh,Ch,Dh),fill='#55584f',outline='#313d37',width=4)
d.line((A,B,C,D,A),fill='#d48e37',width=6)
d.line((Ah,Bh,Ch,Dh,Ah),fill='#33473f',width=4)
for p in (A,B,C,D): d.ellipse((p[0]-5,p[1]-5,p[0]+5,p[1]+5),fill='#d4782e')
d.line((A,B),fill='#eb6d40',width=7);d.line((A,D),fill='#2b8f8f',width=7)
d.text((40,30),'AN HÒA THÔN · KHUNG GÓC ĐÌNH',font=title,fill='#233731')
d.text((40,68),'Lưới game 64×32 px / ô · trục màn hình (+32,+16) và (−32,+16)',font=font,fill='#41514b')
d.text((845,205),'B = 12 ô',font=font,fill='#aa492b')
d.text((260,380),'S = 5 ô',font=font,fill='#277876')
d.text((40,652),'Hai cạnh mặt đất nghiêng ±1:2. Không có cạnh mặt trước nằm ngang.',font=font,fill='#233731')
im.save(OUT)
print(OUT)
