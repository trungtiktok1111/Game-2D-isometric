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
// cây vẽ trên tấm đế đất kiểu sa bàn (tools/plinths.json): đế đã xoá, mặt cạnh dày trong suốt, gốc cây còn nguyên
test('trees drawn on a diorama soil slab have the slab removed: the thick side faces are transparent, the trunk stays', () => {
  const PL = require('../tools/plinths.json').strip, { execFileSync } = require('child_process');
  for (const k of Object.keys(PL)) { const s = PL[k], at = (fx, fy) => +execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGBA");W,H=im.size;print(im.getpixel((min(W-1,int(float(sys.argv[2])*W)),min(H-1,int(float(sys.argv[3])*H))))[3])', path.join(ROOT, 'assets/town', k + '.webp'), String(fx), String(fy)]).toString();
    assert.ok(at(s.A[0], (s.A[1] + 1) / 2) < 10, k + ' front side face still drawn');
    assert.ok(at((s.L[0] + s.A[0]) / 2, (s.L[1] + s.A[1]) / 2 + 0.03) < 10, k + ' left side face still drawn');
    assert.ok(at((s.L[0] + s.R[0]) / 2, (s.L[1] + s.R[1]) / 2 - 0.15) > 200, k + ' trunk lost'); }
});
// quy tắc: ảnh cảnh quan mới phải được xét đế trước khi vào game (không phải nhắc lại mỗi lần dựng cảnh)
test('every tree, bush, rock, flower and small prop has been checked for a diorama slab; slabbed art never reaches a map unstripped', () => {
  const B = require('../tools/plinths.json'), seen = {}; for (const g of ['strip', 'slab', 'none']) for (const k of g === 'strip' ? Object.keys(B.strip) : B[g]) { assert.ok(!seen[k], k + ' listed twice'); seen[k] = g; }
  const miss = Object.keys(P).filter(k => ['t', 'f', 'p'].includes(P[k].tag) && !seen[k]);
  assert.deepStrictEqual(miss, [], 'new art not yet checked for a soil slab: add it to tools/plinths.json (strip with L/R/A, slab, or none)');
  for (const m of Object.values(G.Data.Maps)) for (const p of m.props || []) assert.ok(seen[p.k] !== 'slab', m.id + ' places ' + p.k + ' which still stands on a soil slab');
});
