#!/usr/bin/env python3
"""Export the eight painted terrain studies to periodic 2:1 ground tiles.

Input is a set of original, independently painted 1774x887 transparent diamonds.
The square ground coordinate system is recovered before edge repair, so every
variant has the same boundary texels and may be mixed with its siblings.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/maps/terrain-v1'
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT / 'source'
PAINTINGS = {
    'desert_sand': 'desert_sand.png',
    'snowfield': 'snowfield.png',
    'coastal_sand': 'coastal_sand.png',
    'marsh_soil': 'marsh_soil.png',
    'ruin_stone': 'ruin_stone.png',
    'meadow_grass': 'meadow_grass.png',
    'city_paving': 'city_paving.png',
    'alpine_granite': 'alpine_granite.png',
    'frozen_lake': 'frozen_lake.png',
    'deep_sea': 'deep_sea.png',
    'marsh_water': 'marsh_water.png',
    'river_water': 'river_water.png',
    'desert_rubble': 'desert_rubble.png',
    'ravine_rock': 'ravine_rock.png',
}
BLOCKED = set(list(PAINTINGS)[8:])
BLOCKED_FOR_GROUND = {
    'desert_sand':'desert_rubble', 'snowfield':'frozen_lake',
    'coastal_sand':'deep_sea', 'marsh_soil':'marsh_water',
    'ruin_stone':'ravine_rock', 'meadow_grass':'river_water',
    'city_paving':'river_water', 'alpine_granite':'ravine_rock',
}

# The mapping is an art-production grouping, not a claim that the remaining
# unique scenery, transition, water, bridge and collision assets exist.
GROUPS = [
 ('capital', 'city_paving', ['Sơn Hà Đế Đô']),
 ('city', 'city_paving', ['Chu Tước Thành', 'Bạch Hổ Thành', 'Huyền Vũ Thành', 'Phượng Hoàng Thành', 'Thanh Long Thành']),
 ('settlement', 'meadow_grass', ['Thanh Thạch Thôn', 'Lạc Nhật Thôn', 'Cửu Long Trấn', 'Thanh Khê Trấn', 'Thanh Vân Huyện', 'Lâm Giang Huyện']),
 ('sect', 'alpine_granite', ['Thiếu Lâm', 'Võ Đang', 'Cái Bang', 'Nga My', 'Đường Môn', 'Minh Giáo', 'Ngũ Độc', 'Hoa Sơn', 'Cổ Mộ', 'Côn Lôn']),
 ('desert', 'desert_sand', ['Hoàng Thổ Pha', 'Huyền Sa Cốc', 'Lưu Sa Nhai', 'Xích Thạch Quan', 'Vô Ảnh Sa Hải', 'Tàn Nhật Cổ Đạo', 'Hắc Phong Liệt Cốc', 'Thiên Hoang Tuyệt Vực']),
 ('north', 'snowfield', ['Tùng Vân Pha', 'Bạch Vân Sơn', 'Hàn Tuyền Cốc', 'Sương Phong Đài', 'Tuyết Ẩn Sơn', 'Băng Hà Tuyệt Lộ', 'Huyền Băng Nhai', 'Cửu Hàn Thiên Quan']),
 ('coast', 'coastal_sand', ['Thanh Triều Châu', 'Bích Hải Nhai', 'Hải Vân Đảo', 'Long Triều Than', 'Thương Lãng Hải Vực', 'Vọng Hải Cổ Thành', 'U Hải Thâm Uyên', 'Vô Tận Hải Uyên']),
 ('swamp', 'marsh_soil', ['Nam Trúc Lâm', 'Tử Đằng Cốc', 'Mê Vụ Đầm', 'Cổ Mộc U Lâm', 'Vạn Độc Trạch', 'Huyết Liên Đàm', 'Minh Âm U Cốc', 'Vô Sinh Mật Lâm']),
 ('ruins', 'ruin_stone', ['Phi Vân Pha', 'Lạc Anh Sơn', 'Cổ Kiếm Nhai', 'Thiên Trụ Thạch Lâm', 'Đoạn Hồn Quan', 'Tàn Bia Cổ Địa', 'U Minh Cổ Tự', 'Thiên Khuyết Cấm Địa']),
]
OVERRIDES = {
    'Bạch Hổ Thành': 'snowfield', 'Huyền Vũ Thành': 'snowfield',
    'Chu Tước Thành': 'ruin_stone', 'Thanh Long Thành': 'coastal_sand',
    'Lạc Nhật Thôn': 'desert_sand', 'Cửu Long Trấn': 'coastal_sand',
    'Lâm Giang Huyện': 'coastal_sand', 'Thiếu Lâm': 'ruin_stone',
    'Võ Đang': 'alpine_granite', 'Cái Bang': 'city_paving',
    'Nga My': 'alpine_granite', 'Đường Môn': 'meadow_grass',
    'Minh Giáo': 'desert_sand', 'Ngũ Độc': 'marsh_soil',
    'Hoa Sơn': 'alpine_granite', 'Cổ Mộ': 'ruin_stone',
    'Côn Lôn': 'snowfield',
    'Tùng Vân Pha': 'alpine_granite', 'Bạch Vân Sơn': 'alpine_granite',
    'Phi Vân Pha': 'alpine_granite', 'Lạc Anh Sơn': 'meadow_grass',
}
NEEDS = {
 'capital': ['lát quảng trường', 'đường phố', 'tường/cổng', 'bậc thềm', 'kênh nước'],
 'city': ['đường và lát sân riêng', 'tường/cổng thành', 'bờ nước hoặc núi theo vị trí'],
 'settlement': ['đường đất', 'mép cỏ/đất', 'bờ suối và cầu', 'ruộng/vườn', 'rừng ngoài làng'],
 'sect': ['bậc thang', 'vách núi', 'sân tông môn', 'cây theo khí hậu'],
 'desert': ['đá cát', 'cồn cát', 'mép đường hoang', 'vách và tàn tích'],
 'north': ['băng/nước lạnh', 'mép tuyết/đá', 'vách tuyết', 'rừng thông'],
 'coast': ['nước biển', 'bờ sóng', 'vách biển', 'cầu/bến'],
 'swamp': ['nước đầm', 'bờ bùn', 'lau/sậy', 'cây đầm và vùng chặn'],
 'ruins': ['vách đá', 'bậc đá', 'nền di tích', 'tường đổ'],
}

def sample_painting(path, n=256):
    im = np.asarray(Image.open(path).convert('RGB'), dtype=np.float32)
    h, w = im.shape[:2]
    u, v = np.meshgrid((np.arange(n)+.5)/n, (np.arange(n)+.5)/n)
    # Use only the inner half of the painted area: the generator darkened the
    # outer diamond borders, and baking those borders into each tile created
    # an artificial grid when the map was assembled.
    uu, vv = .25+.5*u, .25+.5*v
    x = np.clip((.5+.5*(uu-vv))*(w-1),0,w-2)
    y = np.clip(.5*(uu+vv)*(h-1),0,h-2)
    x0,y0=np.floor(x).astype(int),np.floor(y).astype(int)
    a,b=(x-x0)[...,None],(y-y0)[...,None]
    return (im[y0,x0]*(1-a)*(1-b)+im[y0,x0+1]*a*(1-b)
            +im[y0+1,x0]*(1-a)*b+im[y0+1,x0+1]*a*b)

def periodic(tex, band=26):
    tex = tex.copy(); n=len(tex)
    # Paired boundary colors are fixed before applying a smooth local repair.
    lr=(tex[:,0]+tex[:,-1])/2
    for i in range(band):
        t=(1-i/band)**2
        tex[:,i]=tex[:,i]*(1-t)+lr*t
        tex[:,-i-1]=tex[:,-i-1]*(1-t)+lr*t
    tb=(tex[0]+tex[-1])/2
    for i in range(band):
        t=(1-i/band)**2
        tex[i]=tex[i]*(1-t)+tb*t
        tex[-i-1]=tex[-i-1]*(1-t)+tb*t
    tex[:,0]=tex[:,-1]=(tex[:,0]+tex[:,-1])/2
    tex[0]=tex[-1]=(tex[0]+tex[-1])/2
    return tex

def project(tex, w=384,h=192):
    yy, xx=np.mgrid[0:h,0:w]
    x=(xx+.5)/w-.5; y=(yy+.5)/h
    u=y+x; v=y-x
    edge=np.minimum.reduce([u,v,1-u,1-v])
    # Sample with wrap so the opposite shared edges have matching colors.
    n=len(tex); ui=(np.mod(u,1)*n).astype(int)%n; vi=(np.mod(v,1)*n).astype(int)%n
    color=tex[vi,ui].astype(np.uint8)
    # Give adjoining antialiased diamonds about half a pixel of overlap;
    # otherwise the canvas background shows through as a bright tile grid.
    alpha=np.clip(edge*min(w,h)*2+1.1,0,1)
    return Image.fromarray(np.dstack([color,(alpha*255).astype(np.uint8)]),'RGBA')

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    manifest={'version':'terrain-surface-v1-draft','projection':{'display':[64,32], 'master':[384,192], 'axes':[[32,16],[-32,16]]},
              'state':'draft: ground surfaces only, not approved, not complete environment kits',
              'families':{}, 'locations':[]}
    previews=[]
    for family, filename in PAINTINGS.items():
        source=SRC/filename
        if not source.exists(): raise FileNotFoundError(source)
        base=periodic(sample_painting(source))
        files=[]
        for k in range(4):
            tex=base.copy()
            if k:
                # Interior-only coherent pigment variation; the edges remain identical.
                rng=np.random.default_rng(410+k)
                n=len(tex); y,x=np.mgrid[0:n,0:n]
                envelope=np.sin(math.pi*x/(n-1))**2*np.sin(math.pi*y/(n-1))**2
                noise=rng.normal(0,1,(n,n)); blur=Image.fromarray(np.uint8(np.clip(noise*24+128,0,255))).resize((32,32),Image.Resampling.BILINEAR).resize((n,n),Image.Resampling.BICUBIC)
                amount=(np.asarray(blur,dtype=np.float32)-128)*.2*envelope
                tex=np.clip(tex+amount[...,None],0,255)
            master=project(tex); folder=OUT/family; folder.mkdir(exist_ok=True)
            stem=f'{family}_{k:02}'
            master.save(folder/f'{stem}_master.png',optimize=True)
            master.resize((64,32),Image.Resampling.LANCZOS).save(folder/f'{stem}_64x32.png',optimize=True)
            files.append({'id':stem,'master':f'{family}/{stem}_master.png', 'runtime':f'{family}/{stem}_64x32.png',
                          'layer':'ground','walkable':family not in BLOCKED,'anchor':[32,16],'footprint':[1,1]})
        manifest['families'][family]={'material':family.replace('_',' '),'role':'blocked' if family in BLOCKED else 'walkable',
                                      'painted_source':f'source/{filename}',
                                      'variants':files,'transition_status':'missing',
                                      'blocked_props_status':'missing'}
        # A compact 4x4 seam review board in the same screen axes.
        canvas=Image.new('RGBA',(500,290),(242,238,226,255))
        for j in range(4):
            for i in range(4):
                tile=Image.open(OUT/family/f'{family}_{(i+2*j)%4:02}_master.png').resize((96,48),Image.Resampling.LANCZOS)
                canvas.alpha_composite(tile,(202+(i-j)*48,14+(i+j)*24))
        ImageDraw.Draw(canvas).text((14,259),family,fill=(31,48,38,255))
        previews.append(canvas)
    for group,default,names in GROUPS:
        for name in names:
            family=OVERRIDES.get(name,default)
            manifest['locations'].append({'id':f'{group}_{len(manifest["locations"])+1:02d}', 'name':name,
                 'group':group,'ground_family':family,'ground_tile_ids':[f'{family}_{i:02}' for i in range(4)],
                 'blocked_family':BLOCKED_FOR_GROUND[family],
                 'additional_assets_required':NEEDS[group], 'coverage':'ground prototype only'})
    assert len(manifest['locations'])==62
    (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    board=Image.new('RGB',(1000,math.ceil(len(previews)/2)*290),(242,238,226))
    for i,im in enumerate(previews): board.paste(im.convert('RGB'),((i%2)*500,(i//2)*290))
    board.save(OUT/'terrain-family-seam-review.png')
    print(f'{len(PAINTINGS)} families x 4 tile variants = {len(PAINTINGS)*4} master + runtime PNG; 62 locations mapped')

if __name__ == '__main__': main()
