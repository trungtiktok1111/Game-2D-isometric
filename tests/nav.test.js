const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, D = G.Data, Q = G.Quests, Nav = G.Nav;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const mk = (lv, map = 'duongchau') => { const p = new E.Player({ tile: D.Maps[map].spawn }); p.level = lv; G.Map.load(map); p.mapId = map; return p; };
const world = (p, map = 'duongchau') => { const S = { player: p, mapId: map, monsters: [], npcs: [], bots: [] }; G.Main = { state: S }; return S; };

test('npcSpot finds the map and tile of an NPC', () => {
  const s = Nav.npcSpot('quan_su'); assert.equal(s.mapId, 'duongchau'); assert.deepEqual(s.tile, { x: 23, y: 25 }); assert.equal(Nav.npcSpot('khong_co'), null);
});
test('quest not yet accepted or ready to hand in -> the quest giver NPC', () => {
  const p = mk(1); world(p);
  let t = Nav.questTarget(p, 'q01'); assert.equal(t.npcId, 'quan_su'); assert.equal(t.mapId, 'duongchau');
  Q.accept(p, 'q01'); for (let i = 0; i < 6; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.heo_trang, 1, 1), exp: 1 });
  assert.equal(Q.status(p, 'q01'), 'ready'); t = Nav.questTarget(p, 'q01'); assert.equal(t.npcId, 'quan_su');
});
test('active kill quest -> the map and the spawn area of that monster', () => {
  const p = mk(1); world(p); Q.accept(p, 'q01');
  const t = Nav.questTarget(p, 'q01'); assert.equal(t.mapId, 'huongthuy'); assert.ok(!t.npcId);
  const sp = D.Maps.huongthuy.monsterSpawns.find(s => s.monster === 'heo_trang'); assert.deepEqual(t.tile, { x: sp.x, y: sp.y }); assert.match(t.label, /Heo Trắng/);
});
test('active visit / boss / sect / collect / level objectives each get a sensible place', () => {
  const p = mk(60); world(p);
  p.quests.done.push('q01', 'q02', 'q03', 'q04', 'q05', 'q06', 'q07', 'q08');
  Q.accept(p, 'q09'); assert.equal(Nav.questTarget(p, 'q09').mapId, 'thanhthanh');
  const p2 = mk(40); world(p2); p2.quests.done.push('q01', 'q02', 'q03', 'q04', 'q05', 'q06'); Q.accept(p2, 'q07');
  const bm = Object.values(D.Maps).find(m => m.boss === 'hac_phong'); const tb = Nav.questTarget(p2, 'q07'); assert.equal(tb.mapId, bm.id); assert.deepEqual(tb.tile, bm.bossSpawn);
  const p3 = mk(12); world(p3); p3.quests.done.push('q01', 'q02', 'q03'); Q.accept(p3, 'q04'); assert.equal(Nav.questTarget(p3, 'q04').npcId, 'chuong_mon');
  const p4 = mk(12); world(p4); p4.quests.done.push('q01', 'q02'); Q.accept(p4, 'q03'); for (let i = 0; i < 8; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.gau_meo, 1, 1), exp: 1 });
  const tc = Nav.questTarget(p4, 'q03'); assert.ok(D.Maps[tc.mapId].monsterSpawns.some(s => s.monster === 'gau_meo'), 'collect -> where the dropper lives');
});
test('special lines: no quest -> Quan Su; newbie milestone ready -> Le Quan, not ready -> a map to level on', () => {
  const p = mk(5); world(p);
  assert.equal(Nav.questTarget(p, '_none').npcId, 'quan_su');
  assert.equal(Nav.questTarget(p, '_newbie').mapId !== undefined, true);
  p.level = 10; const t = Nav.questTarget(p, '_newbie'); assert.equal(t.npcId, 'le_quan'); assert.equal(t.mapId, 'duongchau');
});

