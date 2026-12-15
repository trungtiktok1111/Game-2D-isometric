// Lâm Giang Huyện 300×300: huyện nằm gọn trong khúc sông uốn hình chữ C (sông bọc bắc, đông, nam; cổ đất mở về tây), ba cầu qua sông,
// bến thuyền ven sông trong huyện, phía đông là Đầm Bình Giang nhiều cồn nối bằng đường ván, ba lối ra theo địa đồ.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), Maps = G.Data.Maps, M = Maps.lang_ngu_ben, N = 300, WATER = 3, PLANK = 4, z = M.safeZone, CX = (z.x0 + z.x1) >> 1, CY = (z.y0 + z.y1) >> 1;
const wetOn = (pts) => pts.some(([x, y]) => M.ground[y] && M.ground[y][x] === WATER);
test('Lâm Giang is a 300×300 planned huyện inside a river bend', () => { assert.strictEqual(M.w, N); assert.strictEqual(M.h, N); assert.ok(M.plan); assert.strictEqual(M.name, 'Lâm Giang Huyện'); assert.strictEqual(M.layout, 'khuc-song'); V.organic(assert, M); });
test('Lâm Giang exits follow the world map: Đế Đô west, Thương Lãng Thảo Nguyên north, Đường Môn east, each with a way back', () =>
  V.exits(assert, Maps, M, { duongchau: q => V.toward(M, q) === 'W', bacthaonguyen: q => V.toward(M, q) === 'N', son_mon_duong_mon: q => V.toward(M, q) === 'E' }));
test('Lâm Giang river wraps the town on the north, east and south, and the neck of land opens west', () => {
  const ray = (dx, dy) => [-12, 12].flatMap(o => Array.from({ length: 34 }, (_, i) => [dx ? (dx > 0 ? z.x1 : z.x0) + dx * i : CX + o, dy ? (dy > 0 ? z.y1 : z.y0) + dy * i : CY + o]));   // lệch khỏi trục đường (cầu)
  assert.ok(wetOn(ray(0, -1)), 'no river north'); assert.ok(wetOn(ray(1, 0)), 'no river east'); assert.ok(wetOn(ray(0, 1)), 'no river south'); assert.ok(!wetOn(ray(-1, 0)), 'river cuts the west neck');
});
test('Lâm Giang river is crossed by exactly three arch bridges (north, east, south)', () => {
  const br = M.decks.map(([x0, y0, x1, y1]) => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 })); assert.strictEqual(br.length, 3, 'bridges ' + br.length);
  assert.deepStrictEqual(br.map(b => V.toward(M, b)).sort(), ['E', 'N', 'S']);
});
test('Lâm Giang has walkable piers into the river with boats moored beside them', () => {
  assert.ok(M.props.filter(p => p.k === 'm23_mat_ben_thap').length >= 2, 'piers'); assert.ok(M.props.filter(p => p.k === 'm17_thuyen_nho' || p.k === 'm23_do_go').length >= 2, 'boats');
});
test('Đầm Bình Giang east of the river: mostly water, islets joined by plank boardwalks, monster packs on the islets', () => {
  const dam = M.zones.find(q => q.name === 'Đầm Bình Giang'); assert.ok(dam && dam.x0 > z.x1 + 20, 'Đầm Bình Giang east of the river');
  let land = 0, wet = 0, planks = 0; for (let y = 0; y < N; y++) for (let x = dam.x0; x < N; x++) { const g = M.ground[y][x]; if (g === 5) continue; land++; if (g === WATER) wet++; if (g === PLANK) planks++; }
  assert.ok(wet / land > 0.35, 'marsh water share ' + (wet / land).toFixed(2)); assert.ok(planks > 120, 'boardwalk planks ' + planks);
  assert.ok(M.monsterSpawns.filter(s => s.x >= dam.x0).length >= 5, 'packs in the marsh');
});
test('Lâm Giang town has a forge, an inn, workshops and a market around a stone plaza', () => {
  V.services(assert, M, ['m20_lo_gom', 'm20_quan_com', 'm21_xuong_ep', 'm21_sap_tra', 'm20_sap_tra_kho']);
  const q = M.plaza; let s = 0; for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) if (M.ground[y][x] === 2 && M.tiles[y][x] !== 3) s++; assert.ok(s > 500, 'open plaza tiles ' + s);
});
test('Lâm Giang uses only true-isometric buildings and stalls, never mirrored, every door on a lane', () => V.iso(assert, G, M, 30));
test('Lâm Giang is river lowland: no rock, cliff, mountain pine, palm, snow or desert sprite', () => {
  const BAD = /^(m22_da_reu|vs_mom_da|m17_vach_da|m17_cum_da_ngam|m22_tung_nui|vs_thong_nui|rt_da_co_thu|kn_co_thu|m18_tung_kho|m17_da_ven_bo|m23_da_ben_bo|m17_cum_co|m17_choi|m19_|tl_|m20_cong_lang|m19_cong_thi_tran|m21_cong_pho|m23_cong_ben|m22_ho_sen)/;
  assert.deepStrictEqual(M.props.filter(p => BAD.test(p.k) || G.Places.NON_ISO.includes(p.k)).map(p => p.k + '@' + p.x + ',' + p.y).slice(0, 5), []);
});
test('Lâm Giang hunting zones: levels 1–9, stronger farther out, all reachable', () => V.hunting(assert, M, G.Data.Monsters, 50));
test('Lâm Giang plants stand only on open ground', () => V.plants(assert, G, M));
test('planned maps (Thanh Thạch, Lâm Giang) do not use the front-view anvil, tool rack or incense altar', () => {
  const FRONT = new Set(['tl_de_ren', 'm18_dung_cu_ren', 'vs_lu_huong']);
  for (const id of ['lang_hoa_binh', 'lang_ngu_ben']) assert.deepStrictEqual(Maps[id].props.filter(p => FRONT.has(p.k)).map(p => id + ' ' + p.k), []);
});
