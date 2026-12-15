"""Cắt bảng 3x3 ảnh vẽ binh khí thành icon 128x128 cho từng món, nhuộm theo ngũ hành cho các bậc cao.
Dùng: python3 -I tools/weapon_icons.py <bảng.png> <thư mục assets/ui/items>
Ô trong bảng (hàng, cột) → loại: gang, song, phidao / tieu, no, lua / dao_go, con_go, dao_pha_quan."""
import sys, colorsys
from PIL import Image, ImageEnhance
CELLS = ['gang', 'song', 'phidao', 'tieu', 'no', 'lua', 'dao_go', 'con_go', 'dao_pha_quan']
# món theo loại: (id, hệ) — hệ None = màu gốc
ITEMS = {
  'gang': [('gang_vai', None), ('gang_thiet', 'kim'), ('gang_ho_trao', 'hoa'), ('gang_huyen_bang', 'thuy'), ('gang_kim_long', 'tho')],
  'song': [('song_truc', None), ('song_uyen_uong', 'thuy'), ('song_nhat_nguyet', 'kim'), ('song_luu_ly', 'moc'), ('song_tu_dien', 'hoa')],
  'phidao': [('phidao_sat', None), ('phidao_thanh_phong', 'moc'), ('phidao_hoa_van', 'hoa'), ('phidao_han_tinh', 'thuy'), ('phidao_truy_nguyet', 'kim')],
  'tieu': [('tieu_sat', None), ('tieu_mai_hoa', 'moc'), ('tieu_bich_lan', 'thuy'), ('tieu_xich_diem', 'hoa'), ('tieu_that_tinh', 'kim')],
  'no': [('no_tre', None), ('no_go_mun', 'tho'), ('no_thiet_boi', 'kim'), ('no_than_co', 'moc'), ('no_pha_thien', 'hoa')],
  'lua': [('lua_trang', None), ('lua_thuy_van', 'thuy'), ('lua_thien_tam', 'moc'), ('lua_hong_lien', 'hoa'), ('lua_ngan_ha', 'kim')],
  'dao_go': [('dao_go', None)], 'con_go': [('con_go', None)], 'dao_pha_quan': [('dao_pha_quan', None)],
}
HUE = {'kim': (0.13, 0.35), 'moc': (0.30, 0.55), 'thuy': (0.58, 0.6), 'hoa': (0.01, 0.7), 'tho': (0.09, 0.6)}   # (sắc độ, độ bão hòa đích)

def cells(sheet):
  W, H = sheet.size
  for i, name in enumerate(CELLS):
    r, c = divmod(i, 3); box = (c * W // 3, r * H // 3, (c + 1) * W // 3, (r + 1) * H // 3)
    yield name, sheet.crop(box)

def fit(im, size=128, pad=6):
  bb = im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
  im = im.crop(bb); s = (size - 2 * pad) / max(im.size); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
  out = Image.new('RGBA', (size, size)); out.paste(im, ((size - im.width) // 2, (size - im.height) // 2), im); return out

def tint(im, el):
  if not el: return im
  h0, s0 = HUE[el]; px = im.load()
  for y in range(im.height):
    for x in range(im.width):
      r, g, b, a = px[x, y]
      if a == 0: continue
      h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
      # chỉ nhuộm phần kim loại / lụa (ít màu, không quá tối); gỗ, da, tua đỏ giữ nguyên. Giữ độ sáng để còn nét vẽ và ánh kim.
      if s > 0.28 or l < 0.14: continue
      k = min(1.0, (l - 0.14) / 0.2) * (1 - s / 0.28)
      r2, g2, b2 = colorsys.hls_to_rgb(h0, l, s * (1 - k) + s0 * k * (0.75 if l > 0.8 else 1))
      px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
  return ImageEnhance.Contrast(im).enhance(1.08)

def main(src, outdir):
  sheet = Image.open(src).convert('RGBA')
  for name, cell in cells(sheet):
    base = fit(cell)
    for id_, el in ITEMS[name]: tint(base.copy(), el).save(f'{outdir}/{id_}.webp', 'WEBP', quality=90, method=6); print('wrote', id_)

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