// mô phỏng vòng lặp chính: đi bộ + chạm cổng thì chuyển bản đồ
function run(S, secs, dt = 0.1) {
  const p = S.player; let t = 0;
  while (t < secs) {
    t += dt; Nav.tick(dt, S); p.step(dt);
    for (const pt of G.Map.current.portals || []) if (cheb(p.tile, pt) <= 1 && !S._cd) { S._cd = 3; const to = D.Maps[pt.to]; G.Map.load(pt.to); S.mapId = pt.to; p.mapId = pt.to; p.teleport({ x: pt.toX, y: pt.toY }); p.path = []; G.Events.emit('mapEntered', { map: pt.to }); break; }
    if (S._cd) S._cd -= dt;
    if (!Nav.cur) break;
  }
  return t;
}
test('walk across maps through portals to the monster area of an active quest', () => {
  const p = mk(1); const S = world(p); Q.accept(p, 'q01'); let arrived = null; Nav.host = { say() {}, openNpc() {} };
  const off = G.Events.on('navArrived', e => { arrived = e; });
  const r = Nav.goQuest(S, 'q01'); assert.equal(r.ok, true); assert.ok(Nav.cur);
  run(S, 120); assert.equal(Nav.cur, null, 'navigation finished'); assert.equal(S.mapId, 'huongthuy'); assert.ok(arrived && arrived.mapId === 'huongthuy');
  const sp = D.Maps.huongthuy.monsterSpawns.find(s => s.monster === 'heo_trang'); assert.ok(cheb(p.tile, sp) <= 2, 'stands at the hunting spot');
});
test('walk to an NPC in the same map opens the dialogue on arrival', () => {
  const p = mk(1); const S = world(p); let opened = null; Nav.host = { say() {}, openNpc: id => { opened = id; } };
  p.teleport({ x: 40, y: 40 }); p.tile = { x: 40, y: 40 };
  assert.equal(Nav.goQuest(S, 'q01').ok, true); run(S, 60); assert.equal(opened, 'quan_su'); assert.equal(Nav.cur, null);
});
test('from another map the route back to the town goes through the portals', () => {
  const p = mk(1, 'huongthuy'); const S = world(p, 'huongthuy'); let opened = null; Nav.host = { say() {}, openNpc: id => { opened = id; } };
  assert.equal(Nav.goQuest(S, 'q01').ok, true); run(S, 120); assert.equal(S.mapId, 'duongchau'); assert.equal(opened, 'quan_su');
});
test('user input cancels the walk; goTo refuses when dead or inside a dungeon', () => {
  const p = mk(1); const S = world(p); Nav.host = { say() {}, openNpc() {} };
  assert.equal(Nav.goQuest(S, 'q01').ok, true); Nav.cancel('user'); assert.equal(Nav.cur, null);
  p.dead = true; assert.equal(Nav.goQuest(S, 'q01').reason, 'dead'); p.dead = false;
  const dm = Object.values(D.Maps).find(m => m.dungeon); const p2 = mk(20, dm.id); const S2 = world(p2, dm.id); assert.equal(Nav.goQuest(S2, 'q01').reason, 'dungeon');
});
test('goTo a tile that follows a moving target keeps re-pathing', () => {
  const p = mk(1); const S = world(p); let opened = null; Nav.host = { say() {}, openNpc: id => { opened = id; } };
  const tgt = { x: 30, y: 30 }; assert.equal(Nav.goTo(S, { mapId: 'duongchau', tile: () => tgt, reach: 1, label: 'đồng đội' }).ok, true);
  for (let i = 0; i < 5; i++) { Nav.tick(0.1, S); p.step(0.1); } assert.ok(Nav.cur, "still walking"); tgt.x = 20; tgt.y = 22;
  run(S, 60); assert.equal(Nav.cur, null); assert.ok(cheb(p.tile, { x: 20, y: 22 }) <= 1);
});
test('navigation pauses the autopilot and auto-combat while it walks', () => {
  const p = mk(1); const S = world(p); Nav.host = { say() {}, openNpc() {} }; G.Auto.cfg.on = true; G.Auto.st.pause = 0; G.Combat.state.auto = true;
  Nav.goQuest(S, 'q01'); Nav.tick(0.1, S); assert.ok(G.Auto.st.pause > 0); assert.equal(G.Combat.state.auto, false); G.Auto.cfg.on = false; Nav.cancel();
});
