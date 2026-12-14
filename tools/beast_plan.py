# Sinh js/data/beast-plans.js: quy hoạch dáng năm thành theo ngũ thần thú (Huyền Vũ, Chu Tước, Phượng Hoàng, Bạch Hổ, Thanh Long).
# Hình bóng trắng/đen trong tools/beasts/*.png được đặt vừa khung hình thoi của bản đồ N×N ô THEO GÓC NHÌN MÀN HÌNH
# (sx = x - y + N, sy = (x + y)/2), để trên bản đồ nhỏ và ảnh toàn cảnh nhìn ra đúng con vật.
# Ra: đất (land), hồ trong thân (hole, vd. vòng hào quanh ngọc rồng), khu an toàn = các ô lưới G×G gọn giữa thân (~25% đất),
# điểm hạt giống khu an toàn và các bộ phận (đầu, cánh, đuôi, chân...) dùng để đặt tên bãi săn.
# Chạy: python3 tools/beast_plan.py   (cần numpy, scipy, Pillow)
import json, heapq, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), '..')
N, G = 900, 16
CITY = {   # id bản đồ: ảnh, hạt giống khu an toàn (u,v trong khung bao ảnh), các bộ phận (tên bãi săn, u, v), tỉ lệ khu an toàn, độ lùi mép
  'bien_kinh':    ('huyen_vu', (.5, .55), [('Quy Thủ', .86, .1), ('Xà Thủ', .6, .08), ('Xà Thân', .3, .14), ('Tả Tiền Túc', .1, .25), ('Hữu Tiền Túc', .92, .42), ('Tả Hậu Túc', .08, .86), ('Hữu Hậu Túc', .84, .92), ('Quy Giáp', .5, .55)], .25, 24),
  'lam_an':       ('chu_tuoc', (.5, .52), [('Tước Thủ', .5, .1), ('Tả Dực', .15, .38), ('Hữu Dực', .85, .38), ('Tước Vĩ', .5, .85), ('Tước Thân', .5, .52)], .25, 24),
  'thanh_do':     ('phuong_hoang', (.7, .62), [('Phượng Thủ', .9, .22), ('Phượng Dực', .55, .2), ('Thượng Vĩ', .12, .15), ('Trung Vĩ', .06, .45), ('Hạ Vĩ', .12, .78), ('Phượng Thân', .7, .65), ('Hạ Vũ', .55, .88)], .25, 12),
  'phuong_tuong': ('bach_ho', (.42, .3), [('Hổ Đầu', .08, .3), ('Tiền Trảo', .2, .85), ('Trung Trảo', .45, .85), ('Hậu Trảo', .75, .85), ('Hổ Vĩ', .93, .2), ('Hổ Bối', .45, .3)], .25, 24),
  'thanh_long':   ('thanh_long', (.48, .5), [('Long Thủ', .9, .3), ('Long Giác', .82, .05), ('Tả Long Trảo', .35, .08), ('Hữu Long Trảo', .65, .08), ('Hạ Long Trảo', .55, .95), ('Long Vĩ', .1, .88), ('Long Thân', .35, .75)], .25, 1),
}

# lối ra ở mút các bộ phận, theo hướng địa lý trên màn hình (lên-phải = bắc, xuống-phải = đông, xuống-trái = nam, lên-trái = tây)
EXITS = {
  'bien_kinh':    [('duongchau', .1, .84), ('son_mon_vo_dang', .1, .22)],
  'lam_an':       [('duongchau', .5, .08), ('son_mon_thieu_lam', .9, .32), ('son_mon_cai_bang', .55, .9)],
  'thanh_do':     [('son_mon_minh_giao', .5, .08), ('phuong_tuong', .14, .12), ('son_mon_hoa_son', .05, .46), ('duongchau', .93, .25), ('son_mon_ngu_doc', .55, .9)],
  'phuong_tuong': [('bacthaonguyen', .05, .3), ('lang_hoa_binh', .95, .1), ('duongchau', .82, .92), ('son_mon_con_lon', .3, .05), ('thanh_do', .48, .92), ('son_mon_co_mo', .08, .9)],
  'thanh_long':   [('duongchau', .33, .08)],
}
MOAT = {'thanh_long': 7}
def fit(a, margin=0.94):
    ys, xs = np.nonzero(a); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    sub = np.stack([xs - cx, ys - cy], 1)[::37]; K = N / 600
    for s in np.linspace(3.0 * K, 0.2, 300):
        for tx in np.linspace(-200 * K, 200 * K, 21):
            for ty in np.linspace(-100 * K, 100 * K, 11):
                X = sub[:, 0] * s + N + tx; Y = sub[:, 1] * s + N / 2 + ty
                if (np.abs(X - N) / N + np.abs(Y - N / 2) / (N / 2)).max() <= margin: return (x0, y0, x1, y1, cx, cy, s, tx, ty)
def to_tile(F, u, v):
    x0, y0, x1, y1, cx, cy, s, tx, ty = F; px = x0 + u * (x1 - x0); py = y0 + v * (y1 - y0); sx = (px - cx) * s + N + tx; sy = (py - cy) * s + N / 2 + ty
    return int(round(sy + (sx - N) / 2)), int(round(sy - (sx - N) / 2))
