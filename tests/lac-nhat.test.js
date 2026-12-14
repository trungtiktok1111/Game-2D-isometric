// Lạc Nhật Thôn 300×300: thôn ốc đảo giữa sa mạc, bản đồ hình sao: tám hẻm đá tỏa ra từ ốc đảo, mỗi hẻm mở ra một lòng chảo cát; giữa các hẻm là vực.
// Hồ nước tròn ở giữa, hàng dừa quanh hồ, nhà xếp vòng quanh hồ, chợ đón đoàn buôn ở cổng đông; lối ra Sa Mạc ở tây, Đế Đô ở đông.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), Maps = G.Data.Maps, M = Maps.lang_oc_dao, N = 300, CX = M.oasis.x, CY = M.oasis.y;
test('Lạc Nhật is a 300×300 planned desert oasis thôn', () => { assert.strictEqual(M.w, N); assert.strictEqual(M.h, N); assert.ok(M.plan); assert.strictEqual(M.theme, 'sand'); assert.strictEqual(M.name, 'Lạc Nhật Thôn'); assert.strictEqual(M.layout, 'sao-hem-da'); });
test('Lạc Nhật exits follow the world map: Sa Mạc west, Đế Đô east', () => V.exits(assert, Maps, M, { sa_mac: q => V.toward(M, q) === 'W', duongchau: q => V.toward(M, q) === 'E' }));
test('Lạc Nhật is star-shaped: at least seven rock canyons radiate from the oasis, with void between them', () => {
  V.organic(assert, M); const arms = r => { let runs = 0, prev = null; for (let i = 0; i <= 720; i++) { const a = (i % 720) / 720 * 2 * Math.PI, x = Math.round(CX + 30 + r * Math.cos(a)), y = Math.round(CY + r * Math.sin(a)), land = !!(M.ground[y] && M.ground[y][x] !== undefined && M.ground[y][x] !== 5); if (land && prev === false) runs++; prev = land; } return runs; };
  assert.ok(arms(108) >= 7, 'canyons at r108: ' + arms(108));
});
test('Lạc Nhật canyon walls are rock: the rim of every canyon is lined with desert stone', () => {
  let rim = 0, rock = 0; const R = new Set(M.props.filter(p => p.k === 'm17_cum_da_ngam').map(p => p.y * N + p.x));
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (M.ground[y][x] !== 5 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => M.ground[y + b][x + a] === 5)) { rim++; if (R.has(y * N + x)) rock++; }
  assert.ok(rock / rim > 0.3, 'rock on the rim ' + (rock / rim).toFixed(2));
});
test('Lạc Nhật oasis: a round lake in the centre ringed with palms', () => {
  let w = 0; for (let y = CY - 20; y <= CY + 20; y++) for (let x = CX - 20; x <= CX + 20; x++) if (M.ground[y][x] === 3) w++;
  assert.strictEqual(M.ground[CY][CX], 3); assert.ok(w >= 500, 'lake ' + w);
  assert.ok(M.props.filter(p => p.k === 'm17_cum_co' && Math.max(Math.abs(p.x - CX), Math.abs(p.y - CY)) <= 26).length >= 20, 'palms around the lake');
});
test('Lạc Nhật houses ring the lake on all four sides', () => {
  const hs = V.iso(assert, G, M, 36).filter(h => (G.Data.Props[h.k] || {}).tag === 'b'), side = h => { const dx = h.x - CX, dy = h.y - CY; return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'W' : 'E') : (dy < 0 ? 'N' : 'S'); };
  const n = {}; for (const h of hs) n[side(h)] = (n[side(h)] || 0) + 1; for (const s of 'NESW') assert.ok(n[s] >= 6, 'side ' + s + ' ' + n[s]);
});
test('Lạc Nhật caravan market by the east road holds at least 8 stalls', () => {
  const z = M.market; assert.ok(z && z.x0 > CX + 30, JSON.stringify(z));
  assert.ok(M.props.filter(p => (G.Data.Props[p.k] || {}).tag === 's' && p.x >= z.x0 - 3 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1).length >= 8, 'stalls');
});
test('Lạc Nhật has a forge, a general store, a medicine stall and an inn', () => V.services(assert, M, ['m20_lo_gom', 'm20_sap_do_an', 'm20_sap_tra_kho', 'm20_quan_com']));
test('Lạc Nhật vegetation is desert and oasis only: no snow, rice, willow or bamboo', () => {
  const BAD = /^(m19_|tl_|dq_khom_lua_chin|dq_bui_tre|kt2_|m21_cay_lieu|m23_lieu_bo_song|m20_khom_truc|m22_khom_truc|rt_bui_truc|m20_cay_dau|m21_cay_dau_qua)/;
  assert.deepStrictEqual(M.props.filter(p => BAD.test(p.k)).map(p => p.k).slice(0, 5), []);
});
test('Lạc Nhật buildings are thatch and sun-baked clay only (m17 huts, m20 earthen set), no tiled town or snow houses', () => assert.deepStrictEqual(M.props.filter(p => /^[bs]$/.test((G.Data.Props[p.k] || {}).tag) && !/^(m17_|m20_)/.test(p.k)).map(p => p.k).slice(0, 5), []));
test('Lạc Nhật hunting zones: levels 1–9, stronger farther out, all reachable', () => V.hunting(assert, M, G.Data.Monsters, 40));
test('Lạc Nhật plants stand only on open ground', () => V.plants(assert, G, M));
