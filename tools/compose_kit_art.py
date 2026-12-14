#!/usr/bin/env python3
"""Ráp công trình hoàn chỉnh từ các mảnh của gói assets/buildings/kit-packs/*.zip (mỗi họ 16 mảnh rời, xem README của gói)
thành WebP trong assets/town và sinh js/data/kit-props.js (gộp vào G.Data.Props như các hình khác). Cách dùng:
    python3 tools/compose_kit_art.py            (cần Pillow, numpy, scipy)
Quy tắc: mỗi công trình chỉ dùng mảnh của đúng một họ (không trộn họ); không lật mảnh bất đối xứng mà dùng mảnh hướng riêng
(…_ne = mặt trái-dưới, chạy dọc trục x, nhìn về +y; …_nw = mặt phải-dưới, chạy dọc trục y, nhìn về +x).
Trước khi ráp: bỏ mẩu rời của ô atlas bên cạnh dính ở mép ảnh. Ô cổng để trống (đi qua được); ô cửa nhà (nếu có mái) tô tối.
Nhà ráp từ hai mặt tường + mái (thử với lac_nhat_desert) bị chủ game loại vì dẹt và lộ đường ghép: chỉ ráp cổng.
Mỗi mục RECIPES: id -> (họ, nhãn tag, rộng px trong game trước hệ số tag, [(mảnh, x, y, tỉ lệ ngang, tỉ lệ dọc)], kiểu neo).
Neo 'base' = giữa cạnh dưới (như hình assets/town khác); 'gate' = chân giữa ô cổng, ghi vào 'anchor' [u, v] (phần của rộng, cao)."""
import os, io, json, zipfile
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KITS = os.path.join(ROOT, 'assets/buildings/kit-packs')
RECIPES = {
    # cổng ngói tường đá Thanh Thạch: _x đứng ngang đường chạy theo trục x (tường dọc trục y), _y đứng ngang đường chạy theo trục y
    'kit_tt_cong_x': ('thanh_thach_stone', 'w', 150, [('door_nw', (0, 0, 1, 1))], 'gate'),
    'kit_tt_cong_y': ('thanh_thach_stone', 'w', 150, [('door_ne', (0, 0, 1, 1))], 'gate'),
}
_zips = {}
def piece(fam, role):
    z = _zips.get(fam) or _zips.setdefault(fam, zipfile.ZipFile(os.path.join(KITS, fam + '.zip')))
    name = next(n for n in z.namelist() if n.endswith('/' + role + '.png'))
    return clean(Image.open(io.BytesIO(z.read(name))).convert('RGBA'))
def clean(im):
    a = np.array(im); m = a[:, :, 3] > 8; lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1)); keep = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= 0.04 * sz.max()]); a[~keep] = 0
    return Image.fromarray(a)
def base_line(m):
    xs = np.where(m.any(0))[0]; x0, x1 = xs[0] + 4, xs[-1] - 4
    return x0, x1, np.where(m[:, x0])[0][-1], np.where(m[:, x1])[0][-1]
def shut(im, col=(46, 32, 22)):
    a = np.array(im); m = a[:, :, 3] > 8; x0, x1, b0, b1 = base_line(m); g = m.copy()
    for x in range(x0, x1 + 1): y = round(b0 + (b1 - b0) * (x - x0) / (x1 - x0)); g[max(0, y - 2):y + 1, x] = True
    hole = ndimage.binary_opening(ndimage.binary_fill_holes(g) & ~m, iterations=1); yy = np.where(hole)[0]
    if len(yy):
        t = (np.arange(a.shape[0])[:, None] - yy.min()) / max(1, yy.max() - yy.min())
        for i, c in enumerate(col): a[:, :, i] = np.where(hole, np.clip(c * (0.7 + 0.5 * t), 0, 255), a[:, :, i])
        a[:, :, 3] = np.where(hole, 255, a[:, :, 3])
    return Image.fromarray(a)
def gate_anchor(im):
    # ô cổng: các cột trong suốt ở 30% dưới ảnh giữa hai trụ; chân = đường nối chân hai trụ tại giữa ô cổng
    m = np.array(im)[:, :, 3] > 8; H, W = m.shape; low = m[int(H * 0.7):, :].any(0); xs = np.where(m.any(0))[0]
    runs, s = [], None
    for x in range(xs[0], xs[-1] + 1):
        if not low[x] and s is None: s = x
        if low[x] and s is not None: runs.append((s, x - 1)); s = None
    a, b = max(runs, key=lambda r: r[1] - r[0]); ya, yb = np.where(m[:, a - 2])[0][-1], np.where(m[:, b + 2])[0][-1]
    return [round((a + b) / 2 / W, 4), round(((ya + yb) / 2) / H, 4)]
def build(fam, layers):
    c = Image.new('RGBA', (1400, 1000)); ox, oy = 300, 300
    for role, (x, y, sx, sy) in layers:
        im = piece(fam, role)
        if role.startswith('door') and any(r.startswith('roof') for r, _ in layers): im = shut(im)
        if sx != 1 or sy != 1: im = im.resize((round(im.width * sx), round(im.height * sy)), Image.LANCZOS)
        c.alpha_composite(im, (ox + x, oy + y))
    return c.crop(c.getbbox())
def main():
    out = {}
    for id_, (fam, tag, w, layers, kind) in RECIPES.items():
        im = build(fam, layers); k = w / im.width; im = im.resize((w, max(1, round(im.height * k))), Image.LANCZOS)
        im.save(os.path.join(ROOT, 'assets/town', id_ + '.webp'), quality=88, method=6)
        out[id_] = {'w': im.width, 'h': im.height, 'tag': tag, 'kit': fam}
        if kind == 'gate': out[id_]['anchor'] = gate_anchor(im)
    js = ("(function () {\n  // Sinh bởi tools/compose_kit_art.py — công trình ráp từ mảnh gói assets/buildings/kit-packs (mỗi hình một họ). Gộp vào bảng hình chung;\n"
          "  // anchor [u, v] (nếu có) = điểm chân đặt vào tâm ô, tính theo phần rộng/cao ảnh (cổng: giữa ô cổng).\n"
          "  Object.assign(globalThis.Game.Data.Props, " + json.dumps(out, separators=(',', ':')) + ");\n})();\n")
    open(os.path.join(ROOT, 'js/data/kit-props.js'), 'w', encoding='utf8').write(js)
    print(json.dumps(out, ensure_ascii=False))
if __name__ == '__main__': main()
