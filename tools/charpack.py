"""Công cụ đọc bộ hoạt ảnh 17 nhân vật (idle/attack/death 12 khung PNG + run 10 khung WebP).
Dùng chung cho tools/build_characters.py. Mọi hàm chỉ đọc file, không ghi."""
import os, itertools
import numpy as np
from scipy.ndimage import label
from PIL import Image

DIRS1 = ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE']                      # thứ tự tên file ở bộ 1
DIRS2 = ['0_north', '1_northwest', '2_west', '3_southwest', '4_south', '5_southeast', '6_east', '7_northeast']
GAME = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE']                       # thứ tự hàng trong atlas (khớp Anim.dirOf)

def strip(path, n):
    im = Image.open(path).convert('RGBA'); w = im.width // n
    return [im.crop((i * w, 0, (i + 1) * w, im.height)) for i in range(n)]

def webp(path):
    im = Image.open(path); out = []
    for i in range(im.n_frames):
        im.seek(i); out.append(im.convert('RGBA').copy())
    return out

def bbox(im, thr=24):
    a = np.asarray(im.getchannel('A')); ys, xs = np.where(a > thr)
    return None if len(xs) == 0 else (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)

def thumb(im, w=40, h=80):
    """Thu bbox vào khung w×h, nền xám giữa để so sánh hình dạng + màu."""
    b = bbox(im); c = im.crop(b); s = min(w / c.width, h / c.height)
    c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
    bg = Image.new('RGBA', (w, h), (128, 128, 128, 255)); bg.alpha_composite(c, ((w - c.width) // 2, (h - c.height) // 2))
    return np.asarray(bg.convert('RGB'), dtype=np.float32)

def best_assignment(cost):
    n = len(cost); best = None
    for perm in itertools.permutations(range(n)):
        s = sum(cost[i][perm[i]] for i in range(n))
        if best is None or s < best[0]: best = (s, perm)
    return best[1], best[0]


# ---------------------------------------------------------------- làm sạch + đặt khung
def defringe(im):
    """Xoá quầng xám/trắng bán trong suốt (tàn dư nền) quanh nhân vật và các mảng rời nhỏ."""
    a = np.asarray(im).copy(); al = a[..., 3].astype(np.int32); rgb = a[..., :3].astype(np.int32)
    mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / np.maximum(mx, 1)
    halo = (al < 238) & (sat < 0.14) & (mx > 140)                 # xám/trắng nhạt, chưa đặc → quầng nền
    al = np.where(halo, 0, al)
    al = np.where(al < 28, 0, al)
    # dải mép (≤2px cách vùng trong suốt) mà trắng/xám nhạt → tàn dư nền, xoá luôn
    dist = np.full(al.shape, 9, np.int32); solid = al > 0
    for k in range(1, 3):
        er = solid.copy()
        for ax in (0, 1):
            for sft in (k, -k): er &= np.roll(solid, sft, ax)
        dist = np.where(solid & ~er & (dist == 9), k, dist)
    al = np.where((dist <= 2) & (sat < 0.12) & (mx > 205), 0, al)
    # giữ khối liên thông lớn nhất + các khối đủ lớn gần nó (tóc/tà áo có thể rời)
    mask = al > 0; lab, n = label(mask)
    if n > 1:
        sizes = np.bincount(lab.ravel())[1:]; keep = {i + 1 for i, s in enumerate(sizes) if s >= max(60, 0.12 * sizes.max())}
        al = np.where(np.isin(lab, list(keep)), al, 0)
    # bóp mép 1px: viền còn lại trộn với nền xám nên làm alpha mép nhạt đi
    e = np.minimum.reduce([np.roll(al, s, ax) for ax in (0, 1) for s in (1, -1)] + [al])
    al = np.where((al > 0) & (e == 0), (al * 0.45).astype(np.int32), al)
    a[..., 3] = np.clip(al, 0, 255).astype(np.uint8); return Image.fromarray(a, 'RGBA')

def place(im, scale, anchor, cell, foot):
    """Phóng `im` theo `scale`, đặt điểm `anchor` (x,y trong ảnh gốc) vào `foot` trong khung `cell`=(w,h)."""
    w, h = max(1, round(im.width * scale)), max(1, round(im.height * scale)); r = im.resize((w, h), Image.LANCZOS)
    out = Image.new('RGBA', cell, (0, 0, 0, 0))
    ox, oy = round(foot[0] - anchor[0] * scale), round(foot[1] - anchor[1] * scale)
    # alpha_composite không nhận toạ độ âm → cắt tay
    sx, sy = max(0, -ox), max(0, -oy); dx, dy = max(0, ox), max(0, oy)
    cw, ch = min(w - sx, cell[0] - dx), min(h - sy, cell[1] - dy)
    if cw > 0 and ch > 0: out.alpha_composite(r.crop((sx, sy, sx + cw, sy + ch)), (dx, dy))
    return out
