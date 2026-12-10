#!/usr/bin/env python3
"""Build the Shaolin monk run-cycle atlas from 8 AI-generated 5x2 sheets.
usage: build_sprites.py SRC_DIR OUT_PNG OUT_JS
SRC_DIR holds the 8 sheets (see SHEETS); OUT_JS gets the atlas metadata as a Game.Data.Sprites entry."""
import sys, json
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, __import__('os').path.dirname(__file__))
from matte import composite_white, has_real_alpha, flood_bg

# row order = Anim directions: 0=E 1=SE 2=S 3=SW 4=W 5=NW 6=N 7=NE. (file, mirror)
SHEETS = [('23', False), ('27', False), ('30', False), ('24', False), ('25', False), ('26', True), ('26', False), ('26', False)]   # NW/NE: ảnh 29 hiện mặt khi chạy lên → dùng cảnh chạy nhìn từ lưng (26), NW lật gương
COLS, FR_W, FR_H = 10, 144, 144       # atlas cell size (2x of the in-game size)
TARGET_H = 112                         # character height inside a cell (px at 2x)
FOOT_Y = 132                           # foot baseline inside the cell
FOOT_X = FR_W // 2
SCALE_TWEAK = {}                       # per-row scale multiplier if a sheet came out too big/small


def subject(im):
    """(rgba float image in 0..255 straight alpha, mask)"""
    if has_real_alpha(im):
        a = np.array(im.convert('RGBA')).astype(np.float32); return a, a[..., 3] > 16
    rgb = composite_white(im); bg = flood_bg(rgb, tol=7); fg = ~bg
    m = Image.fromarray((fg * 255).astype(np.uint8))
    m = m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))   # shave the white fringe, soften the edge
    alpha = np.array(m).astype(np.float32); out = np.dstack([rgb.astype(np.float32), alpha]); return out, alpha > 40


def cells(w, h):
    cw, ch = w / 5, h / 2
    for r in range(2):
        for c in range(5):
            yield int(round(c * cw)), int(round(r * ch)), int(round((c + 1) * cw)), int(round((r + 1) * ch))


def largest_blobs(mask, min_frac=0.004):
    """keep connected components bigger than min_frac of the cell (drops specks)."""
    from collections import deque
    h, w = mask.shape; lab = np.zeros((h, w), np.int32); n = 0; sizes = {}
    for y0 in range(h):
        for x0 in range(w):
            if mask[y0, x0] and not lab[y0, x0]:
                n += 1; q = deque([(y0, x0)]); lab[y0, x0] = n; s = 0
                while q:
                    y, x = q.popleft(); s += 1
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]: lab[ny, nx] = n; q.append((ny, nx))
                sizes[n] = s
    keep = {k for k, v in sizes.items() if v >= min_frac * h * w}
    return np.isin(lab, list(keep))


def process(path, mirror):
    im = Image.open(path); arr, mask = subject(im); h, w = mask.shape; frames = []
    for x0, y0, x1, y1 in cells(w, h):
        m = largest_blobs(mask[y0:y1, x0:x1]); ys, xs = np.where(m)
        sub = arr[y0:y1, x0:x1].copy(); sub[..., 3] = np.where(m, sub[..., 3], 0)
        frames.append(dict(img=sub, bbox=(xs.min(), ys.min(), xs.max() + 1, ys.max() + 1), cx=float((xs * sub[ys, xs, 3]).sum() / sub[ys, xs, 3].sum())))
    hs = [f['bbox'][3] - f['bbox'][1] for f in frames]; bottoms = [f['bbox'][3] for f in frames]
    return frames, float(np.median(hs)), float(np.median(bottoms))


def build(src, out_png, out_js):
    atlas = Image.new('RGBA', (COLS * FR_W, 8 * FR_H), (0, 0, 0, 0)); info = []
    for row, (name, mirror) in enumerate(SHEETS):
        frames, mh, mb = process(f'{src}/{name}.webp', mirror)
        s = TARGET_H / mh * SCALE_TWEAK.get(row, 1.0)
        widths = []
        for i, f in enumerate(frames):
            im = Image.fromarray(np.clip(f['img'], 0, 255).astype(np.uint8), 'RGBA').convert('RGBa')
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS).convert('RGBA')
            cx = f['cx'] * s; bottom = mb * s       # sheet-level baseline keeps the natural bob of the run
            ox, oy = round(FOOT_X - cx), round(FOOT_Y - bottom)
            cell = Image.new('RGBA', (FR_W, FR_H), (0, 0, 0, 0)); cell.alpha_composite(im, (max(0, ox), max(0, oy)), (max(0, -ox), max(0, -oy))) if ox >= 0 and oy >= 0 else cell.paste(im, (ox, oy), im)
            if mirror: cell = cell.transpose(Image.FLIP_LEFT_RIGHT)
            atlas.paste(cell, (i * FR_W, row * FR_H))
            ys, xs = np.where(np.array(cell)[..., 3] > 40); widths.append(int(xs.max() - xs.min()) if len(xs) else 999)
        idle = int(np.argmin(widths)); info.append(dict(sheet=name, mirror=mirror, idle=idle, scale=round(s, 4)))
    atlas.save(out_png, optimize=True)
    meta = dict(file='assets/sprites/thieulam_run.png', frameW=FR_W, frameH=FR_H, cols=COLS, rows=8, footX=FOOT_X, footY=FOOT_Y, drawScale=0.5, fps=14, idle=[r['idle'] for r in info])
    open(out_js, 'w').write("(function () {\n  const G = globalThis.Game;\n  G.Data.Sprites = G.Data.Sprites || {};\n  // Atlas chạy 8 hướng (hàng: Đ, ĐN, N, TN, T, TB, B, ĐB), 10 khung mỗi hàng. Sinh bởi tools/build_sprites.py.\n  G.Data.Sprites.thieulam = " + json.dumps(meta) + ";\n})();\n")
    print(json.dumps(info))

if __name__ == '__main__':
    build(*sys.argv[1:4])
