const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, Q = G.Quests, I = G.Inventory, D = G.Data, A = G.Auto;
const placesOf = k => Object.values(D.Maps).filter(m => m.place === k).map(m => m.id);
const lv = (n, sect) => Object.assign(new E.Player({ name: 'Kh' }), { level: n, sect: sect || null });
const visit = (p, map) => { G.Main = { state: { player: p } }; G.Events.emit('mapEntered', { map }); };
const visits = id => D.Quests[id].objectives.filter(o => o.type === 'visit').map(o => o.map).sort();

test('explore: one quest takes you to every thôn and huyện, one to every new city, and each sect has its mountain visit', () => {
  assert.deepEqual(visits('e_thon'), [...placesOf('thon'), ...placesOf('huyen')].sort()); assert.equal([...placesOf('thon'), ...placesOf('huyen')].length, 5);
  assert.deepEqual(visits('e_thanh'), placesOf('city').sort());
  for (const s of Object.keys(D.Sects)) { const m = Object.values(D.Maps).find(x => x.req && x.req.sect === s); assert.deepEqual(visits('e_son_' + s), [m.id], s); assert.equal(D.Quests['e_son_' + s].sect, s); }
});
test('explore: the city tour waits for the thôn/huyện tour; a sect visit shows only to that sect', () => {
  const p = lv(20); assert.equal(Q.status(p, 'e_thon'), 'available'); assert.equal(Q.status(p, 'e_thanh'), 'locked');
  assert.equal(Q.status(p, 'e_son_vodang'), 'locked', 'no sect'); p.sect = 'caibang'; assert.equal(Q.status(p, 'e_son_vodang'), 'locked'); assert.equal(Q.status(p, 'e_son_caibang'), 'available');
  assert.ok(!Q.offered(p, 'quan_su').includes('e_son_vodang') && Q.offered(p, 'quan_su').includes('e_son_caibang'));
  assert.equal(Q.accept(p, 'e_son_vodang').ok, false);
});
test('explore: walking into each thôn and huyện completes the tour and pays out Hồi Thành Phù; the city tour pays a Thông Thiên Lệnh', () => {
  const p = lv(20); assert.ok(Q.accept(p, 'e_thon').ok); for (const m of [...placesOf('thon'), ...placesOf('huyen')].slice(0, 4)) visit(p, m); assert.equal(Q.status(p, 'e_thon'), 'active');
  visit(p, [...placesOf('thon'), ...placesOf('huyen')][4]); assert.equal(Q.status(p, 'e_thon'), 'ready'); const lu = p.wallet.luong; assert.ok(Q.turnIn(p, 'e_thon').ok); assert.equal(I.count(p, 'hoi_thanh_phu'), 0, 'scrolls are bought, never handed out'); assert.ok(p.wallet.luong > lu);
  assert.equal(Q.status(p, 'e_thon'), 'done'); assert.equal(Q.status(p, 'e_thanh'), 'available');
  assert.ok(Q.accept(p, 'e_thanh').ok); for (const m of placesOf('city')) visit(p, m); assert.ok(Q.turnIn(p, 'e_thanh').ok); assert.equal(I.count(p, 'thong_thien_lenh'), 0, 'the token is bought, never handed out');
});
test('explore: the autopilot and the quest tracker both send you to the next unvisited place', () => {
  const p = lv(10, 'thieulam'); Q.accept(p, 'e_thon'); visit(p, [...placesOf('thon'), ...placesOf('huyen')][0]);
  const S = { player: p, mapId: 'duongchau', monsters: [], drops: [], npcs: [] }; G.Map.load('duongchau'); A.cfg = A.fresh(); A.reset(); A.S = S; A.cfg.goal = 'quests'; A.st.optCd = 1e9;
  I.add(p, 'hp_potion', 80); p.wallet.luong = 5000; const a = A.activity(S);
  assert.equal(a.kind, 'visit'); assert.ok([...placesOf('thon'), ...placesOf('huyen')].includes(a.map) && a.map !== [...placesOf('thon'), ...placesOf('huyen')][0], 'skips the place already seen');
  const t = G.Nav.questTarget(p, 'e_thon'); assert.equal(t.mapId, a.map);
});
const autoSetup = (goal, token) => { const p = lv(10); I.add(p, 'hp_potion', 80); I.add(p, 'mp_potion', 10); p.wallet.luong = 5000; p.quests.done.push('q01', 'q02', 'q03', 'q04'); if (token) I.add(p, 'thong_thien_lenh', 1);
  const S = { player: p, mapId: 'huongthuy', monsters: [], drops: [], npcs: [] }; G.Map.load('huongthuy'); A.cfg = A.fresh(); A.reset(); A.S = S; A.cfg.goal = goal; A.cfg.jobs.sect = false; A.st.optCd = 1e9; return { p, S }; };
test('explore: the autopilot goes to town to take an explore quest when it has the level to spare and a token', () => {
  const { p, S } = autoSetup('quests', true); const wait = Object.values(D.Quests).filter(q => !q.daily && !q.explore && Q.status(p, q.id) === 'available' && p.level < q.minLevel); assert.ok(wait.length, 'an earlier-listed quest is still out of range (regression: only the first unfinished quest was examined)');
  assert.deepEqual(A.activity(S), { kind: 'town', why: 'nhận nhiệm vụ' });
  A.town(S); assert.equal(Q.status(p, 'e_thon'), 'active', 'accepted in town');
});
test('explore: the autopilot only takes the tours when it can teleport (a Thông Thiên Lệnh): walking there would cross zones far above its level', () => {
  let { p, S } = autoSetup('quests', false); A.town(S); assert.equal(Q.status(p, 'e_thon'), 'available', 'no token: some places lie behind high-level monsters');
  assert.notEqual((A.activity(S) || {}).why, 'nhận nhiệm vụ');
  ({ p, S } = autoSetup('free', true)); assert.deepEqual(A.activity(S), { kind: 'town', why: 'nhận nhiệm vụ' }); A.town(S); assert.equal(Q.status(p, 'e_thon'), 'active');
});
