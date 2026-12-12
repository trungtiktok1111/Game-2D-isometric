"""Render the draft An Hòa Thôn layout from reusable game sprites and tile data.

This is a review drawing, not a pre-rendered gameplay background. Coordinates in
design/maps/an-hoa-thon-plan.json are the source of truth for the later build.
"""
from __future__ import annotations

import json
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PLAN = json.loads((ROOT / "design/maps/an-hoa-thon-plan.json").read_text())
OUT = ROOT / "design/maps"
R = random.Random(12012)
S = 12  # half of the 24x12 preview tile
OX, OY = 1400, 266
W, H = 2800, 1690

def xy(x, y):
    return (round(OX + (x-y)*S), round(OY + (x+y)*S/2))

def font(size, serif=False):
    paths = (["/usr/share/fonts/truetype/noto/NotoSerif-Regular.ttf"] if serif else []) + [
        "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in paths:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()

def near_segment(x, y, a, b):
    dx, dy = b[0]-a[0], b[1]-a[1]
    t = min(1, max(0, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy or 1)))
    return math.hypot(x-a[0]-dx*t, y-a[1]-dy*t)

def near_path(x, y, points):
    return min(near_segment(x, y, a, b) for a, b in zip(points, points[1:]))

def in_rect(x, y, rect):
    rx, ry, rw, rh = rect
    return rx <= x < rx+rw and ry <= y < ry+rh

river = PLAN["terrain"]["river"]
roads = PLAN["terrain"]["roads"]
fields = PLAN["terrain"]["fields"]
bridge = PLAN["terrain"]["bridge"]
plaza = PLAN["terrain"]["plaza"]
pond = PLAN["terrain"]["pond"]

def material(x, y):
    if in_rect(x, y, bridge):
        return "plank"
    if near_path(x, y, river) < PLAN["terrain"]["river_width"]/2 or (
        ((x-pond[0]-pond[2]/2)/(pond[2]/2))**2 +
        ((y-pond[1]-pond[3]/2)/(pond[3]/2))**2 < 1):
        return "water"
    if in_rect(x, y, plaza):
        return "stone"
    if any(near_path(x, y, r["points"]) < r["width"]/2 for r in roads):
        return "dirt"
    if any(in_rect(x, y, f) for f in fields):
        return "rice"
    return "grass"

palette = {
    "grass": [(76, 112, 63), (80, 117, 65), (84, 121, 68), (73, 107, 61)],
    "dirt": [(160, 132, 89), (165, 135, 92), (153, 126, 84)],
    "stone": [(153, 147, 125), (163, 157, 134), (144, 139, 121)],
    "water": [(54, 113, 121), (57, 122, 131), (66, 132, 137)],
    "plank": [(112, 76, 46), (124, 83, 48), (132, 94, 57)],
    "rice": [(132, 143, 70), (147, 151, 68), (121, 135, 63)],
}

im = Image.new("RGB", (W, H), (30, 43, 34))
d = ImageDraw.Draw(im)
for y in range(H):
    col = (int(35+10*y/H), int(47+7*y/H), int(38+4*y/H))
    d.line((0, y, W, y), fill=col)
d.polygon([xy(0, 0), xy(96, 0), xy(96, 96), xy(0, 96)], fill=(28, 33, 26))

# Ground diamonds: the same 2:1 coordinate convention used by Game.Map.toScreen.
for s in range(192):
    for y in range(96):
        x = s-y
        if not 0 <= x < 96:
            continue
        kind = material(x+0.5, y+0.5)
        cx, cy = xy(x+0.5, y+0.5)
        variant = palette[kind][(x*7 + y*11 + x*y) % len(palette[kind])]
        diamond = [(cx, cy-6), (cx+12, cy), (cx, cy+6), (cx-12, cy)]
        d.polygon(diamond, fill=variant)
        if kind == "water" and (x*13+y*7) % 9 == 0:
            d.line((cx-6, cy, cx-1, cy-2), fill=(100, 158, 155), width=1)
        elif kind == "rice" and (x+y) % 2 == 0:
            d.line((cx, cy-2, cx-1, cy-5), fill=(192, 168, 72), width=1)
        elif kind == "stone" and (x+y) % 3 == 0:
            d.line((cx-4, cy+2, cx+4, cy+2), fill=(128, 124, 105), width=1)
        elif kind == "plank":
            d.line((cx-6, cy-1, cx+6, cy+2), fill=(66, 49, 31), width=1)

# A narrow shore transition is visible at the water boundary, and remains a
# separate resource requirement in the approved build rather than a baked map.
for y in range(5, 91):
    for x in range(66, 86):
        if material(x, y) == "water" or material(x+1, y) != "water":
            continue
        a, b = xy(x+0.6, y+0.6), xy(x+1.3, y+0.6)
        d.line((a, b), fill=(176, 157, 111), width=2)

props = []
def prop(asset, x, y, flip=False, scale=1):
    props.append((x+y, asset, x, y, flip, scale))

# Buildings and landmarks come directly from the reviewable coordinate plan.
for a, x, y in PLAN["buildings"]:
    prop(a, x, y, flip=a.startswith("dq_nha") and x%2==0,
         scale=1.15 if a == "dq_cay_da" else 1)

