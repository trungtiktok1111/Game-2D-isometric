// Thanh Khê Trấn 288×288: trấn chợ dọc suối Thanh Khê (suối 4 ô chảy bắc–nam giữa trấn), phố chợ bờ tây có sạp xếp một hàng nhìn ra phố, xóm gốm bờ đông, đồi chè phía bắc.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), Maps = G.Data.Maps, M = Maps.lang_truc_lam, N = 288;
test('Thanh Khê is a 288×288 planned trấn laid out along a stream', () => { assert.strictEqual(M.w, N); assert.strictEqual(M.h, N); assert.ok(M.plan); assert.strictEqual(M.name, 'Thanh Khê Trấn'); assert.strictEqual(M.layout, 'pho-suoi'); });
test('Thanh Khê exits follow the world map: Thanh Thành west, Đế Đô south, Tịnh Liên Am east', () => V.exits(assert, Maps, M, { thanhthanh: q => q.x < 8, duongchau: q => q.y > N - 8, son_mon_nga_mi: q => q.x > N - 8 }));
test('Thanh Khê stream runs the whole map 4 tiles wide, crossed only on wooden bridges', () => {
  for (let y = 12; y < N - 12; y++) { let run = 0, best = 0; for (let x = 100; x < 200; x++) { const g = M.ground[y][x]; run = g === 3 || g === 4 ? run + 1 : 0; best = Math.max(best, run); } assert.ok(best >= 4, 'row ' + y + ' stream ' + best); }
  const br = M.props.filter(p => p.ground && /cau_go/.test(p.k)); assert.ok(br.length >= 5 && br.length <= 8, 'bridges ' + br.length);
});
test('Thanh Khê market street: a long north–south street with a single line of stalls along its west edge, counters facing the street', () => {
  const s = M.market; assert.ok(s && s.y1 - s.y0 >= 120 && s.x1 - s.x0 <= 7, JSON.stringify(s));
  for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) assert.notStrictEqual(M.tiles[y][x], 3, 'street blocked ' + x + ',' + y);
  const st = M.props.filter(p => (G.Data.Props[p.k] || {}).tag === 's' && p.x + p.fp === s.x0 && p.y >= s.y0 && p.y <= s.y1);
  assert.ok(st.length >= 14, 'stalls ' + st.length); assert.ok(new Set(st.map(p => p.k)).size >= 6, 'stall kinds ' + new Set(st.map(p => p.k)).size);
});
test('Thanh Khê has a forge, a general store, a medicine counter, an inn and a teahouse pavilion by the pond', () => V.services(assert, M, ['m20_lo_gom', 'pc_01', 'm20_sap_tra_kho', 'm21_khach_diem', 'm21_dinh_nghi']));
test('Thanh Khê uses only true-isometric buildings and stalls, never mirrored, every door on a lane', () => V.iso(assert, G, M, 40));
test('Thanh Khê is foothill lowland: no rock, cliff, mountain pine, palm or snow sprite', () => {
  const BAD = /^(m22_da_reu|vs_mom_da|m17_vach_da|m17_cum_da_ngam|m22_tung_nui|vs_thong_nui|rt_da_co_thu|kn_co_thu|m18_tung_kho|m17_da_ven_bo|m23_da_ben_bo|m17_cum_co|rt_thac_rung|rt_cua_hang|m19_|tl_)/;
  assert.deepStrictEqual(M.props.filter(p => BAD.test(p.k)).map(p => p.k + '@' + p.x + ',' + p.y).slice(0, 5), []);
});
test('Thanh Khê buildings come from the temperate town sets only (no snow, desert hut or clay-yard sets beyond the kiln)', () => assert.deepStrictEqual(M.props.filter(p => /^[bs]$/.test((G.Data.Props[p.k] || {}).tag) && (/^(m19_|m17_|m23_|tl_|kn_|m18_)/.test(p.k) || (/^m20_/.test(p.k) && !/^m20_(lo_gom|sap_)/.test(p.k)))).map(p => p.k).slice(0, 5), []));
test('Thanh Khê tea hills north of the town are planted in rows', () => {
  const z = M.zones.find(q => q.name === 'Đồi chè'); assert.ok(z && z.y1 < M.safeZone.y0 + 2, 'Đồi chè north of town');
  assert.ok(M.props.filter(p => p.k === 'm20_hang_che').length >= 200, 'tea bushes');
});
test('Thanh Khê hunting zones: levels 1–9, stronger farther out, all reachable', () => V.hunting(assert, M, G.Data.Monsters, 50));
test('Thanh Khê plants stand only on open ground', () => V.plants(assert, G, M));
