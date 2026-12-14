// Thanh Thạch Thôn dựng theo bản quy hoạch 320×320: cầu thật ở mọi chỗ đường gặp suối, cổng, dịch vụ, quái, cây chỉ trên đất.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), M = G.Data.Maps.lang_hoa_binh, P = G.Data.ThanhThachPlan;
const C = P.rows.map(r => { let s = ''; r.replace(/(\D)(\d*)/g, (_, c, n) => { s += c.repeat(n ? +n : 1); return ''; }); return s; });
const reach = (() => { const seen = new Uint8Array(M.w * M.h), q = [[M.spawn.x, M.spawn.y]]; seen[M.spawn.y * M.w + M.spawn.x] = 1;
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < M.w && b < M.h && M.tiles[b][a] !== 3 && !seen[b * M.w + a]) { seen[b * M.w + a] = 1; q.push([a, b]); } }
  return (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen[(y + b) * M.w + x + a]); })();
test('Thanh Thạch plan decodes to 320 rows of 320 tiles', () => { assert.strictEqual(C.length, 320); assert.ok(C.every(r => r.length === 320)); });
test('Thanh Thạch has a plank bridge with a bridge sprite at each of the 3 road crossings of the stream', () => {
  const br = M.props.filter(p => p.ground); assert.strictEqual(br.length, 3, 'bridge sprites ' + br.length);
  for (const b of br) { const row = M.tiles[b.y]; let x = b.x; while (x > 200 && C[b.y][x] !== 'r') x--; let x1 = b.x; while (x1 < 300 && C[b.y][x1] !== 'r') x1++;
    for (let i = x; i <= x1; i++) assert.notStrictEqual(row[i], 3, 'bridge row ' + b.y + ' blocked at x=' + i); }
});
test('Thanh Thạch stream keeps its width at the bridges and both bridge ends land on the road', () => {
  const wide = []; for (let y = 0; y < M.h; y++) { let a = -1, b = -1; for (let x = 160; x < M.w; x++) if (M.ground[y][x] === 3 || M.ground[y][x] === 4) { if (a < 0) a = x; b = x; } if (a >= 0 && (a < 235 || b > 242)) wide.push(y + ':' + a + '-' + b); }
  assert.deepStrictEqual(wide, [], 'stream wider than 235..242 at rows ' + wide.slice(0, 6).join(' '));
  for (const b of M.props.filter(p => p.ground)) for (const y of [b.y - 1, b.y]) { assert.notStrictEqual(M.tiles[y][234], 3, 'west bank y' + y); assert.notStrictEqual(M.tiles[y][243], 3, 'east bank y' + y); }
});
// hình công trình đã đo đúng isometric 2:1 (mép chân dốc ≈ ±0.5) và cửa chính của ảnh gốc: L = mặt trái-dưới (+y), R = mặt phải-dưới (+x)
const DOOR = { m21_nha_dan: 'R', m20_nha_tho_gom: 'R', pc_01: 'R', m22_nha_khach: 'R', m21_xuong_den: 'R', m20_xuong_det: 'R', m21_xuong_ep: 'R', m20_lo_gom: 'R', m21_khach_diem: 'L', m20_quan_com: 'L', m20_nha_phoi_gom: 'L' };
const ISO_STALL = new Set(['m21_quan_mi', 'pc_05', 'm20_sap_vai_cham', 'm21_sap_tra', 'm20_sap_bat_dia', 'm20_sap_tra_kho', 'm23_sap_ca', 'm20_sap_do_an', 'm19_quan_mi']);
test('Thanh Thạch uses only buildings and stalls drawn in true 2:1 isometric, never mirrored', () => {
  const z = M.safeZone, bad = M.props.filter(p => { const t = (G.Data.Props[p.k] || {}).tag; return (t === 'b' || t === 's') && p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1 && (!(DOOR[p.k] || ISO_STALL.has(p.k)) || p.flip); });
  assert.deepStrictEqual(bad.map(p => p.k + (p.flip ? '(lật)' : '') + '@' + p.x + ',' + p.y), []);
});
const houses = P.blocks.map(([x0, y0, x1, y1]) => M.props.filter(p => DOOR[p.k] && p.x >= x0 && p.y >= y0 && p.x <= x1 && p.y <= y1));
const side = p => (DOOR[p.k] === 'L') !== !!p.flip ? 'L' : 'R';
test('Thanh Thạch: every house of a block faces the same way', () => {
  houses.forEach((hs, bi) => { assert.ok(hs.length, 'block ' + bi + ' has houses'); const s = new Set(hs.map(side)); assert.strictEqual(s.size, 1, 'block ' + bi + ' mixes facings ' + hs.map(h => h.k + ':' + side(h)).join(' ')); });
});
test('Thanh Thạch: houses stand in straight rows, 2 tiles apart, each with a dirt lane in front of its door', () => {
  houses.forEach((hs, bi) => {
    const L = side(hs[0]) === 'L', front = h => L ? h.y + h.fp - 1 : h.x + h.fp - 1, along = h => L ? h.x : h.y;
    const rows = {}; for (const h of hs) (rows[front(h)] = rows[front(h)] || []).push(h);
    for (const [f, r] of Object.entries(rows)) {
      r.sort((a, b) => along(a) - along(b)); for (let i = 1; i < r.length; i++) assert.ok(along(r[i]) - (along(r[i - 1]) + r[i - 1].fp) >= 2, 'block ' + bi + ' row ' + f + ' houses touch: ' + r[i - 1].k + ' / ' + r[i].k);
      for (const h of r) for (let i = 0; i < h.fp; i++) { const x = L ? h.x + i : +f + 1, y = L ? +f + 1 : h.y + i; assert.strictEqual(M.tiles[y][x], 0, 'block ' + bi + ' ' + h.k + ' door lane blocked at ' + x + ',' + y); assert.strictEqual(M.ground[y][x], 1, 'block ' + bi + ' lane not dirt at ' + x + ',' + y); }
    }
  });
});
test('Thanh Thạch: a row uses one kind of house except the service buildings', () => {
  const svc = new Set(['m20_lo_gom', 'pc_01', 'm21_khach_diem', 'm20_nha_phoi_gom']);
  houses.forEach((hs, bi) => { const L = side(hs[0]) === 'L', rows = {}; for (const h of hs) if (!svc.has(h.k)) (rows[L ? h.y + h.fp : h.x + h.fp] = rows[L ? h.y + h.fp : h.x + h.fp] || new Set()).add(h.k);
    for (const [f, s] of Object.entries(rows)) assert.strictEqual(s.size, 1, 'block ' + bi + ' row ' + f + ' mixes ' + [...s].join(',')); });
});
test('Thanh Thạch gates, NPCs and every monster group are reachable from spawn', () => {
  assert.strictEqual(M.portals.length, 3); for (const q of M.portals) assert.ok(reach(q.x, q.y), q.to);
  for (const n of M.npcs) assert.ok(reach(n.x, n.y), n.id); for (const s of M.monsterSpawns) assert.ok(reach(s.x, s.y), s.monster + '@' + s.x + ',' + s.y);
});
test('Thanh Thạch spreads monsters over levels 1 to 9 outside the safe zone', () => {
  const lv = new Set(M.monsterSpawns.map(s => G.Data.Monsters[s.monster].level)); for (let l = 1; l <= 9; l++) assert.ok(lv.has(l), 'level ' + l);
  const z = M.safeZone; assert.ok(M.monsterSpawns.every(s => !(s.x >= z.x0 && s.x <= z.x1 && s.y >= z.y0 && s.y <= z.y1)));
});
test('Thanh Thạch has a forge, a general store and a medicine counter with their NPCs', () => {
  for (const k of ['m20_lo_gom', 'pc_01', 'm20_sap_tra_kho']) assert.ok(M.props.some(p => p.k === k), k);
  for (const id of ['tho_ren', 'chuong_quay', 'thuong_nhan']) assert.ok(M.npcs.some(n => n.id === id), id);
});
test('Thanh Thạch trees and rice grow only on land, never on road, plaza or water', () => {
  const plant = new Set(['dq_cay_da', 'm20_cay_dau', 'kn_co_thu', 'dq_khom_lua_chin', 'm22_tung_nui', 'kt2_cay_moc_lan']);
  for (const p of M.props) if (plant.has(p.k)) assert.ok('rpwh'.indexOf(C[p.y][p.x]) < 0 && M.ground[p.y][p.x] !== 3, p.k + '@' + p.x + ',' + p.y + ' on ' + C[p.y][p.x]);
});
test('no front-view sprite is placed in any map', () => {
  for (const m of Object.values(G.Data.Maps)) for (const p of m.props || []) assert.ok(!G.Places.NON_ISO.includes(p.k), m.id + ' ' + p.k);
});
test('Thanh Thạch is lowland: no rock, cliff or mountain-pine scenery anywhere', () => {
  const HILL = new Set(['m22_da_reu', 'vs_mom_da', 'm17_vach_da', 'm17_cum_da_ngam', 'm22_tung_nui', 'vs_thong_nui', 'rt_da_co_thu', 'kn_co_thu', 'm18_tung_kho', 'm17_da_ven_bo', 'm23_da_ben_bo']);
  const bad = {}; for (const p of M.props) if (HILL.has(p.k)) bad[p.k] = (bad[p.k] || 0) + 1; assert.deepStrictEqual(bad, {});
});
test('Thanh Thạch places no gate sprite that is not drawn in true 2:1 isometric', () => {
  const GATES = new Set(['m20_cong_lang', 'm19_cong_thi_tran', 'm21_cong_pho', 'm23_cong_ben', 'm22_son_mon', 'tl_cong_son_mon', 'vs_son_mon', 'kn_cong_do', 'm18_ngoai_mon_song', 'm18_noi_mon_song']);
  assert.deepStrictEqual(M.props.filter(p => GATES.has(p.k)).map(p => p.k + '@' + p.x + ',' + p.y), []);
});
test('front-view sprites are gone from the repo: no image file, no Props entry, no packer spec, no scenery list', () => {
  const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), spec = JSON.parse(fs.readFileSync(path.join(R, 'tools/town_art.json'), 'utf8'));
  const src = ['js/data/props.js', 'js/data/world.js', 'js/data/wild.js', 'js/data/thanh-thach.js'].map(f => fs.readFileSync(path.join(R, f), 'utf8')).join('\n');
  const left = G.Places.NON_ISO.filter(k => fs.existsSync(path.join(R, 'assets/town', k + '.webp')) || spec[k] || src.includes("'" + k + "'") || src.includes('"' + k + '"'));
  assert.deepStrictEqual(left, []);
});
