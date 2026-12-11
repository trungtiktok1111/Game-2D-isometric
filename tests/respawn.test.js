// Thời gian hồi sinh: quái thường giống nhau ở mọi cấp và nhanh; trùm hồi chậm và mỗi lần xuất hiện ở chỗ ngẫu nhiên.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), D = G.Data, B = G.Boss, E = G.Entities, Bal = G.Balance;
const mon = id => new E.Monster(D.Monsters[id], 10, 10);
const bossMaps = () => Object.values(D.Maps).filter(m => m.boss && m.bossSpawn);
const fresh = () => { B.spawn('huongthuy'); B.forgetAll(); };
test('respawn: every normal monster comes back after the same time, whatever its level', () => {
  const times = new Set(); for (const m of Object.values(D.Monsters)) { const e = new E.Monster(m, 10, 10); e.takeDamage(1e12); assert.equal(e.state, 'dead'); times.add(e.respawnIn); }
  assert.equal(times.size, 1, 'one respawn time for all ' + [...times]); assert.equal([...times][0], Bal.RESPAWN_MOB);
});
test('respawn: a dead normal monster is back at full health on its spawn tile after RESPAWN_MOB seconds', () => {
  const e = mon('soi_xam'); e.takeDamage(1e9); e.update(Bal.RESPAWN_MOB - 1, null); assert.equal(e.state, 'dead'); e.update(2, null); assert.notEqual(e.state, 'dead'); assert.equal(e.hp, e.maxHp);
});
test('respawn: normal monsters are quick (≤ 20 s) and bosses are slow (≥ 10 times longer)', () => {
  assert.ok(Bal.RESPAWN_MOB <= 20, 'mob ' + Bal.RESPAWN_MOB); assert.ok(Bal.RESPAWN_BOSS >= Bal.RESPAWN_MOB * 10, 'boss ' + Bal.RESPAWN_BOSS);
});
test('respawn: every boss waits the same RESPAWN_BOSS seconds, whatever its level', () => {
  for (const m of bossMaps()) { fresh(); G.Map.load(m.id); B.spawn(m.id, true); B.hit('Me', B.state.maxHp * 2); assert.equal(B.state.active, false); const left = B.entity.respawnIn; assert.equal(left, Bal.RESPAWN_BOSS, m.boss); }
});
test('respawn: a killed boss stays dead for the full wait, and re-entering the map does not bring it back early', () => {
  fresh(); G.Map.load('bacthaonguyen'); B.spawn('bacthaonguyen', true); B.hit('Me', B.state.maxHp * 2); let n = 0; const f = () => n++; G.Events.on('bossKilled', f);
  B.tick(Bal.RESPAWN_BOSS * 0.5, { player: null, bots: [] }); B.spawn('huongthuy', true); B.tick(Bal.RESPAWN_BOSS * 0.25, { player: null, bots: [] });
  B.spawn('bacthaonguyen', true); assert.equal(B.state.active, false, 'still dead on re-entry'); assert.equal(B.entity.state, 'dead');
  B.tick(5, { player: null, bots: [] }); assert.equal(n, 0, 'no second kill event / reward for a corpse'); B.tick(Bal.RESPAWN_BOSS * 0.25 + 1, { player: null, bots: [] });
  assert.equal(B.state.active, true, 'alive after the full wait'); assert.equal(B.entity.hp, B.entity.maxHp); G.Events.off && G.Events.off('bossKilled', f);
});
test('respawn: a boss that comes back appears at a random reachable spot outside the safe zone and away from the gate', () => {
  const seen = new Set();
  for (let i = 0; i < 14; i++) {
    fresh(); G.Map.load('bacthaonguyen'); B.spawn('bacthaonguyen', true); B.hit('Me', B.state.maxHp * 2); B.tick(Bal.RESPAWN_BOSS + 1, { player: null, bots: [] });
    const e = B.entity, t = e.tile, m = D.Maps.bacthaonguyen; assert.equal(e.state === 'dead', false); seen.add(t.x + ',' + t.y);
    assert.ok(G.Map.isWalkable(t.x, t.y), 'walkable ' + t.x + ',' + t.y); assert.ok(!G.Map.safeAt(t), 'not in a safe zone');
    assert.ok(G.Map.findPath(m.spawn, t).length > 1, 'reachable from the arrival point'); for (const pt of m.portals || []) assert.ok(Math.hypot(pt.x - t.x, pt.y - t.y) >= 8, 'not camping a gate');
    assert.deepEqual({ x: e.spawn.x, y: e.spawn.y }, { x: t.x, y: t.y }, 'its leash follows the new spot');
  }
  assert.ok(seen.size >= 6, 'positions vary: ' + seen.size);
});
test('respawn: the first spawn when you enter a boss map is also random, and the boss map announces where it is', () => {
  const seen = new Set(), said = []; const old = G.Chat && G.Chat.system; if (G.Chat) G.Chat.system = t => said.push(t);
  for (let i = 0; i < 10; i++) { fresh(); G.Map.load('thanhthanh'); B.spawn('thanhthanh', true); seen.add(B.entity.tile.x + ',' + B.entity.tile.y); }
  if (G.Chat) G.Chat.system = old; assert.ok(seen.size >= 5, 'varied: ' + seen.size); assert.ok(said.some(t => /phía/.test(t)), 'tells the direction: ' + said[0]);
});
test('respawn: without the restore flag (dungeon / debug) the boss still stands on its fixed bossSpawn', () => {
  G.Map.load('bacthaonguyen'); B.spawn('bacthaonguyen'); assert.deepEqual({ x: B.entity.tile.x, y: B.entity.tile.y }, D.Maps.bacthaonguyen.bossSpawn);
});
test('respawn: quest navigation points at where the boss really is, not at its old fixed spot', () => {
  fresh(); G.Map.load('bacthaonguyen'); B.spawn('bacthaonguyen', true); const p = new E.Player({ name: 'Me', level: 40 }); p.quests.done = ['q01', 'q02', 'q03', 'q04', 'q05', 'q06']; p.mapId = 'bacthaonguyen';
  assert.ok(G.Quests.accept(p, 'q07').ok !== false); const t = G.Nav.questTarget(p, 'q07'); assert.equal(t.mapId, 'bacthaonguyen'); assert.deepEqual({ x: t.tile.x, y: t.tile.y }, { x: B.entity.tile.x, y: B.entity.tile.y });
});
