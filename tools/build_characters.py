#!/usr/bin/env python3
"""Đóng gói bộ hoạt ảnh 17 nhân vật thành atlas WebP cho game.

  python3 tools/build_characters.py PACK_DIR OUT_DIR OUT_JS [--runmap runmap.json]

PACK_DIR  thư mục `Wuxia_17_Action_Animations` (idle/attack/death 12 khung PNG, 256x512, chân (128,480)).
OUT_DIR   nơi ghi `<skin>_<state>.webp` (mỗi file: cột = khung, hàng = 8 hướng theo thứ tự game E,SE,S,SW,W,NW,N,NE).
OUT_JS    js/data/sprites.js sinh ra (G.Data.Sprites).

Cảnh chạy: bộ "run" 8 WebP có nhãn hướng không đáng tin (đã đo: khớp 16/128), nên mặc định KHÔNG dùng; game
tạo bước chạy bằng khung đứng yên + nhún/nghiêng (xem js/sprites.js). Riêng Thiếu Lâm giữ atlas chạy thật
`assets/sprites/thieulam_run.png` (tools/build_sprites.py). Có thể cung cấp --runmap để dùng clip chạy thật:
  {"Ngu_Doc_Nu": {"E": ["run_6_east.webp", false], "W": ["run_6_east.webp", true], ...}}   (clip, lật gương?)
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from charpack import *

SKINS = {  # thư mục → id trong game
    'Thieu_Lam': 'thieulam', 'Vo_Dang_Nam': 'vodang_nam', 'Vo_Dang_Nu': 'vodang_nu', 'Cai_Bang_Nam': 'caibang_nam', 'Cai_Bang_Nu': 'caibang_nu',
    'Duong_Mon_Nam': 'duongmon_nam', 'Duong_Mon_Nu': 'duongmon_nu', 'Ngu_Doc_Nam': 'ngudoc_nam', 'Ngu_Doc_Nu': 'ngudoc_nu',
    'Minh_Giao_Nam': 'minhgiao_nam', 'Minh_Giao_Nu': 'minhgiao_nu', 'Con_Lon_Nam': 'conlon_nam', 'Con_Lon_Nu': 'conlon_nu',
    'Hoa_Son_Nam': 'hoason_nam', 'Hoa_Son_Nu': 'hoason_nu', 'Nga_My_Nu': 'ngamy_nu', 'Co_Mo_Nu': 'como_nu'}
SCALE = 0.5                      # 256x512 → 128x…  (nhân vật cao ~115px trong atlas, vẽ ở drawScale 0.5)
CROP = (0, 232, 256, 496)        # vùng chứa nhân vật (chân ở y=480)
CELL = (128, 132); FOOT = (64, 124)
# khung lấy từ 12 khung gốc: idle thưa ra, attack bỏ khung đứng nghỉ đầu/cuối, death giữ nhịp ngã rồi nằm
PICK = {'idle': [0, 2, 4, 6, 8, 10], 'attack': list(range(1, 11)), 'death': [0, 1, 2, 3, 4, 5, 6, 8, 10, 11]}
FPS = {'idle': 8, 'attack': 20, 'death': 12}
RUN_DIRS = [0, 1, 2, 3, 4, 6]   # hàng atlas chạy dùng được; NW(5)/NE(7) trong ảnh gốc hiện mặt khi chạy lên → dùng khung lưng + nhún
THIEULAM_RUN = {'file': 'assets/sprites/thieulam_run.png', 'frames': 10, 'fps': 14, 'frameW': 144, 'frameH': 144, 'footX': 72, 'footY': 132, 'drawScale': 0.5, 'dirs': RUN_DIRS}

def build_state(root, folder, state, runmap=None):
    frames = PICK[state]; atlas = Image.new('RGBA', (CELL[0] * len(frames), CELL[1] * 8), (0, 0, 0, 0))
    for row, g in enumerate(GAME):
        src = strip(f'{root}/{folder}/{state}/{g}.png', 12)
        for col, k in enumerate(frames):
            im = defringe(src[k]).crop(CROP).resize(CELL, Image.LANCZOS)
            atlas.paste(im, (col * CELL[0], row * CELL[1]))
    return atlas

def main(argv):
    root, out, js = argv[0], argv[1], argv[2]; os.makedirs(out, exist_ok=True); meta = {}; total = 0
    for folder, sid in SKINS.items():
        states = {}
        for st in ('idle', 'attack', 'death'):
            a = build_state(root, folder, st); f = f'{sid}_{st}.webp'
            a.save(os.path.join(out, f), 'WEBP', quality=82, alpha_quality=95, method=5); total += os.path.getsize(os.path.join(out, f))
            states[st] = {'file': 'assets/sprites/' + f, 'frames': len(PICK[st]), 'fps': FPS[st], 'frameW': CELL[0], 'frameH': CELL[1], 'footX': FOOT[0], 'footY': FOOT[1], 'drawScale': 0.5}
        if sid == 'thieulam': states['run'] = THIEULAM_RUN
        meta[sid] = {'states': states}
        print(sid, {k: os.path.getsize(os.path.join(out, f'{sid}_{k}.webp')) // 1024 for k in ('idle', 'attack', 'death')}, 'KB', flush=True)
    open(js, 'w').write('// Sinh tự động bởi tools/build_characters.py — đừng sửa tay.\n(function () {\n  const G = globalThis.Game; G.Data = G.Data || {};\n  G.Data.Sprites = ' + json.dumps(meta, separators=(',', ':')) + ';\n})();\n')
    print('tổng', total // 1024, 'KB')

if __name__ == '__main__': main([a for a in sys.argv[1:] if not a.startswith('--')])
