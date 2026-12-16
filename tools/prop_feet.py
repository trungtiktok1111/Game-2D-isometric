#!/usr/bin/env python3
"""Đo đường đáy (viền trước sát đất) của từng hình trong assets/town -> js/data/prop-feet.js.
Chia ảnh (ở cỡ vẽ trong game) thành N dải dọc; mỗi dải lấy điểm thấp nhất còn đặc (alpha > 128). Đó là viền trước của vật:
chỗ vật chạm đất (thân cây, chân tường, bậc thềm) hoặc mép dưới tán lá / mái hiên. G.Map.feetCells dựng vùng nền chiếm từ đường này.
Mỗi hình lưu một mảng N số: khoảng hở từ đáy ảnh lên điểm thấp nhất của dải, phần nghìn chiều cao; -1 là dải trống.
PropTop: cùng cách, cho điểm cao nhất của dải."""
import json, os, re
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = {}
for name, pat in (('props.js', r'Props = (\{.*\});'), ('kit-props.js', r'Props, (\{.*\})\);')):   # hình gói + công trình ráp từ mảnh
    P.update(json.loads(re.search(pat, open(os.path.join(ROOT, 'js/data', name), encoding='utf-8').read()).group(1)))
SCALE = {'b': 1.75, 's': 1.55, 'w': 1.55, 'f': 1.5, 't': 1.35, 'p': 1.35}   # như G.Places.scaleOf
N = 32
out, tops = {}, {}
for k, a in sorted(P.items()):
    f = os.path.join(ROOT, 'assets/town', k + '.webp')
    if not os.path.exists(f): continue
    sc = SCALE.get(a['tag'], 1); W, H = max(1, round(a['w'] * sc)), max(1, round(a['h'] * sc))
    al = Image.open(f).convert('RGBA').split()[3].resize((W, H), Image.BILINEAR); px = al.load()
    bot = [max((y for y in range(H) if px[x, y] > 128), default=-1) for x in range(W)]
    top = [min((y for y in range(H) if px[x, y] > 128), default=-1) for x in range(W)]
    row, roof = [], []
    for i in range(N):
        cols = range(i * W // N, max(i * W // N + 1, (i + 1) * W // N))
        seg = [bot[x] for x in cols if bot[x] >= 0]; tp = [top[x] for x in cols if top[x] >= 0]
        row.append(round((H - 1 - max(seg)) / H * 1000) if seg else -1)
        roof.append(round((H - 1 - min(tp)) / H * 1000) if tp else -1)   # điểm cao nhất còn đặc của dải (đỉnh mái, ngọn cây)
    out[k] = row; tops[k] = roof
HEAD = ('(function () {\n'
        '  // đường đáy của từng hình (sinh bởi tools/prop_feet.py, đừng sửa tay): N dải dọc đều nhau từ trái sang phải; mỗi số là khoảng hở\n'
        '  // từ đáy ảnh lên điểm thấp nhất còn đặc của dải, phần nghìn chiều cao (-1 = dải trống). G.Map.feetCells dựng ô nền chiếm từ đây.\n')
open(os.path.join(ROOT, 'js/data/prop-feet.js'), 'w', encoding='utf-8').write(
    HEAD + '  globalThis.Game.Data.PropFeet = ' + json.dumps(out, separators=(',', ':')) + ';\n'
    '  // đỉnh của từng dải (điểm cao nhất còn đặc), cùng đơn vị: mặt đế không lùi quá phần ảnh có vẽ\n'
    '  globalThis.Game.Data.PropTop = ' + json.dumps(tops, separators=(',', ':')) + ';\n})();\n')
print(len(out), 'hình')
