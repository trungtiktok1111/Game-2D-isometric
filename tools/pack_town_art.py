#!/usr/bin/env python3
"""Đóng gói sprite công trình/cảnh quan từ các gói tài nguyên isometric (ô 192×96) thành WebP rời trong assets/town
và sinh js/data/props.js (bảng tra: tệp, cỡ, điểm chạm đất, ô chiếm). Cách dùng:
    python3 tools/pack_town_art.py <thư mục đã giải nén các gói>
Mỗi dòng SPEC: id: (gói, tên tệp, rộng px trong game | 'x0.5' = tỉ lệ so với tệp gốc, nhãn).
Ảnh được cắt sát phần trong suốt; điểm chạm đất = giữa cạnh dưới.
w,h trong props.js là cỡ logic; tệp ảnh lưu rộng w × SCALE × HI điểm ảnh (game vẽ theo w,h nên không đổi bố cục)."""
import os, sys, json, re
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import plinth
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PACK = {
 'm17': 'Muc-17-', 'm18': 'Muc-18-', 'm19': 'Muc-19-', 'm20': 'Muc-20-', 'm21': 'Muc-21-', 'm22': 'Muc-22-', 'm23': 'Muc-23-',
 'kt1': 'Kinh-Thanh-2D-01-Pho-Dan', 'kt2': 'Kinh-Thanh-2D-02-Phu-De', 'kt3': 'Kinh-Thanh-Mo-Rong-01-Pho-Dan', 'ktc': 'Kinh-Thanh-Mo-Rong-03-Hoang-Cung',
 'ktv': 'Kinh-Thanh-Mo-Rong-06-Vuon', 'ktk': 'Kinh-Thanh-Mo-Rong-05-Duong-Kenh', 'ht': 'Kinh-Thanh-Hoang-Thanh-2D-Isometric__x/sprites',
 'dq': 'Dong-Que-Ruong-Bac-Thang-2D__x', 'rt': 'Rung-Truc-Co-Thu-2D-Isometric-Mo-Rong', 'vs': '12-Van-Son', 'kn': '13-Khe-Ngoc',
 'tl': 'Son-Mon-Tuyet-Linh-2D-v2', 'pc': 'Tai-Nguyen-2D-Isometric-11-Khu__x/Pho-Cho-Ben-Kenh/sprites', 'ds': 'Dam-Sen-Trang-Len-Game-2D__x',
 'bs': 'Tai-Nguyen-2D-Isometric-11-Khu__x/Ben-Song-Thuy-Tran/sprites', 'dh': 'Tai-Nguyen-2D-Isometric-11-Khu__x/Duyen-Hai-Cang-Bien/sprites',
 'tn': 'Tai-Nguyen-2D-Isometric-11-Khu__x/Thao-Nguyen-Bien-Ai/sprites', 'ln': 'Tai-Nguyen-2D-Isometric-11-Khu__x/Lang-Nui-Vo-Hiep/sprites',
}
SCALE = {'b': 1.75, 's': 1.55, 'w': 1.55, 'f': 1.5, 't': 1.35, 'p': 1.35}   # = PL.scaleOf trong js/data/places.js
HI = 2   # lưu gấp đôi cỡ vẽ để nét trên màn hình devicePixelRatio 2
SPEC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'town_art.json'), encoding='utf8'))
INDEX = []
def find(src, pack, name):
    if not INDEX:
        for dp, dn, fn in os.walk(src):
            p = dp.lower().replace('\\', '/') + '/'
            if '/sprites/' in p: INDEX.append((p, dp, set(fn)))
    key = PACK[pack].lower()
    for p, dp, fn in INDEX:
        if key in p and name + '.png' in fn: return os.path.join(dp, name + '.png')
    return None
def main(src):
    out = {}; capped = []; src_w = {}; os.makedirs(os.path.join(ROOT, 'assets/town'), exist_ok=True); miss = []
    for id_, (pack, name, w, tag) in SPEC.items():
        f = find(src, pack, name)
        if not f: miss.append(id_); continue
        im = Image.open(f).convert('RGBA'); bb = im.getbbox(); im = im.crop(bb)
        tw = float(str(w)[1:]) * im.width if isinstance(w, str) else w
        k = tw / im.width; nw, nh = max(1, round(im.width * k)), max(1, round(im.height * k))   # nw,nh: cỡ logic trong game (Props)
        hw = min(im.width, round(nw * SCALE.get(tag, 1) * HI))   # ảnh lưu: đủ điểm ảnh cho cỡ vẽ thật × HI (màn hình độ phân giải cao), không phóng quá ảnh gốc
        if hw < round(nw * SCALE.get(tag, 1) * HI) - 2: capped.append(id_); src_w[id_] = im.width
        im = im.resize((hw, max(1, round(im.height * hw / im.width))), Image.LANCZOS)
        if id_ in plinth.SPEC: im = plinth.strip(im, plinth.SPEC[id_])   # cây vẽ trên tấm đế sa bàn: bỏ đế, rễ tan vào nền
        im.save(os.path.join(ROOT, 'assets/town', id_ + '.webp'), quality=86, method=6)
        out[id_] = {'w': nw, 'h': nh, 'tag': tag}
    if miss: print('THIẾU:', miss)
    if capped: print('ảnh gốc nhỏ hơn cỡ cần:', capped)
    json.dump(src_w, open(os.path.join(ROOT, 'tools/town_art_src.json'), 'w'), indent=0, sort_keys=True)   # bề rộng ảnh gốc của các hình bị giới hạn (test dùng)
    js = "(function () {\n  // Sinh bởi tools/pack_town_art.py — w,h: cỡ ảnh trong game (px); ảnh ở assets/town/<id>.webp, điểm chạm đất = giữa cạnh dưới\n  globalThis.Game.Data.Props = " + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ";\n})();\n"
    open(os.path.join(ROOT, 'js/data/props.js'), 'w', encoding='utf8').write(js)
    tot = sum(os.path.getsize(os.path.join(ROOT, 'assets/town', i + '.webp')) for i in out)
    print(len(out), 'sprite,', round(tot / 1024), 'KB')
if __name__ == '__main__': main(sys.argv[1])
