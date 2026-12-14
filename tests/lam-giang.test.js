// Lâm Giang Huyện 320×320: phố huyện ven sông (sông phía đông, bến thuyền, ba cầu), Đầm Bình Giang bên kia sông, ba lối ra theo địa đồ.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), Maps = G.Data.Maps, M = Maps.lang_ngu_ben, Mon = G.Data.Monsters, N = 320;
const reach = (() => { const seen = new Uint8Array(M.w * M.h), q = [[M.spawn.x, M.spawn.y]]; seen[M.spawn.y * M.w + M.spawn.x] = 1;
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < M.w && b < M.h && M.tiles[b][a] !== 3 && !seen[b * M.w + a]) { seen[b * M.w + a] = 1; q.push([a, b]); } }
  return (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen[(y + b) * M.w + x + a]); })();
const RIVER = [226, 233], WATER = 3, PLANK = 4;
// hình đã đo đúng isometric 2:1 và cửa chính của ảnh gốc: L = mặt trái-dưới (+y), R = mặt phải-dưới (+x)
const DOOR = { m21_nha_dan: 'R', m20_nha_tho_gom: 'R', pc_01: 'R', m22_nha_khach: 'R', m21_xuong_den: 'R', m20_xuong_det: 'R', m21_xuong_ep: 'R', m20_lo_gom: 'R', m21_khach_diem: 'L', m20_quan_com: 'L', m20_nha_phoi_gom: 'L' };
const ISO_STALL = new Set(['m21_sap_tra', 'm20_sap_bat_dia', 'm20_sap_tra_kho']);
test('Lâm Giang is a 320×320 planned huyện', () => { assert.strictEqual(M.w, N); assert.strictEqual(M.h, N); assert.ok(M.plan, 'plan id'); assert.strictEqual(M.name, 'Lâm Giang Huyện'); });
test('Lâm Giang exits follow the world map: Đế Đô west, Thương Lãng Thảo Nguyên north, Đường Môn east, each with a way back', () => {
  const side = { duongchau: q => q.x < 8, bacthaonguyen: q => q.y < 8, son_mon_duong_mon: q => q.x > N - 8 };
  assert.deepStrictEqual(M.portals.map(q => q.to).sort(), Object.keys(side).sort());
  for (const q of M.portals) { assert.ok(side[q.to](q), q.to + ' on wrong edge ' + q.x + ',' + q.y); assert.ok(reach(q.x, q.y), q.to + ' unreachable');
    const back = Maps[q.to].portals.find(b => b.to === M.id); assert.ok(back, q.to + ' has no way back'); assert.notStrictEqual(M.tiles[back.toY][back.toX], 3, q.to + ' arrives on a blocked tile'); assert.ok(reach(back.toX, back.toY), q.to + ' arrival unreachable'); }
});
test('Lâm Giang river runs the whole map 8 tiles wide and is crossed only by 3 bridges', () => {
  const br = M.props.filter(p => p.ground && /cau_go/.test(p.k)); assert.strictEqual(br.length, 3, 'bridge sprites ' + br.length);
  const open = []; for (let y = 10; y < N - 10; y++) { let w = 0; for (let x = RIVER[0]; x <= RIVER[1]; x++) if (M.ground[y][x] === WATER) w++; else if (M.ground[y][x] === PLANK && M.tiles[y][x] !== 3) { if (x === RIVER[1]) open.push(y); } assert.ok(w === 8 || w === 0 || M.ground[y][RIVER[0]] === PLANK, 'row ' + y + ' water ' + w); }
  const rows = new Set(open); assert.ok(rows.size >= 6 && rows.size <= 8, 'crossing rows ' + [...rows].join(','));
  for (const b of br) assert.ok(rows.has(b.y) || rows.has(b.y - 1), 'bridge ' + b.x + ',' + b.y + ' not on a crossing');
});
test('Lâm Giang has walkable piers into the river with boats moored beside them', () => {
  let piers = 0; for (let y = 10; y < N - 10; y++) if (M.ground[y][RIVER[0] + 2] === PLANK && M.ground[y][RIVER[1]] === WATER && M.tiles[y][RIVER[0] + 2] !== 3) piers++;
  assert.ok(piers >= 4, 'pier rows ' + piers); assert.ok(M.props.filter(p => p.k === 'm17_thuyen_nho' || p.k === 'm23_do_go').length >= 2, 'boats');
});
test('Lâm Giang town has a forge, a general store and a medicine counter with their NPCs, around a stone plaza', () => {
  for (const k of ['m20_lo_gom', 'pc_01', 'm20_sap_tra_kho', 'm21_khach_diem']) assert.ok(M.props.some(p => p.k === k), k);
  for (const id of ['tho_ren', 'chuong_quay', 'thuong_nhan', 'ruong_chua_do']) { const n = M.npcs.find(n => n.id === id); assert.ok(n, id); assert.ok(reach(n.x, n.y), id + ' unreachable'); }
  const z = M.plaza; let s = 0; for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) if (M.ground[y][x] === 2 && M.tiles[y][x] !== 3) s++; assert.ok(s > 1600, 'open plaza tiles ' + s);
});
test('Lâm Giang uses only true-isometric buildings and stalls, never mirrored, each block facing one way in straight rows with a dirt lane at the door', () => {
  const z = M.safeZone, bad = M.props.filter(p => { const t = (G.Data.Props[p.k] || {}).tag; return (t === 'b' || t === 's') && p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1 && (!(DOOR[p.k] || ISO_STALL.has(p.k)) || p.flip); });
  assert.deepStrictEqual(bad.map(p => p.k + (p.flip ? '(lật)' : '') + '@' + p.x + ',' + p.y), []);
  const hs = M.props.filter(p => DOOR[p.k]); assert.ok(hs.length >= 40, 'houses ' + hs.length);
  for (const h of hs) { const L = DOOR[h.k] === 'L'; for (let i = 0; i < h.fp; i++) { const x = L ? h.x + i : h.x + h.fp, y = L ? h.y + h.fp : h.y + i; assert.notStrictEqual(M.tiles[y][x], 3, h.k + '@' + h.x + ',' + h.y + ' door blocked'); assert.ok(M.ground[y][x] === 1 || M.ground[y][x] === 2, h.k + '@' + h.x + ',' + h.y + ' door not on a lane'); } }
});
test('Lâm Giang is lowland: no rock, cliff, mountain pine, palm or gate sprite; no front-view sprite', () => {
  const BAD = new Set(['m22_da_reu', 'vs_mom_da', 'm17_vach_da', 'm17_cum_da_ngam', 'm22_tung_nui', 'vs_thong_nui', 'rt_da_co_thu', 'kn_co_thu', 'm18_tung_kho', 'm17_da_ven_bo', 'm23_da_ben_bo', 'm17_cum_co', 'm20_cong_lang', 'm19_cong_thi_tran', 'm21_cong_pho', 'm23_cong_ben', 'm22_ho_sen']);
  assert.deepStrictEqual(M.props.filter(p => BAD.has(p.k) || G.Places.NON_ISO.includes(p.k)).map(p => p.k + '@' + p.x + ',' + p.y).slice(0, 5), []);
});
test('Lâm Giang hunting zones: levels 1–9 outside the safe zone, stronger farther out, Đầm Bình Giang across the river, all reachable', () => {
  const z = M.safeZone, d = s => Math.max(z.x0 - s.x, s.x - z.x1, z.y0 - s.y, s.y - z.y1, 0), L = s => Mon[s.monster].level;
  assert.ok(M.monsterSpawns.length >= 60, 'packs ' + M.monsterSpawns.length);
  for (const s of M.monsterSpawns) { assert.ok(L(s) >= 1 && L(s) <= 9); assert.ok(d(s) >= 10, 'pack too close ' + s.x + ',' + s.y); assert.ok(reach(s.x, s.y), 'pack unreachable ' + s.x + ',' + s.y); }
  const avg = a => a.reduce((x, s) => x + L(s), 0) / a.length, near = M.monsterSpawns.filter(s => d(s) < 38), far = M.monsterSpawns.filter(s => d(s) > 50);
  assert.ok(avg(far) > avg(near) + 2, avg(near).toFixed(1) + ' → ' + avg(far).toFixed(1)); assert.strictEqual(Math.max(...M.monsterSpawns.map(L)), 9); assert.ok(Math.min(...M.monsterSpawns.map(L)) <= 2);
  const dam = M.zones.find(q => q.name === 'Đầm Bình Giang'); assert.ok(dam && dam.x0 > RIVER[1], 'Đầm Bình Giang east of the river');
  let ponds = 0; for (let y = 0; y < N; y++) for (let x = RIVER[1] + 4; x < N; x++) if (M.ground[y][x] === WATER) ponds++; assert.ok(ponds > 300, 'marsh ponds ' + ponds);
});
test('Lâm Giang plants never stand on road, plaza, quay or water', () => {
  const plant = new Set(['dq_cay_da', 'm20_cay_dau', 'kt2_cay_lieu', 'm23_lieu_bo_song', 'dq_bui_tre', 'm21_cay_dau_qua', 'm23_lau_say', 'dq_cum_lau_say', 'dq_khom_lua_chin']);
  for (const p of M.props) if (plant.has(p.k)) assert.ok(M.ground[p.y][p.x] === 0, p.k + '@' + p.x + ',' + p.y + ' ground ' + M.ground[p.y][p.x]);
});
test('planned maps (Thanh Thạch, Lâm Giang) do not use the front-view anvil, tool rack or incense altar', () => {
  const FRONT = new Set(['tl_de_ren', 'm18_dung_cu_ren', 'vs_lu_huong']);
  for (const id of ['lang_hoa_binh', 'lang_ngu_ben']) assert.deepStrictEqual(Maps[id].props.filter(p => FRONT.has(p.k)).map(p => id + ' ' + p.k), []);
});