# Cultivated rows are shaped by the fields, never thrown across roads.
for f in fields:
    x0, y0, fw, fh = f
    for y in range(y0+1, y0+fh-1, 3):
        for x in range(x0+1+(y%2), x0+fw-1, 4):
            if material(x, y) == "rice" and R.random() < .83:
                prop("dq_khom_lua_chin", x, y, scale=.74)

# Grove and border trees are grouped; preserve the entrance, road, plaza,
# houses, rice plots and river as open/legible spaces.
for cx, cy, rx, ry, n in [(12, 17, 11, 11, 24), (13, 40, 8, 8, 14),
                           (65, 14, 18, 9, 28), (88, 31, 7, 18, 28),
                           (88, 72, 8, 14, 22), (12, 89, 10, 7, 18)]:
    for _ in range(n):
        x = max(3, min(92, round(cx+R.gauss(0, rx/2))))
        y = max(3, min(92, round(cy+R.gauss(0, ry/2))))
        if material(x, y) != "grass" or near_path(x, y, roads[0]["points"]) < 5:
            continue
        prop("dq_bui_tre" if R.random() < .70 else "dq_cay_da", x, y,
             flip=R.random() < .5, scale=R.uniform(.78, 1.04))

for _, a, x, y, flip, amount in sorted(props):
    src = ROOT / "assets/town" / (a+".webp")
    if not src.exists():
        raise FileNotFoundError(src)
    sprite = Image.open(src).convert("RGBA")
    tag_scale = 1.75 if a.startswith(("dq_nha", "dq_kho", "dq_chuong", "dq_coi_xay", "m21_dinh")) else 1.35
    if a == "m20_cong_lang":
        tag_scale = 1.55
    if "sap_" in a or "choi_" in a:
        tag_scale = 1.55
    factor = .375*tag_scale*amount
    sw, sh = (max(1, round(v*factor)) for v in sprite.size)
    sprite = sprite.resize((sw, sh), Image.Resampling.LANCZOS)
    if flip:
        sprite = sprite.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    px, py = xy(x, y)
    d.ellipse((px-sw*.27, py-4, px+sw*.27, py+5), fill=(37, 48, 34))
    im.paste(sprite, (round(px-sw/2), round(py-sh+sw*.16)), sprite)

d = ImageDraw.Draw(im)
title_font = font(62, True); sub_font = font(28); label_font = font(24)
d.text((90, 58), "AN HÒA THÔN", font=title_font, fill=(239, 221, 174))
d.text((94, 136), "BẢN VẼ MẶT BẰNG • GÓC NHÌN ISOMETRIC 2:1 • 96 × 96 Ô",
       font=sub_font, fill=(184, 197, 168))
d.line((91, 197, 2708, 197), fill=(132, 121, 79), width=2)

points = [
    ("01", "Cổng Tây · từ Lục Thủy Cốc", (7, 49), (103, 442)),
    ("02", "Xóm nhà và ngõ", (31, 28), (450, 340)),
    ("03", "Sân đình · giếng · cây đa", (48, 49), (1700, 434)),
    ("04", "Chợ nhỏ · thợ rèn", (63, 43), (2295, 590)),
    ("05", "Cầu tre qua sông", (77, 49), (2290, 950)),
    ("06", "Vườn ven sông", (87, 30), (2330, 360)),
    ("07", "Đồng lúa · ao · kho", (27, 80), (560, 1295)),
]
for num, name, at, label in points:
    px, py = xy(*at)
    lx, ly = label
    d.line((px, py, lx+18, ly+18), fill=(225, 208, 148), width=2)
    d.ellipse((px-8, py-8, px+8, py+8), fill=(237, 212, 131), outline=(69, 51, 31), width=2)
    d.rounded_rectangle((lx, ly, lx+max(290, round(d.textlength(name, font=label_font))+76), ly+48),
                        radius=11, fill=(34, 43, 33), outline=(172, 155, 105), width=2)
    d.text((lx+13, ly+10), num+"  "+name, font=label_font, fill=(242, 230, 196))

d.rounded_rectangle((87, 1503, 2712, 1643), radius=15, fill=(26, 35, 28),
                    outline=(121, 112, 80), width=2)
d.text((121, 1522), "ĐƯỜNG CHÍNH", font=font(23), fill=(214, 198, 150))
d.text((400, 1522), "Cổng Tây / sân đình / chợ / cầu; ngõ Bắc nối xóm nhà, ngõ Nam nối ruộng.",
       font=font(24), fill=(229, 232, 210))
d.text((121, 1575), "TRẠNG THÁI", font=font(23), fill=(214, 198, 150))
d.text((400, 1575), "Bản xem trước từ tài nguyên rời; chưa thay bản đồ đang chơi. Các ô nước chặn, cầu đi được.",
       font=font(24), fill=(183, 204, 185))
im.save(OUT / "an-hoa-thon-map-draft.png", optimize=True)
im.save(OUT / "an-hoa-thon-map-draft.webp", "WEBP", quality=89, method=6)
print(OUT / "an-hoa-thon-map-draft.png")
