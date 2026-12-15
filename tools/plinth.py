"""Xoá tấm đế đất kiểu sa bàn dưới chân cây/bụi trong gói tài nguyên: cắt hai mặt cạnh dày của đế, làm mép mặt đế mờ dần vào nền game.
Đế là hình thoi isometric: L, R = đỉnh trái/phải, A = mũi trước của mặt đế, tính theo tỉ lệ (0..1) cỡ ảnh trong tools/plinths.json (nhóm strip).
Toạ độ thoi: p - C = a·(R - C) + b·(A - C), C = (L + R)/2; |a| + |b| = 1 là mép mặt đế.
  - dưới hai cạnh trước (b > 0, |a| + b > 1): mặt cạnh dày của đế → trong suốt
  - trong thoi, phía trước và nửa dưới phía sau (b > -0.6): mờ dần từ d = |a| + |b| = 0.45 tới 1 (rễ, rêu tan vào nền)
  - phía trên (b ≤ -0.6) và ngoài thoi xa (d > 1.15, b ≤ 0): giữ nguyên (thân, tán lá)
Dùng: python3 -I tools/plinth.py <ảnh.webp> ... (chỉ chạy một lần trên ảnh đã đóng gói; pack_town_art.py tự gọi khi đóng gói lại)."""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOOK = json.load(open(os.path.join(ROOT, 'tools/plinths.json'))); SPEC = BOOK['strip']   # sổ xét đế: strip (đã đo, tự xoá), slab (có đế, chưa đo), none (không đế)

def smooth(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)

def strip(im, spec):
    im = im.convert('RGBA'); W, H = im.size; px = np.array(im).astype(np.float32)
    L, R, A = (np.array([spec[k][0] * W, spec[k][1] * H]) for k in ('L', 'R', 'A'))
    C = (L + R) / 2; M = np.array([R - C, A - C]).T; inv = np.linalg.inv(M)
    ys, xs = np.mgrid[0:H, 0:W]; P = np.stack([xs + 0.5 - C[0], ys + 0.5 - C[1]]); ab = np.tensordot(inv, P, 1); a, b = ab[0], ab[1]
    d = np.abs(a) + np.abs(b)
    keep = np.ones((H, W), np.float32)
    keep[(b > 0) & (np.abs(a) + b > 1)] = 0                                         # mặt cạnh dày của đế
    near = (b > -0.6) & (d <= 1.15)                                                 # mặt đế: phía trước và nửa dưới phía sau
    w = np.where(b >= -0.3, 1.0, smooth((b + 0.6) / 0.3))                          # nhạt dần về phía sau cho khỏi thành đường cắt
    fade = 1 - w * smooth((d - 0.45) / 0.55)
    keep = np.where(near, keep * fade, keep)
    px[..., 3] *= keep
    return Image.fromarray(px.round().clip(0, 255).astype(np.uint8))

if __name__ == '__main__':
    for f in sys.argv[1:]:
        k = os.path.splitext(os.path.basename(f))[0]; strip(Image.open(f), SPEC[k]).save(f, quality=86, method=6); print('đã xoá đế', k)
