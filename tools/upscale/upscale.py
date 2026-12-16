# Phóng ảnh tài nguyên ×2 bằng Real-ESRGAN (animevideov3, chạy onnxruntime CPU). Giữ kênh trong suốt: màu lan vào vùng trong suốt trước khi phóng, alpha phóng Lanczos.
import sys, numpy as np, onnxruntime as ort
from PIL import Image
from scipy.ndimage import uniform_filter
model, src, dst = sys.argv[1:4]; q = int(sys.argv[4]) if len(sys.argv) > 4 else 90
sess = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
im = Image.open(src).convert('RGBA'); a = np.asarray(im).astype(np.float32) / 255; rgb, al = a[..., :3], a[..., 3:]
fill = rgb * al; w = al.copy()
for r in (2, 4, 8, 16, 32):   # màu vùng trong suốt = trung bình màu đặc gần đó (tránh viền đen / trắng khi phóng)
    bf = np.stack([uniform_filter(fill[..., c] * w[..., 0], 2 * r + 1) for c in range(3)], -1); bw = uniform_filter(w[..., 0], 2 * r + 1)[..., None]
    m = (w[..., 0] < 1e-3) & (bw[..., 0] > 1e-4); fill[m] = bf[m] / bw[m]; w[m] = 1
rgb2 = np.where(al > 0.02, rgb, fill)
x = rgb2.transpose(2, 0, 1)[None].astype(np.float32)
y = sess.run(None, {'input': x})[0][0].transpose(1, 2, 0).clip(0, 1)
W, H = im.size; up = Image.fromarray((y * 255 + 0.5).astype(np.uint8)).resize((W * 2, H * 2), Image.LANCZOS)
A = im.getchannel('A').resize((W * 2, H * 2), Image.LANCZOS)
out = up.convert('RGBA'); out.putalpha(A); out.save(dst, 'WEBP', quality=q, method=6); print(src, im.size, '->', out.size)
