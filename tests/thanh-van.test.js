// Thanh Vân Huyện 300×300 trên vùng tuyết: hai thùy nối bằng đèo. Thùy đông là huyện gọn hình chữ thập có lũy bao quanh, mở cổng ở các đại lộ;
// thùy tây là mê lộ vách băng (dãy vách song song, khe luân phiên hai đầu, đường đi ziczac). Lối ra Tuyết Sơn ở bắc, Đế Đô ở nam.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), Maps = G.Data.Maps, M = Maps.lang_tuyet_linh, N = 300;
test('Thanh Vân is a 300×300 planned snow huyện', () => { assert.strictEqual(M.w, N); assert.strictEqual(M.h, N); assert.ok(M.plan); assert.strictEqual(M.theme, 'snow'); assert.strictEqual(M.name, 'Thanh Vân Huyện'); assert.strictEqual(M.layout, 'hai-thuy-me-lo'); });
test('Thanh Vân exits follow the world map: Tuyết Sơn north, Đế Đô south', () => V.exits(assert, Maps, M, { tuyetson: q => V.toward(M, q) === 'N', duongchau: q => V.toward(M, q) === 'S' }));
test('Thanh Vân is two lobes: the town lobe east and a lobe of ice cliffs west, joined by a narrow pass', () => {
  V.organic(assert, M); const z = M.safeZone, col = x => { let n = 0; for (let y = 0; y < N; y++) if (M.ground[y][x] !== 5) n++; return n; };
  const west = Math.max(...[60, 80, 100].map(col)), east = col((z.x0 + z.x1) >> 1), pass = Math.min(...[150, 158, 166].map(col));
  assert.ok(z.x0 > N / 2, 'town in the east'); assert.ok(pass < west / 2 && pass < east / 2, 'pass ' + pass + ' west ' + west + ' east ' + east);
});
test('Thanh Vân west lobe is a switchback maze: walking to its far end takes far longer than the straight line', () => {
  const Z = M.maze, g = Z.gate, R = V.reachOf(M), seen = new Map([[g.y * N + g.x, 0]]), q = [[g.x, g.y]]; assert.ok(R(g.x, g.y), 'maze gate unreachable');
  for (let h = 0; h < q.length; h++) { const [x, y] = q[h], d = seen.get(y * N + x); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < N && b < N && M.tiles[b][a] !== 3 && !seen.has(b * N + a)) { seen.set(b * N + a, d + 1); q.push([a, b]); } }
  const ins = M.monsterSpawns.filter(s => s.x >= Z.x0 && s.x <= Z.x1 && s.y >= Z.y0 && s.y <= Z.y1); assert.ok(ins.length >= 20, 'packs in the maze ' + ins.length);
  let walk = 0, line = 0; for (const s of ins) { assert.ok(seen.has(s.y * N + s.x), 'pack cut off ' + s.x + ',' + s.y); walk += seen.get(s.y * N + s.x); line += Math.abs(s.x - g.x) + Math.abs(s.y - g.y); }
  assert.ok(walk > line * 1.6, 'walk ' + walk + ' vs straight ' + line);
});
test('Thanh Vân town is walled by a ring of rock and snow pine, opened only where the avenues and ring road pass', () => {
  const z = M.safeZone; let open = 0, n = 0; for (let x = z.x0 - 4; x <= z.x1 + 4; x++) for (const y of [z.y0 - 4, z.y1 + 4]) { n++; if (M.tiles[y][x] !== 3) open++; }
  for (let y = z.y0 - 4; y <= z.y1 + 4; y++) for (const x of [z.x0 - 4, z.x1 + 4]) { n++; if (M.tiles[y][x] !== 3) open++; }
  assert.ok(open >= 8 && open <= 40, 'gaps in the wall ' + open + '/' + n);
});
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
  assert.ok(M.props.filter(p => /tung_tuyet|thong_tuyet/.test(p.k)).length >= 1500, 'pine forest');
});
test('Thanh Vân hunting zones: levels 1–9, stronger farther out, all reachable', () => V.hunting(assert, M, G.Data.Monsters, 50));
test('Thanh Vân plants stand only on open ground', () => V.plants(assert, G, M));
