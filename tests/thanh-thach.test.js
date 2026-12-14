// Thanh Thạch Thôn 300×300: làng đồng bằng gọn ở phía đông, lũy tre bao quanh có cổng làng, đình làng giữa sân đá, ao làng;
// cánh đồng lúa phía nam; phía tây là đường rừng uốn khúc nối các trảng, càng đi xa càng mạnh, rẽ hai nhánh ra hai lối tây.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), Maps = G.Data.Maps, M = Maps.lang_hoa_binh, N = 300, z = M.safeZone;
const out = (x, y) => Math.max(z.x0 - x, x - z.x1, z.y0 - y, y - z.y1);
test('Thanh Thạch is a 300×300 planned thôn with a bamboo-hedged village', () => { assert.strictEqual(M.w, N); assert.strictEqual(M.h, N); assert.ok(M.plan); assert.strictEqual(M.name, 'Thanh Thạch Thôn'); assert.strictEqual(M.layout, 'luy-tre'); V.organic(assert, M); });
test('Thanh Thạch exits follow the world map: Bạch Hổ Thành and Lục Thủy Cốc west, Đế Đô east, each with a way back', () =>
  V.exits(assert, Maps, M, { phuong_tuong: q => V.toward(M, q) === 'W', huongthuy: q => V.toward(M, q) === 'W', duongchau: q => V.toward(M, q) === 'E' }));
test('Thanh Thạch village sits off-centre in the east of the map, compact', () => { assert.ok((z.x0 + z.x1) / 2 > 180, 'centre x ' + (z.x0 + z.x1) / 2); assert.ok((z.x1 - z.x0) * (z.y1 - z.y0) < 6000, 'village area'); });
test('Thanh Thạch bamboo hedge rings the village, broken only by a few gates', () => {
  let ring = 0, shut = 0, gaps = 0, prev = true; const pts = [];
  for (let x = z.x0 - 4; x <= z.x1 + 4; x++) pts.push([x, z.y0 - 4]); for (let y = z.y0 - 4; y <= z.y1 + 4; y++) pts.push([z.x1 + 4, y]);
  for (let x = z.x1 + 4; x >= z.x0 - 4; x--) pts.push([x, z.y1 + 4]); for (let y = z.y1 + 4; y >= z.y0 - 4; y--) pts.push([z.x0 - 4, y]);
  for (const [x, y] of pts) { ring++; const s = M.tiles[y][x] === 3; if (s) shut++; if (!s && prev) gaps++; prev = s; }
  assert.ok(shut / ring > 0.85, 'hedge closed share ' + (shut / ring).toFixed(2)); assert.ok(gaps >= 3 && gaps <= 8, 'gates ' + gaps);
  const BAM = /bui_tre|bui_truc|khom_truc/; assert.ok(M.props.filter(p => BAM.test(p.k) && out(p.x, p.y) >= 1 && out(p.x, p.y) <= 7).length >= 150, 'bamboo on the hedge');
});
test('Thanh Thạch west is a winding forest road: walking to the far west gates is much longer than the straight line', () => {
  const reach = V.reachOf(M); const W = M.portals.filter(q => q.to !== 'duongchau'), s = M.spawn, dist = new Int32Array(N * N).fill(-1), q = [s.y * N + s.x]; dist[q[0]] = 0;
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % N, y = (i - x) / N; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < N && b < N && M.tiles[b][a] !== 3 && dist[b * N + a] < 0) { dist[b * N + a] = dist[i] + 1; q.push(b * N + a); } }
  for (const g of W) { assert.ok(reach(g.x, g.y), g.to); const d = Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => dist[(g.y + b) * N + g.x + a]).filter(v => v >= 0)), e = Math.abs(g.x - s.x) + Math.abs(g.y - s.y);
    assert.ok(d > 1.3 * e, g.to + ' walk ' + d + ' vs ' + e); }
});
test('Thanh Thạch rice fields lie south of the village with field huts', () => {
  const rice = M.props.filter(p => p.k === 'dq_khom_lua_chin'); assert.ok(rice.length >= 400, 'rice ' + rice.length); assert.ok(rice.filter(p => p.y > z.y1).length / rice.length > 0.8, 'rice south');
  assert.ok(M.props.some(p => p.k === 'dq_choi_canh_ruong'), 'field hut');
});
test('Thanh Thạch has a communal hall on a stone yard, a pond, a forge and a market with their NPCs', () => {
  V.services(assert, M, ['m21_dinh_nghi', 'm20_lo_gom', 'm20_sap_tra_kho', 'm21_khach_diem']);
  const q = M.plaza, h = M.props.find(p => p.k === 'm21_dinh_nghi'); assert.ok(h.x >= q.x0 && h.x <= q.x1 && h.y >= q.y0 && h.y <= q.y1, 'hall on the yard');
  let pond = 0; for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) if (M.ground[y][x] === 3) pond++; assert.ok(pond >= 80, 'village pond ' + pond);
});
test('Thanh Thạch uses only true-isometric buildings and stalls, never mirrored, every door on a lane', () => V.iso(assert, G, M, 25));
test('Thanh Thạch is lowland: no rock, cliff, mountain pine, palm, snow or desert sprite', () => {
  const BAD = /^(m22_da_reu|vs_mom_da|m17_vach_da|m17_cum_da_ngam|m22_tung_nui|vs_thong_nui|rt_da_co_thu|kn_co_thu|m18_tung_kho|m17_da_ven_bo|m23_da_ben_bo|m17_cum_co|m17_choi|m19_|tl_)/;
  assert.deepStrictEqual(M.props.filter(p => BAD.test(p.k)).map(p => p.k + '@' + p.x + ',' + p.y).slice(0, 5), []);
});
test('Thanh Thạch places no gate sprite that is not drawn in true 2:1 isometric', () => {
  const GATES = new Set(['m20_cong_lang', 'm19_cong_thi_tran', 'm21_cong_pho', 'm23_cong_ben', 'm22_son_mon', 'tl_cong_son_mon', 'vs_son_mon', 'kn_cong_do', 'm18_ngoai_mon_song', 'm18_noi_mon_song']);
  assert.deepStrictEqual(M.props.filter(p => GATES.has(p.k)).map(p => p.k + '@' + p.x + ',' + p.y), []);
});
test('Thanh Thạch hunting zones: levels 1–9, stronger farther out, all reachable', () => V.hunting(assert, M, G.Data.Monsters, 50));
test('Thanh Thạch plants stand only on open ground', () => V.plants(assert, G, M));
test('no front-view sprite is placed in any map', () => {
  for (const m of Object.values(G.Data.Maps)) for (const p of m.props || []) assert.ok(!G.Places.NON_ISO.includes(p.k), m.id + ' ' + p.k);
});
test('front-view sprites are gone from the repo: no image file, no Props entry, no packer spec, no scenery list', () => {
  const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), spec = JSON.parse(fs.readFileSync(path.join(R, 'tools/town_art.json'), 'utf8'));
  const src = ['js/data/props.js', 'js/data/world.js', 'js/data/wild.js', 'js/data/thanh-thach.js'].map(f => fs.readFileSync(path.join(R, f), 'utf8')).join('\n');
  const left = G.Places.NON_ISO.filter(k => fs.existsSync(path.join(R, 'assets/town', k + '.webp')) || spec[k] || src.includes("'" + k + "'") || src.includes('"' + k + '"'));
  assert.deepStrictEqual(left, []);
});
