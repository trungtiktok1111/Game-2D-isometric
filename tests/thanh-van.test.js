// Thanh Vân Huyện 288×288 trên vùng tuyết: huyện gọn hình chữ thập, sân đá tuyết giữa ngã tư, bốn khu (suối nóng bên hồ băng, phố quán, xóm dân, lò rèn và chuồng),
// lũy rừng tùng bao quanh, bãi săn trên đồng tuyết; lối ra Tuyết Sơn ở bắc, Đế Đô ở nam.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), Maps = G.Data.Maps, M = Maps.lang_tuyet_linh, N = 288;
test('Thanh Vân is a 288×288 planned snow huyện', () => { assert.strictEqual(M.w, N); assert.strictEqual(M.h, N); assert.ok(M.plan); assert.strictEqual(M.theme, 'snow'); assert.strictEqual(M.name, 'Thanh Vân Huyện'); assert.strictEqual(M.layout, 'thap-tu'); });
test('Thanh Vân exits follow the world map: Tuyết Sơn north, Đế Đô south', () => V.exits(assert, Maps, M, { tuyetson: q => q.y < 8, duongchau: q => q.y > N - 8 }));
test('Thanh Vân centre: the snow-stone court sits on the crossing of two avenues that run through the town', () => {
  const z = M.plaza, c = M.props.find(p => p.k === 'tl_san_da_tuyet'); assert.ok(c && c.ground && c.x >= z.x0 && c.x <= z.x1 && c.y >= z.y0 && c.y <= z.y1, 'court');
  const s = M.safeZone, mx = (z.x0 + z.x1) >> 1, my = (z.y0 + z.y1) >> 1;
  for (let y = s.y0; y <= s.y1; y++) assert.notStrictEqual(M.tiles[y][mx], 3, 'north–south avenue blocked at ' + y);
  for (let x = s.x0; x <= s.x1; x++) assert.notStrictEqual(M.tiles[my][x], 3, 'east–west avenue blocked at ' + x);
});
test('Thanh Vân has a hot spring by a frozen lake inside the town', () => {
  for (const k of ['m19_nha_tam_khoang', 'm19_gian_tam_ngoai_troi']) assert.ok(M.props.some(p => p.k === k), k);
  const s = M.safeZone; let w = 0; for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) if (M.ground[y][x] === 3) w++; assert.ok(w >= 200, 'lake tiles ' + w);
});
test('Thanh Vân has a smithy shed, a general store, a medicine stall and an inn, all from the snow set', () => V.services(assert, M, ['m19_kho_cui', 'm19_sap_rau_cu', 'm19_sap_duoc_thao', 'm19_khach_diem']));
test('Thanh Vân buildings and stalls all belong to the snow-region set', () => assert.deepStrictEqual(M.props.filter(p => /^[bsf]$/.test((G.Data.Props[p.k] || {}).tag) && !/^(m19_|tl_san_da_tuyet|tl_ho_bang|tl_thac_dong_bang|rt_cau_go)/.test(p.k)).map(p => p.k).slice(0, 5), []));
test('Thanh Vân uses only true-isometric buildings and stalls, never mirrored, every door on a lane', () => V.iso(assert, G, M, 40));
test('Thanh Vân vegetation is all winter: snow pines, white plum, snow bamboo, frosted grass', () => {
  const WIN = /^(m19_|tl_thong_tuyet|tl_co_kho_va_da_tuyet)/; assert.deepStrictEqual(M.props.filter(p => (G.Data.Props[p.k] || {}).tag === 't' && !WIN.test(p.k)).map(p => p.k).slice(0, 5), []);
  const s = M.safeZone, belt = M.props.filter(p => /tung_tuyet|thong_tuyet/.test(p.k) && Math.max(s.x0 - p.x, p.x - s.x1, s.y0 - p.y, p.y - s.y1) > 0 && Math.max(s.x0 - p.x, p.x - s.x1, s.y0 - p.y, p.y - s.y1) <= 12);
  assert.ok(belt.length >= 150, 'pine belt ' + belt.length);
});
test('Thanh Vân hunting zones: levels 1–9, stronger farther out, all reachable', () => V.hunting(assert, M, G.Data.Monsters, 50));
test('Thanh Vân plants stand only on open ground', () => V.plants(assert, G, M));
