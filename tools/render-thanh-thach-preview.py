"""Render technical previews from the actual Thanh Thach map data; requires Pillow.

python tools/render-thanh-thach-preview.py
These previews are for layout review, not approved final artwork or runtime backgrounds.
"""
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'maps'
OUT.mkdir(exist_ok=True)
DATA = json.loads(subprocess.check_output([
    'node', '-e', "const G=require('./tests/load').loadGame(); console.log(JSON.stringify({map:G.Data.Maps.lang_hoa_binh,props:G.Data.Props}))"
], cwd=ROOT, text=True))
m, assets = DATA['map'], DATA['props']
OX = OY = 72
N = 96
COLORS = {0: '#618b47', 1: '#aa8351', 2: '#9a9994', 3: '#477e91', 4: '#b49360'}
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 19)

# A coordinate plan (terrain, roads, buildings, NPC and routes) from the same tile matrix.
plan = Image.new('RGB', (N * 9 + 110, N * 9 + 120), '#f0e9d3')
d = ImageDraw.Draw(plan)
for y in range(N):
    for x in range(N):
        ax, ay = x * 9 + 55, y * 9 + 55
        t = m['ground'][y + OY][x + OX]
        if t != 3 and m['tiles'][y + OY][x + OX] == 3:
            t = 5
        d.rectangle((ax, ay, ax + 8, ay + 8), fill={**COLORS, 5: '#324c38'}[t])
for p in m['props']:
    x, y = p['x'] - OX, p['y'] - OY
    if 0 <= x < N and 0 <= y < N and p['fp'] > 0:
        fp = p['fp']
        d.rectangle((x * 9 + 55, y * 9 + 55, (x + fp) * 9 + 54, (y + fp) * 9 + 54), outline='#e7bd46', width=2)
for q in m['npcs']:
    x, y = q['x'] - OX, q['y'] - OY
    d.ellipse((x * 9 + 52, y * 9 + 52, x * 9 + 62, y * 9 + 62), fill='#f4df74', outline='#30291e', width=2)
sx, sy = m['spawn']['x'] - OX, m['spawn']['y'] - OY
d.ellipse((sx * 9 + 50, sy * 9 + 50, sx * 9 + 65, sy * 9 + 65), fill='#ed6548', outline='white', width=2)
for n in range(0, N, 8):
    a = n * 9 + 55
    d.line((a, 51, a, N * 9 + 55), fill='#e6e1d1', width=1)
    d.line((51, a, N * 9 + 55, a), fill='#e6e1d1', width=1)
    d.text((a - 3, 30), str(n), font=font, fill='#332d27')
    d.text((10, a - 8), str(n), font=font, fill='#332d27')
d.text((55, N * 9 + 66), 'Xanh: co | nau: duong | lam: suoi | sang: cau | vang: footprint | do: spawn', font=font, fill='#332d27')
plan.save(OUT / 'thanh-thach-thon-plan.png')

# An isometric overview using the same 64x32 projection and existing gameplay sprites.
S = .55
TW, TH = 64 * S, 32 * S
W, H = int(N * TW + 420), int(N * TH + 350)
img = Image.new('RGBA', (W, H), '#d5dbc1')
d = ImageDraw.Draw(img)
def at(x, y):
    return int((x - y) * TW / 2 + W / 2), int((x + y + 1) * TH / 2 + 80)
for sm in range(N * 2 - 1):
    for y in range(max(0, sm - N + 1), min(N - 1, sm) + 1):
        x = sm - y
        cx, cy = at(x, y)
        t = m['ground'][y + OY][x + OX]
        if t != 3 and m['tiles'][y + OY][x + OX] == 3:
            t = 5
        color = {**COLORS, 5: '#3a6040'}[t]
        d.polygon([(cx, cy - TH / 2), (cx + TW / 2, cy), (cx, cy + TH / 2), (cx - TW / 2, cy)], fill=color)
for p in sorted(m['props'], key=lambda o: o['x'] + o['y'] + (o['fp'] if o['fp'] else .5)):
    x, y = p['x'] - OX, p['y'] - OY
    if not 0 <= x < N or not 0 <= y < N:
        continue
    meta = assets[p['k']]
    f = ROOT / 'assets' / 'town' / (p['k'] + '.webp')
    if not f.exists():
        continue
    sc = {'b':1.75, 's':1.55, 'w':1.55, 'f':1.5, 't':1.35, 'p':1.35}.get(meta['tag'], 1) * S
    w, h = round(meta['w'] * sc), round(meta['h'] * sc)
    if w < 1 or h < 1:
        continue
    sprite = Image.open(f).convert('RGBA').resize((w, h), Image.Resampling.BICUBIC)
    if p['flip']:
        sprite = sprite.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    cx, cy = at(x, y)
    cy += (max(1, p['fp']) - 1) * TH / 2 + (meta['w'] * (1.75 if meta['tag'] == 'b' else 1.35) * .2 if p['fp'] else 4) * S
    img.alpha_composite(sprite, (round(cx - w / 2), round(cy - h)))
for q in m['npcs']:
    x, y = at(q['x'] - OX, q['y'] - OY)
    d.ellipse((x - 4, y - 8, x + 4, y), fill='#f4df74', outline='#30291e', width=2)
x, y = at(sx, sy)
d.ellipse((x - 6, y - 10, x + 6, y + 2), fill='#ed6548', outline='white', width=2)
final = img.convert('RGB')
final.thumbnail((1400, 850), Image.Resampling.LANCZOS)
final.quantize(colors=80, method=Image.Quantize.MEDIANCUT).save(OUT / 'thanh-thach-thon-isometric-draft.png', optimize=True)