def land_of(a, F):
    x0, y0, x1, y1, cx, cy, s, tx, ty = F; X, Y = np.meshgrid(np.arange(N), np.arange(N)); sx = X - Y + N; sy = (X + Y) / 2
    px = np.round((sx - N - tx) / s + cx).astype(int); py = np.round((sy - N / 2 - ty) / s + cy).astype(int)
    ok = (px >= 0) & (py >= 0) & (px < a.shape[1]) & (py < a.shape[0]); m = np.zeros((N, N), bool); m[ok] = a[py[ok], px[ok]]; return m
def smooth(m, r, keep=False):   # bỏ khe và gai mảnh, giữ dáng; chỉ giữ mảng lớn nhất (trừ khi keep)
    st = ndimage.generate_binary_structure(2, 1); m = ndimage.binary_opening(ndimage.binary_closing(m, st, iterations=r), st, iterations=r)
    lab, n = ndimage.label(m)
    if n > 1 and not keep: m = lab == (1 + int(np.argmax(ndimage.sum(m, lab, range(1, n + 1)))))
    return m
def region(walk, seed, target, R0):   # ô lưới cách mép ≥ R0, lớn dần từ ô hạt giống theo khoảng cách tới khi đủ diện tích
    dist = ndimage.distance_transform_cdt(walk, metric='chessboard'); n = -(-N // G); pad = np.zeros((n * G, n * G), bool); pad[:N, :N] = dist >= R0
    ok = pad.reshape(n, G, n, G).all(axis=(1, 3)); sx, sy = seed[0] // G, seed[1] // G; assert ok[sy, sx], 'seed cell not usable'
    g = np.zeros((n, n), bool); goal = target * walk.sum() / (G * G); h = [(0.0, sx, sy)]; seen = {(sx, sy)}
    while h and g.sum() < goal:
        _, x, y = heapq.heappop(h); g[y, x] = True
        for X, Y in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= X < n and 0 <= Y < n and ok[Y, X] and (X, Y) not in seen: seen.add((X, Y)); heapq.heappush(h, (((X - sx) ** 2 + (Y - sy) ** 2) ** 0.5, X, Y))
    return g
def rle(m):   # mỗi hàng: các đoạn "đầu.dài" cơ số 36 nối bằng ',', các hàng nối bằng ';'
    rows = []
    for r in m:
        d = np.diff(np.concatenate([[0], r.astype(np.int8), [0]])); st = np.nonzero(d == 1)[0]; en = np.nonzero(d == -1)[0]
        rows.append(','.join(np.base_repr(a, 36).lower() + '.' + np.base_repr(b - a, 36).lower() for a, b in zip(st, en)))
    return ';'.join(rows)
def build(cid):
    img, seed_uv, parts, target, R0 = CITY[cid]; a = np.array(Image.open(os.path.join(ROOT, 'tools/beasts', img + '.png')).convert('L')) > 128
    F = fit(a); raw = land_of(a, F); land = smooth(ndimage.binary_fill_holes(raw), 3)
    hole = ndimage.binary_opening(land & ~smooth(raw, 3, keep=True), iterations=2)
    if cid in MOAT:   # hào chỉ giữ dải MOAT ô sát thân (ngọc rồng lớn ra để khu an toàn đủ diện tích)
        lab, n = ndimage.label(land & ~hole); body = lab == (1 + int(np.argmax(ndimage.sum(land & ~hole, lab, range(1, n + 1)))))
        hole &= ndimage.distance_transform_cdt(~body, metric='chessboard') <= MOAT[cid]
    edge = np.zeros((N, N), bool); edge[:4, :] = edge[-4:, :] = edge[:, :4] = edge[:, -4:] = True; land &= ~edge; hole &= land
    seed = to_tile(F, *seed_uv); t = target
    while True:   # lấp túi kín làm khu an toàn lớn thêm: hạ mục tiêu tới khi tổng lại về khoảng 25%
        g = region(land & ~hole, seed, t, R0); g |= ndimage.binary_fill_holes(g)
        if g.sum() * G * G <= (target + .006) * (land & ~hole).sum() or t < target - .05: break
        t -= .002
    g = region(land & ~hole, seed, t, R0); gap = ndimage.binary_fill_holes(g) & ~g   # ô bị khu an toàn bao kín (vd. quanh vũng trũng): gộp vào thành, lấp thành đất, không để túi bãi săn không lối vào
    if gap.any(): g |= gap; F2 = np.kron(gap, np.ones((G, G), bool))[:N, :N]; land |= F2; hole &= ~F2
    return {'N': N, 'G': G, 'beast': img, 'land': rle(land), 'hole': rle(hole), 'safe': ''.join('1' if v else '0' for v in g.ravel()), 'n': int(g.shape[0]),
            'seed': list(seed), 'parts': [[nm, *to_tile(F, u, v)] for nm, u, v in parts], 'exits': [[t, *to_tile(F, u, v)] for t, u, v in EXITS[cid]]}
if __name__ == '__main__':
    out = {c: build(c) for c in CITY}
    with open(os.path.join(ROOT, 'js/data/beast-plans.js'), 'w', encoding='utf-8') as f:
        f.write('// Sinh bởi tools/beast_plan.py từ tools/beasts/*.png — không sửa tay. Dáng năm thành theo ngũ thần thú (xem tệp công cụ).\n')
        f.write('globalThis.Game.Data.BeastPlans = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    for c, v in out.items(): print(c, 'safe cells', v['safe'].count('1'), 'seed', v['seed'])
