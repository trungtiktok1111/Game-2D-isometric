"""Cắt bảng 3x3 ảnh vẽ (nền trắng) thành icon 128x128 cho thắt lưng / hộ uyển / ngọc bội, nhuộm biến thể cho các bậc.
Dùng: python3 -I tools/accessory_icons.py <bảng.png> <thư mục assets/ui/items>
Hàng: thắt lưng, hộ uyển, ngọc bội; cột: thường, khá, quý."""
import sys, os, colorsys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from collections import deque
from PIL import Image, ImageEnhance, ImageFilter
from weapon_icons import fit, tint
# (id, ô cột 0..2, nhuộm): None = màu gốc, 'xam' = khử màu (sắt / đá), còn lại theo hệ ngũ hành
# nhuộm: None = màu gốc; 'xam' khử màu (sắt / đá); 'dong' da → đồng thau; 'vang' phần bạc/trắng → vàng; 'luc>do' ngọc xanh → xích ngọc; 'do' phần trắng → đỏ huyết
ROWS = [
  [('dai_vai', 0, None), ('dai_da', 1, None), ('dai_dong', 1, 'dong'), ('dai_ngoc', 2, None), ('dai_kim_long', 2, 'luc>do')],
  [('ho_uyen_vai', 0, None), ('ho_uyen_da', 1, None), ('ho_uyen_sat', 2, 'xam'), ('ho_uyen_bac', 2, None), ('ho_uyen_long', 2, 'vang')],
  [('boi_go', 0, None), ('boi_thach', 1, 'xam'), ('boi_bich', 1, None), ('boi_huyet', 2, 'do'), ('boi_thien_tam', 2, None)],
]

def unwhite(im, thr=232, holes=False):
  """nền trắng nối với mép ảnh → trong suốt (loang từ mép, không đục lỗ phần trắng bên trong vật)."""
  im = im.convert('RGBA'); px = im.load(); W, H = im.size; seen = bytearray(W * H); q = deque()
  white = lambda x, y: min(px[x, y][:3]) >= thr
  for x in range(W):
    for y in (0, H - 1): q.append((x, y))
  for y in range(H):
    for x in (0, W - 1): q.append((x, y))
  mask = Image.new('L', (W, H), 255); m = mask.load()
  while q:
    x, y = q.popleft(); i = y * W + x
    if seen[i] or not white(x, y): continue
    seen[i] = 1; m[x, y] = 0
    for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
      if 0 <= nx < W and 0 <= ny < H and not seen[ny * W + nx]: q.append((nx, ny))
  # (holes: hàng thắt lưng, ngọc bội; hộ uyển bạc có mảng sáng trắng nên không) nền trắng lọt trong lòng vật: mảng trắng lớn khép kín cũng trong suốt
  for y0 in range(H if holes else 0):
    for x0 in range(W):
      i0 = y0 * W + x0
      if seen[i0] or not white(x0, y0): continue
      comp = [(x0, y0)]; seen[i0] = 1; k = 0
      while k < len(comp):
        x, y = comp[k]; k += 1
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
          if 0 <= nx < W and 0 <= ny < H and not seen[ny * W + nx] and white(nx, ny): seen[ny * W + nx] = 1; comp.append((nx, ny))
      if len(comp) > 250:
        for x, y in comp: m[x, y] = 0
  mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8)); im.putalpha(mask); return im

def keep_main(im):
  """giữ vật chính và các mảng đáng kể (tua, dây), bỏ mẩu dây nhỏ lấn sang từ ô bên cạnh."""
  a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0); W, H = im.size; px = a.load(); lab = {}; comps = []
  for y0 in range(H):
    for x0 in range(W):
      if px[x0, y0] == 0 or (x0, y0) in lab: continue
      comp = [(x0, y0)]; lab[(x0, y0)] = 1; k = 0
      while k < len(comp):
        x, y = comp[k]; k += 1
        for nx in range(x - 2, x + 3):
          for ny in range(y - 2, y + 3):
            if 0 <= nx < W and 0 <= ny < H and px[nx, ny] and (nx, ny) not in lab: lab[(nx, ny)] = 1; comp.append((nx, ny))
      comps.append(comp)
  big = max(len(c) for c in comps); m = Image.new('L', (W, H), 0); mp = m.load()
  for c in comps:
    edge = any(x in (0, W - 1) or y in (0, H - 1) for x, y in c)
    if len(c) == big or (len(c) >= 0.04 * big and not edge):   # giữ tua, dây rời; bỏ mẩu dây lấn từ ô khác (chạm mép ô)
      for x, y in c: mp[x, y] = 255
  m = m.filter(ImageFilter.MaxFilter(5)); out = im.copy(); out.putalpha(Image.composite(im.getchannel('A'), Image.new('L', (W, H), 0), m)); return out

ROWCUT = [0, 222 / 720, 432 / 720, 1]   # ranh giới hàng theo bảng (dây ngọc bội vươn lên quá 1/3)
RAMP = {'dong': ((70, 32, 10), (240, 170, 90)), 'vang': ((80, 50, 8), (255, 222, 120)), 'do': ((90, 10, 14), (255, 140, 140))}
def recolor(im, how):
  if not how: return im
  if how == 'xam': return ImageEnhance.Color(im).enhance(0.15)
  px = im.load()
  for y in range(im.height):
    for x in range(im.width):
      r, g, b, a = px[x, y]
      if not a: continue
      h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
      if how == 'luc>do':   # ngọc xanh nhạt → xích ngọc, khung vàng giữ nguyên
        if 0.15 < h < 0.55 and s < 0.4: r2, g2, b2 = colorsys.hls_to_rgb(0.99, l * 0.9, max(s, 0.5)); px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
        continue
      if how in ('vang', 'do') and s > 0.3: continue   # chỉ phần bạc / ngọc trắng
      lo, hi = RAMP[how]; k = 0.85 if how == 'dong' else 0.9
      c = tuple(lo[i] + (hi[i] - lo[i]) * l for i in range(3)); o = (r, g, b)
      px[x, y] = tuple(round(o[i] * (1 - k) + c[i] * k) for i in range(3)) + (a,)
  return im

def main(src, outdir):
  sheet = Image.open(src).convert('RGBA'); W, H = sheet.size
  for r, row in enumerate(ROWS):
    for id_, c, how in row:
      Y = [round(v * H) for v in ROWCUT]; cell = unwhite(holes=(r != 1), im=sheet.crop((c * W // 3, Y[r], (c + 1) * W // 3, Y[r + 1])))
      recolor(fit(keep_main(cell)), how).save(f'{outdir}/{id_}.webp', 'WEBP', quality=90, method=6); print('wrote', id_)

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
