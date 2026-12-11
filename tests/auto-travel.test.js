const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, C = G.Combat, A = G.Auto, I = G.Inventory, D = G.Data;
const setup = (map, lvl = 8) => { G.Map.load(map); Object.assign(C.state, { auto: false, target: null }); A.cfg = A.fresh(); A.cfg.on = true; A.reset(); A.st.think = 0; A.st.optCd = 1e9;   // chuyến về thành không gấp bị hoãn
  const p = new E.Player({ name: 'T' }); p.level = lvl; p.wallet.luong = 50000; p.wallet.kimBinh = 0; I.add(p, 'hp_potion', 80); I.add(p, 'mp_potion', 20); p.mapId = map; const S = { player: p, mapId: map, monsters: [], drops: [], npcs: [] };
  A.host = { calls: [], loading: () => false,
    tele(id) { this.calls.push(['tele', id]); const r = G.Travel.tele(p, id, S.mapId); if (r.ok) S.mapId = id; return r.ok ? 'ok' : r.reason; },
    scroll() { this.calls.push(['scroll']); const n = I.count(p, 'hoi_thanh_phu'); I.useItem(p, I.findItem(p, 'hoi_thanh_phu')); return I.count(p, 'hoi_thanh_phu') < n; } };
  G.Events.on('travelRequest', e => { S.mapId = e.to; p.mapId = e.to; }); G.Travel.reset(); return { p, S }; };
const far = 'sa_mac';

test('auto travel: with a Thông Thiên Lệnh the walk to the target map becomes one teleport', () => {
  const { p, S } = setup('duongchau'); I.add(p, 'thong_thien_lenh', 1); A.cfg.goal = 'farm'; A.cfg.farmMap = far; A.cfg.jobs.quests = false;
  A.tick(0.1, S); assert.deepEqual(A.host.calls[0], ['tele', far]); assert.equal(S.mapId, far); assert.equal(I.count(p, 'thong_thien_lenh'), 1, 'the token is never used up');
});
test('auto travel: without the token (or with the job off) it still walks', () => {
  let { p, S } = setup('duongchau'); A.cfg.goal = 'farm'; A.cfg.farmMap = far; A.cfg.jobs.quests = false; A.tick(0.1, S); assert.equal(A.host.calls.length, 0); assert.ok(p.path.length > 0, 'walking to the portal');
  ({ p, S } = setup('duongchau')); I.add(p, 'thong_thien_lenh', 1); A.cfg.jobs.tele = false; A.cfg.goal = 'farm'; A.cfg.farmMap = far; A.cfg.jobs.quests = false; A.tick(0.1, S); assert.equal(A.host.calls.length, 0);
});
test('auto travel: when the token is on cooldown it waits instead of walking away', () => {
  const { p, S } = setup('duongchau'); I.add(p, 'thong_thien_lenh', 1); A.cfg.goal = 'farm'; A.cfg.farmMap = far; A.cfg.jobs.quests = false; G.Travel.last = G.Travel.now();
  A.tick(0.1, S); assert.equal(A.host.calls[0][0], 'tele'); assert.equal(S.mapId, 'duongchau'); assert.equal(p.path.length, 0);
});
test('auto travel: sent to town for supplies far away, it reads the Hồi Thành Phù instead of walking', () => {
  const { p, S } = setup(far); I.add(p, 'hoi_thanh_phu', 2); p.lastTown = 'duongchau'; p.wallet.luong = 5000; I.remove(p, I.findItem(p, 'hp_potion'), 80); A.cfg.goal = 'farm'; A.cfg.farmMap = far;
  A.tick(0.1, S); assert.deepEqual(A.host.calls[0], ['scroll']); assert.equal(S.mapId, 'duongchau'); assert.equal(I.count(p, 'hoi_thanh_phu'), 1);
});
test('auto travel: with both, the unlimited token goes first and the scroll is kept', () => {
  const { p, S } = setup('thanhthanh'); p.wallet.luong = 5000; I.remove(p, I.findItem(p, 'hp_potion'), 80); I.add(p, 'hoi_thanh_phu', 2); I.add(p, 'thong_thien_lenh', 1); A.cfg.goal = 'farm'; A.cfg.farmMap = far;
  A.tick(0.1, S); assert.equal(A.host.calls[0][0], 'tele'); assert.equal(I.count(p, 'hoi_thanh_phu'), 2);
});
test('auto travel: in town it buys the token with Kim Bính once, and only stocks scrolls while it has no token', () => {
  const { p, S } = setup('duongchau'); p.wallet.kimBinh = 100; A.town(S);
  assert.equal(I.count(p, 'thong_thien_lenh'), 1); assert.equal(p.wallet.kimBinh, 80); assert.equal(I.count(p, 'hoi_thanh_phu'), 0, 'the token makes scrolls pointless');
  const q = setup('duongchau'); A.town(q.S); assert.equal(I.count(q.p, 'thong_thien_lenh'), 0, 'no Kim Bính, no token'); assert.equal(I.count(q.p, 'hoi_thanh_phu'), 3, 'falls back to a stock of 3 scrolls');
  const r = setup('duongchau'); r.p.wallet.kimBinh = 100; A.cfg.jobs.tele = false; A.cfg.jobs.scroll = false; A.town(r.S); assert.equal(I.count(r.p, 'thong_thien_lenh') + I.count(r.p, 'hoi_thanh_phu'), 0, 'jobs off: buys nothing');
});
test('auto travel: arriving in a town other than Lạc Hà Thành (scroll) still does the town chores', () => {
  const { p, S } = setup('thanh_do'); p.teleport(G.Data.Maps.thanh_do.spawn); I.remove(p, I.findItem(p, 'hp_potion'), 80); p.wallet.luong = 9000; A.cfg.goal = 'farm'; A.cfg.farmMap = far;
  A.tick(0.1, S); assert.ok(I.count(p, 'hp_potion') >= 20, 'bought potions right where it stood'); assert.equal(S.mapId, 'thanh_do');
});
