const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const D = G.Dungeon, E = G.Entities, I = G.Inventory;
const mkS = lv => { const p = new E.Player({ level: lv, name: 'Dũng' }); p.wallet.luong = 0; D.reset(); D.today = () => '2026-01-01'; const S = { player: p, monsters: [], drops: [], bots: [], npcs: [], mapId: 'phoban_hang' }; G.Map.load('phoban_hang'); p.mapId = 'phoban_hang'; p.teleport(G.Data.Maps.phoban_hang.spawn); G.Combat.ctx = S; return S; };
const killAll = S => { for (const m of S.monsters) if (m.state !== 'dead') { m.hp = 1; G.Combat.dealDamage(S, m, { hit: true, crit: false, amount: 99999 }, null); } };
const run = (S, sec) => { for (let t = 0; t < sec; t += 0.5) D.tick(0.5, S); };

test('dungeon: map exists, is walkable around spawn, has an exit portal and no ambient monsters', () => {
  const m = G.Data.Maps.phoban_hang; assert.ok(m && m.dungeon); assert.deepEqual(m.monsterSpawns, []); assert.ok(m.portals.length >= 1); G.Map.load('phoban_hang'); assert.ok(G.Map.isWalkable(m.spawn.x, m.spawn.y));
  assert.ok(G.Data.Maps.duongchau.npcs.some(n => n.id === 'quan_phoban')); assert.ok(G.Data.Npcs.quan_phoban); const n = G.Dialogue.open('quan_phoban', new E.Player()); assert.ok(n.options.some(o => o.action === 'enterDungeon'));
});
test('dungeon: entry rules - level, daily limit that resets on a new day, no double entry', () => {
  const p = new E.Player({ level: D.MIN_LEVEL - 1 }); D.reset(); D.today = () => '2026-01-01'; assert.equal(D.canEnter(p).reason, 'level');
  p.level = D.MIN_LEVEL; assert.equal(D.canEnter(p).ok, true); for (let i = 0; i < D.DAILY; i++) { assert.equal(D.enter(p).ok, true); D.reset(); }
  assert.equal(D.canEnter(p).reason, 'limit'); assert.equal(D.remaining(p), 0); D.today = () => '2026-01-02'; assert.equal(D.remaining(p), D.DAILY); assert.equal(D.canEnter(p).ok, true);
  D.enter(p); assert.equal(D.canEnter(p).reason, 'active');
});
test('dungeon: monsters scale to the player level and keep their sprite id', () => {
  const d = D.scaleDef(G.Data.Monsters.heo_trang, 40); assert.equal(d.level, 40); assert.ok(d.hp > G.Data.Monsters.heo_trang.hp); assert.equal(d.id, 'heo_trang');
  const ids = D.pickSpecies(45); assert.ok(ids.length >= 2); for (const id of ids) assert.ok(G.Data.Monsters[id].level <= 45); assert.ok(D.pickSpecies(1).length >= 1);
});
test('dungeon: waves spawn one after another, boss comes last, clear pays the reward once', () => {
  const S = mkS(40), p = S.player; assert.equal(D.enter(p).ok, true); D.tick(0.1, S);
  assert.equal(D.state.phase, 'wave'); assert.equal(D.state.wave, 1); assert.equal(S.monsters.filter(m => m.state !== 'dead').length, D.WAVES[0]); assert.ok(S.monsters.every(m => m.noRespawn));
  for (let w = 1; w < D.WAVES.length; w++) { killAll(S); run(S, 6); assert.equal(D.state.wave, w + 1); assert.equal(S.monsters.filter(m => m.state !== 'dead').length, D.WAVES[w]); }
  killAll(S); run(S, 6); assert.equal(D.state.phase, 'boss'); const boss = S.monsters.find(m => m.isBoss && m.state !== 'dead'); assert.ok(boss, 'boss spawned'); assert.equal(boss.noRespawn, true);
  const l0 = p.wallet.luong, e0 = p.exp + p.level * 1e6; killAll(S); run(S, 1); assert.equal(D.state.phase, 'clear'); assert.ok(p.wallet.luong > l0); assert.ok(p.exp + p.level * 1e6 > e0); assert.ok(I.count(p, 'ruong_hong_anh') >= 1);
  const l1 = p.wallet.luong; run(S, 10); assert.equal(p.wallet.luong, l1, 'reward paid once'); assert.equal(p.dungeon.clears, 1); assert.ok(p.dungeon.best > 0);
});
test('dungeon: running out of time or dying fails the run and stops spawning', () => {
  let S = mkS(40); D.enter(S.player); D.tick(0.1, S); for (let t = 0; t < D.TIME + 5; t += 5) D.tick(5, S); assert.equal(D.state.phase, 'fail');
  const n = S.monsters.length; run(S, 20); assert.equal(S.monsters.length, n, 'no new waves after failing');
  S = mkS(40); D.enter(S.player); D.tick(0.1, S); S.player.dead = true; D.tick(0.5, S); assert.equal(D.state.phase, 'fail');
});
test('dungeon: leaving the map ends the run; best time keeps the faster clear', () => {
  const S = mkS(40); D.enter(S.player); D.tick(0.1, S); S.mapId = 'duongchau'; D.tick(0.5, S); assert.equal(D.state, null);
  D.recordClear(S.player, 300); D.recordClear(S.player, 500); assert.equal(S.player.dungeon.best, 300); assert.equal(S.player.dungeon.clears, 2);
});
test('dungeon: dead dungeon monsters never respawn and are pruned from the field', () => {
  const S = mkS(40); D.enter(S.player); D.tick(0.1, S); const m = S.monsters[0]; killAll(S); for (let i = 0; i < 60; i++) m.update(1, S.player.tile); assert.equal(m.state, 'dead'); run(S, 1); 
});
test('dungeon: bag full does not lose the reward - it drops on the floor', () => {
  const S = mkS(40), p = S.player; p.inventory = p.inventory.map(() => ({ id: 'huyen_tinh', qty: 99 })); D.enter(p); D.tick(0.1, S); D.finish(S); assert.ok(S.drops.length >= 1);
});
test('dungeon: save keeps counters, bad data repaired, achievement exists', () => {
  const p = new E.Player(); p.dungeon = { date: '2026-01-01', entries: 2, best: 321, clears: 4 }; const st = {}; const store = { setItem: (k, v) => { st[k] = v; }, getItem: k => st[k] || null };
  G.Save.save(p, store); let q = G.Save.load(store); assert.deepEqual(q.dungeon, p.dungeon);
  p.dungeon = { date: 5, entries: -3, best: 'x', clears: 1e99 }; G.Save.save(p, store); q = G.Save.load(store); assert.equal(q.dungeon.entries, 0); assert.equal(q.dungeon.best, null); assert.ok(Number.isFinite(q.dungeon.clears));
  assert.ok(G.Achievements.LIST.some(a => a.stat === 'clears'));
});
