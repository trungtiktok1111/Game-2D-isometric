// Ảnh công trình/cảnh quan (assets/town) phải đủ độ phân giải cho cỡ vẽ thật: game phóng mỗi loại theo PL.scaleOf và màn hình độ phân giải cao (tối đa ×2),
// nên ảnh lưu rộng ≥ 2 × w × scaleOf (trừ khi ảnh gốc của gói nhỏ hơn); w,h trong Props vẫn là cỡ logic, tỉ lệ khung giữ nguyên.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const G = loadGame(), P = G.Data.Props, S = require('../tools/town_art.json'), SRC = require('../tools/town_art_src.json');   // SRC: ảnh gốc của gói nhỏ hơn cỡ cần → lưu nguyên cỡ gốc
const webpSize = b => b.slice(12, 16).toString() === 'VP8X' ? { w: 1 + (b[24] | b[25] << 8 | b[26] << 16), h: 1 + (b[27] | b[28] << 8 | b[29] << 16) }
  : b.slice(12, 16).toString() === 'VP8L' ? { w: 1 + ((b[21] | b[22] << 8) & 0x3fff), h: 1 + (((b[22] >> 6) | b[23] << 2 | b[24] << 10) & 0x3fff) } : { w: (b[26] | b[27] << 8) & 0x3fff, h: (b[28] | b[29] << 8) & 0x3fff };
test('town art is stored at twice its drawn size so buildings stay sharp (no upscaling, even on high-DPI screens)', () => {
  const low = [];
  for (const k of Object.keys(S)) { const a = P[k], z = webpSize(fs.readFileSync(path.join(ROOT, 'assets/town', k + '.webp'))), need = 2 * a.w * G.Places.scaleOf(k);
    assert.ok(Math.abs(z.h / z.w - a.h / a.w) < 0.03, k + ' keeps its aspect ' + JSON.stringify(z));
    if (z.w < Math.min(need, SRC[k] || 1e9) - 2) low.push(k + ' ' + z.w + '<' + Math.round(need)); }
  assert.deepStrictEqual(low, [], low.slice(0, 8).join('; '));
});
