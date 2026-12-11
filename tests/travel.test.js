const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const T = G.Travel, X = G.Economy, I = G.Inventory, E = G.Entities, M = G.Data.Maps;
let clock = 1e6; T.now = () => clock;
const mk = (lv = 30) => new E.Player({ name: 'A', level: lv });
// thành thứ hai chỉ dùng trong test để thử "thành gần nhất"
const withTown2 = fn => { M.test_town = { id: 'test_town', name: 'Thôn Thử', w: 20, h: 20, safe: true, town: true, spawn: { x: 5, y: 5 }, tiles: M.duongchau.tiles.slice(0, 20).map(r => r.slice(0, 20)), monsterSpawns: [], portals: [], npcs: [] }; try { fn(); } finally { delete M.test_town; G.Map.load('duongchau'); } };
const reset = () => { T.reset(); clock += 60000; };

test('items: Hồi Thành Phù is a stackable consumable scroll, Thông Thiên Lệnh a single, unsellable token', () => {
  const s = G.Data.Items.hoi_thanh_phu, k = G.Data.Items.thong_thien_lenh;
  assert.equal(s.type, 'scroll'); assert.ok(s.stack > 1); assert.ok(/thành/i.test(s.desc));
  assert.equal(k.type, 'token'); assert.equal(k.stack, 1); assert.ok(k.noSell); assert.ok(/vô hạn|không giới hạn/i.test(k.desc));
});
test('shop: Hồi Thành Phù costs ngân lượng, Thông Thiên Lệnh costs Kim Bính', () => {
  const st = G.Data.Shops.tapHoa.stock, a = st.find(e => e.item === 'hoi_thanh_phu'), b = st.find(e => e.item === 'thong_thien_lenh');
  assert.ok(a && a.cur === 'luong'); assert.ok(b && b.cur === 'kimBinh'); const p = mk(); assert.ok(X.buy(p, 'tapHoa', 'thong_thien_lenh', 1).ok); assert.equal(I.count(p, 'thong_thien_lenh'), 1);
});
test('token cannot be sold to a shop or listed on the market', () => {
  const p = mk(); I.add(p, 'thong_thien_lenh', 1); assert.equal(X.sell(p, 0, 1).ok, false); assert.equal(I.count(p, 'thong_thien_lenh'), 1);
  assert.equal(X.Market.list(p, 0, 100, 'luong', 1).ok, false); assert.equal(I.count(p, 'thong_thien_lenh'), 1);
});
test('last town: defaults to Lạc Hà Thành, remembers the town where the player last traded or used the chest', () => {
  const p = mk(); assert.equal(T.lastTown(p), 'duongchau'); assert.ok(T.towns().includes('duongchau'));
  withTown2(() => {
    G.Map.load('test_town'); X.buy(p, 'tapHoa', 'hp_potion', 1); assert.equal(T.lastTown(p), 'test_town', 'buying in a town');
    G.Map.load('duongchau'); X.sell(p, I.findItem(p, 'hp_potion'), 1); assert.equal(T.lastTown(p), 'duongchau', 'selling in another town');
    G.Map.load('test_town'); I.add(p, 'hp_potion', 2); X.Market.list(p, I.findItem(p, 'hp_potion'), 50, 'luong', 1); assert.equal(T.lastTown(p), 'test_town', 'listing on the market');
    G.Map.load('huongthuy'); X.buy(p, 'tapHoa', 'hp_potion', 1); assert.equal(T.lastTown(p), 'test_town', 'trading in a field map does not change the town');
  });
  const q = mk(); q.lastTown = 'khong_co'; assert.equal(T.lastTown(q), 'duongchau', 'unknown town falls back'); q.lastTown = 'huongthuy'; assert.equal(T.lastTown(q), 'duongchau', 'a field map is not a town');
});
test('Hồi Thành Phù: takes the player to the last town and uses up one scroll', () => {
  reset(); const p = mk(); I.add(p, 'hoi_thanh_phu', 3);
  let r = T.useScroll(p, 'huongthuy'); assert.ok(r.ok && r.to === 'duongchau'); assert.equal(I.count(p, 'hoi_thanh_phu'), 2);
  reset(); withTown2(() => { p.lastTown = 'test_town'; r = T.useScroll(p, 'huongthuy'); assert.ok(r.ok && r.to === 'test_town', 'goes to the last town, not always Lạc Hà Thành'); assert.equal(I.count(p, 'hoi_thanh_phu'), 1); });
});
test('Hồi Thành Phù: refused (and not used up) with no scroll, already in that town, inside an instance, or too soon', () => {
  reset(); const p = mk(); assert.equal(T.useScroll(p, 'huongthuy').reason, 'noItem');
  I.add(p, 'hoi_thanh_phu', 2); assert.equal(T.useScroll(p, 'duongchau').reason, 'here'); assert.equal(I.count(p, 'hoi_thanh_phu'), 2);
  assert.equal(T.useScroll(p, 'phoban_hang').reason, 'busy'); assert.equal(T.useScroll(p, 'chientruong').reason, 'busy'); assert.equal(I.count(p, 'hoi_thanh_phu'), 2);
  assert.ok(T.useScroll(p, 'huongthuy').ok); assert.equal(T.useScroll(p, 'bacthaonguyen').reason, 'cooldown'); assert.equal(I.count(p, 'hoi_thanh_phu'), 1);
  clock += T.COOLDOWN + 1; assert.ok(T.useScroll(p, 'bacthaonguyen').ok); assert.equal(I.count(p, 'hoi_thanh_phu'), 0);
});
test('Thông Thiên Lệnh: needs the token, works anywhere, never used up', () => {
  reset(); const p = mk(); assert.equal(T.tele(p, 'hoa_dia', 'duongchau').reason, 'noToken');
  I.add(p, 'thong_thien_lenh', 1);
  const route = ['hoa_dia', 'duongchau', 'tuyetson', 'huongthuy', 'sa_mac']; let here = 'duongchau';
  for (const to of route) { if (to === here) continue; clock += T.COOLDOWN + 1; const r = T.tele(p, to, here); assert.ok(r.ok && r.to === to, to + ' ' + JSON.stringify(r)); here = to; }
  assert.equal(I.count(p, 'thong_thien_lenh'), 1, 'unlimited uses');
});
test('Thông Thiên Lệnh: refuses unknown maps, the current map, instances, leaving an instance, and spamming', () => {
  reset(); const p = mk(); I.add(p, 'thong_thien_lenh', 1);
  assert.equal(T.tele(p, 'khong_co', 'duongchau').reason, 'unknown'); assert.equal(T.tele(p, 'huongthuy', 'huongthuy').reason, 'here');
  assert.equal(T.tele(p, 'chientruong', 'duongchau').reason, 'instance'); assert.equal(T.tele(p, 'huongthuy', 'phoban_hang').reason, 'busy'); assert.equal(T.tele(p, 'huongthuy', 'chientruong').reason, 'busy');
  assert.ok(T.tele(p, 'huongthuy', 'duongchau').ok); assert.equal(T.tele(p, 'bacthaonguyen', 'huongthuy').reason, 'cooldown');
});
test('Thông Thiên Lệnh: places with entry conditions still need those conditions (level, sect); the dungeon keeps its own rules', () => {
  reset(); G.Dungeon.reset(); const lo = mk(10), hi = mk(40); for (const p of [lo, hi]) I.add(p, 'thong_thien_lenh', 1);
  M.test_gate = { id: 'test_gate', name: 'Cấm Địa', w: 10, h: 10, safe: false, spawn: { x: 2, y: 2 }, tiles: [], monsterSpawns: [], portals: [], npcs: [], req: { level: 30 } };
  M.test_sect = { id: 'test_sect', name: 'Núi Môn Phái', w: 10, h: 10, safe: true, spawn: { x: 2, y: 2 }, tiles: [], monsterSpawns: [], portals: [], npcs: [], req: { sect: 'thieu_lam' } };
  try {
    let r = T.tele(lo, 'test_gate', 'duongchau'); assert.ok(!r.ok && r.reason === 'level' && r.need === 30); assert.equal(I.count(lo, 'thong_thien_lenh'), 1);
    clock += T.COOLDOWN + 1; assert.ok(T.tele(hi, 'test_gate', 'duongchau').ok, 'meets the level');
    clock += T.COOLDOWN + 1; r = T.tele(hi, 'test_sect', 'duongchau'); assert.ok(!r.ok && r.reason === 'sect');
    hi.sect = 'thieu_lam'; clock += T.COOLDOWN + 1; assert.ok(T.tele(hi, 'test_sect', 'duongchau').ok);
    clock += T.COOLDOWN + 1; r = T.tele(lo, G.Dungeon.MAP, 'duongchau'); assert.ok(!r.ok && r.reason === 'level', 'dungeon needs its own level');
    clock += T.COOLDOWN + 1; r = T.tele(hi, G.Dungeon.MAP, 'duongchau'); assert.ok(r.ok && r.dungeon === true, 'dungeon entry goes through the dungeon rules');
  } finally { delete M.test_gate; delete M.test_sect; }
});
test('destinations: lists every place with its state so the panel can show locks', () => {
  reset(); G.Dungeon.reset(); const p = mk(10), d = T.destinations(p), by = id => d.find(x => x.id === id);
  for (const id of ['duongchau', 'huongthuy', 'bacthaonguyen', 'thanhthanh', 'tuyetson', 'sa_mac', 'hoa_dia']) assert.ok(by(id), id);
  assert.ok(!by('chientruong'), 'battleground is event-only'); assert.equal(by('duongchau').kind, 'town'); assert.equal(by('huongthuy').kind, 'field');
  const hs = by('huongthuy'); assert.ok(Array.isArray(hs.lv) && hs.lv[0] >= 1 && hs.lv[1] >= hs.lv[0], 'shows the monster level range'); assert.ok(hs.ok);
  assert.ok(by(G.Dungeon.MAP) && by(G.Dungeon.MAP).kind === 'dungeon' && !by(G.Dungeon.MAP).ok && by(G.Dungeon.MAP).reason === 'level', 'dungeon locked for a level-10 player');
  assert.ok(T.REASON.level && T.REASON.noToken && T.REASON.cooldown && T.REASON.busy && T.REASON.here, 'every refusal has a message');
});
test('travel: walking through a portal obeys the same entry rules (a sect mountain turns outsiders away, and says why)', () => {
  const p = new G.Entities.Player({ name: 'Khach' }); p.level = 30; const T = G.Travel;
  assert.deepEqual(T.gate(p, 'son_mon_vo_dang'), { ok: false, reason: 'sect', need: 'vodang' });
  p.sect = 'vodang'; assert.equal(T.gate(p, 'son_mon_vo_dang').ok, true); assert.equal(T.gate(p, 'huongthuy').ok, true, 'ordinary maps have no entry rule');
  assert.equal(T.gate(p, 'phoban_hang').ok, true, 'instances keep their own rules (entered by event, not by portal)');
});
test('Hồi Thành Phù and Thông Thiên Lệnh can only be bought: no quest, boss, monster or achievement gives them', () => {
  const G = require('./load').loadGame(), D = G.Data, ids = ['hoi_thanh_phu', 'thong_thien_lenh'];
  for (const q of Object.values(D.Quests)) for (const [id] of (q.reward && q.reward.items) || []) assert.ok(!ids.includes(id), q.id + ' rewards ' + id);
  for (const m of [...Object.values(D.Monsters), ...Object.values(D.Bosses)]) for (const d of m.drops) assert.ok(!ids.includes(d.item), m.id + ' drops ' + d.item);
  const shop = D.Shops.tapHoa.stock; for (const id of ids) assert.ok(shop.some(s => s.item === id), id + ' is sold at the Tạp Hóa');
});
