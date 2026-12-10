#!/usr/bin/env python3
"""Đóng gói cảnh CHẠY 8 hướng cho các nhân vật từ bộ `Wuxia_Reference_Run_*` (10 khung × dir0..dir7, PNG 256×512).

  python3 tools/build_run.py RUN_DIR OUT_DIR js/data/sprites.js [--preview PNG_DIR]

RUN_DIR  thư mục chứa các thư mục giải nén `<Phái>/<Nhân_vật>/dir0..dir7/frame_00..09.png`.
OUT_DIR  nơi ghi `<skin>_run.webp` (cột = 10 khung, hàng = 8 hướng theo thứ tự game E,SE,S,SW,W,NW,N,NE).
OUT_JS   js/data/sprites.js: chỉ thêm/ghi đè state `run` của từng skin, các state khác giữ nguyên.

Nhãn hướng của bộ clip (đã đo bằng mắt trên cả 17 nhân vật, giống nhau mọi nhân vật):
  dir0 = nhìn ngang sang PHẢI (E)      dir1 = chếch phải-trước (SE)    dir2 = chếch phải-trước gần chính diện
  dir3 = chính diện (S)                 dir4 = chếch trái-trước (SW)    dir5 = nhìn ngang sang TRÁI (W)
  dir6 = chếch trái-lưng (NW)           dir7 = quay lưng (N)            — không có hướng NE nên NE = lật gương NW.
Thiếu Lâm giữ atlas chạy cũ (`thieulam_run.png`), không ghi đè.
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

FOLDER = {  # thư mục nhân vật → id skin trong game
    'Vo_Dang_Nam': 'vodang_nam', 'Vo_Dang_Nu': 'vodang_nu', 'Cai_Bang_Nam': 'caibang_nam', 'Cai_Bang_Nu': 'caibang_nu',
    'Duong_Mon_Nam': 'duongmon_nam', 'Duong_Mon_Nu': 'duongmon_nu', 'Ngu_Doc_Nam': 'ngudoc_nam', 'Ngu_Doc_Nu': 'ngudoc_nu',
    'Minh_Giao_Nam': 'minhgiao_nam', 'Minh_Giao_Nu': 'minhgiao_nu', 'Con_Lon_Nam': 'conlon_nam', 'Con_Lon_Nu': 'conlon_nu',
    'Hoa_Son_Nam': 'hoason_nam', 'Hoa_Son_Nu': 'hoason_nu', 'Nga_My_Nu': 'ngamy_nu', 'Co_Mo_Nu': 'como_nu'}
# hàng game (E,SE,S,SW,W,NW,N,NE) → (dir nguồn, lật gương?)
RUNMAP = [(0, False), (1, False), (3, False), (4, False), (5, False), (6, False), (7, False), (6, True)]
CROP = (0, 232, 256, 496)        # giống idle/attack: chân ở y=480 của khung 256×512
CELL = (128, 132); FOOT = (64, 124); NF = 10
STATE = {'frames': NF, 'fps': 14, 'frameW': CELL[0], 'frameH': CELL[1], 'footX': FOOT[0], 'footY': FOOT[1], 'drawScale': 0.5}


def load(path):
    return Image.open(path).convert('RGBA')


def matte(im, lo=228):
    """Gỡ nền xám/sương/ô caro dính sẵn trong khung: điểm xám nhạt chưa đặc (alpha < lo) bị bỏ, giữ các mảng lớn nhất, lấp lỗ."""
    a = np.asarray(im.convert('RGBA')).copy(); al = a[..., 3].astype(int); rgb = a[..., :3].astype(int)
    mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / np.maximum(mx, 1)
    keep = ndi.binary_opening((al > 24) & ~((al < lo) & (sat < 0.2)), iterations=1)
    lab, n = ndi.label(keep)
    if n:
        sz = ndi.sum(keep, lab, range(1, n + 1)); keep = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 0.08 * sz.max()])
    keep = ndi.binary_fill_holes(keep)
    a[..., 3] = np.where(keep, np.where(al >= lo, 255, al), 0)
    return Image.fromarray(a)


def measure(im):
    m = np.asarray(im)[..., 3] > 40; ys, xs = np.where(m)
    if not len(ys): return None
    return dict(top=ys.min(), bot=ys.max(), h=ys.max() - ys.min() + 1, area=int(m.sum()), cx=float(xs.mean()))


def place(im, info, scale, flip):
    """Đặt khung (đã nhân scale) sao cho chân (đáy) ở y=480 và trọng tâm ngang ở x=128 của khung 256×512, rồi cắt CROP."""
    w, h = im.size; im = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    cv = Image.new('RGBA', (256, 512), (0, 0, 0, 0)); cv.alpha_composite(im, (round(128 - info['cx'] * scale), round(480 - (info['bot'] + 1) * scale)))
    cv = cv.crop(CROP).resize(CELL, Image.LANCZOS)
    return cv.transpose(Image.FLIP_LEFT_RIGHT) if flip else cv


def build(root, folder):
    base = None
    for d in sorted(os.listdir(root)):
        p = os.path.join(root, d, folder)
        if os.path.isdir(p): base = p; break
    if base is None: return None
    frames = {}
    for d in {d for d, _ in RUNMAP}:
        for k in range(NF):
            im = matte(load(f'{base}/dir{d}/frame_{k:02d}.png')); frames[d, k] = (im, measure(im))
    # kích thước mục tiêu chung cả nhân vật (căn diện tích) → mọi hướng/khung cùng tỉ lệ, hết giật to-nhỏ
    target = float(np.median([np.sqrt(v[1]['area']) for v in frames.values()]))
    atlas = Image.new('RGBA', (CELL[0] * NF, CELL[1] * 8), (0, 0, 0, 0))
    for row, (d, flip) in enumerate(RUNMAP):
        for k in range(NF):
            im, info = frames[d, k]
            sc = min(max(target / np.sqrt(info['area']), 0.75), 1.35, 235 / info["h"])
            atlas.paste(place(im, info, sc, flip), (k * CELL[0], row * CELL[1]))
    return atlas


def main(argv):
    args = [a for a in argv if not a.startswith('--')]; prev = argv[argv.index('--preview') + 1] if '--preview' in argv else None
    if prev: args = [a for a in args if a != prev]
    root, out, js = args[:3]; os.makedirs(out, exist_ok=True)
    lines = open(js).read().split('\n'); li = next(i for i, l in enumerate(lines) if l.lstrip().startswith('G.Data.Sprites = '))
    data = json.loads(lines[li].split('G.Data.Sprites = ', 1)[1].rstrip().rstrip(';')); total = 0
    for folder, sid in FOLDER.items():
        a = build(root, folder)
        if a is None: print('thiếu', folder); continue
        f = f'{sid}_run.webp'; path = os.path.join(out, f); a.save(path, 'WEBP', quality=82, alpha_quality=95, method=5); total += os.path.getsize(path)
        data[sid]['states']['run'] = dict(STATE, file='assets/sprites/' + f)
        print(sid, os.path.getsize(path) // 1024, 'KB', flush=True)
        if prev:
            os.makedirs(prev, exist_ok=True); bg = Image.new('RGBA', a.size, (70, 70, 70, 255)); bg.alpha_composite(a); bg.convert('RGB').save(os.path.join(prev, sid + '_run.png'))
    lines[li] = '  G.Data.Sprites = ' + json.dumps(data, separators=(',', ':'), ensure_ascii=False) + ';'; open(js, 'w').write('\n'.join(lines))
    print('tổng', total // 1024, 'KB')


if __name__ == '__main__': main(sys.argv[1:])
