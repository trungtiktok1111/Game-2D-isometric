const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const P = G.PvP, E = G.Entities, M = G.Data.Maps.chientruong;
const fake = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; }, _m: m }; };
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const begin = (faction = 'Tong') => { G.Map.load('chientruong'); const player = new E.Player({ name: 'Me', level: 40, faction, tile: M.spawn }); const bots = G.Guild.spawnBots(22, 'chientruong'); P.reset(); P.start(player, bots); return { player, bots, ctx: { player, bots, monsters: [], drops: [] } }; };

test('battleground: Tống–Kim has its own open map - not a safe town, no monsters or NPCs, with a way back to Lạc Hà Thành', () => {
  assert.ok(M, 'map chientruong exists'); assert.equal(M.battleground, true); assert.equal(M.safe, false, 'skills must work here (they are disabled in towns)');
  assert.deepEqual(M.monsterSpawns, []); assert.deepEqual(M.npcs, []); assert.ok(M.portals.some(p => p.to === 'duongchau'));
  assert.equal(G.Data.Maps.duongchau.safe, true); assert.ok(!G.Data.Maps.duongchau.battleground);
});
test('battleground: both banners and every bot stand on walkable ground, and the two camps are connected', () => {
  const { bots } = begin(); const [a, b] = P.state.banners; assert.ok(G.Map.isWalkable(a.x, a.y) && G.Map.isWalkable(b.x, b.y));
  assert.ok(Math.abs(a.x - b.x) >= 20, 'the camps are far apart'); assert.ok(G.Map.findPath(a, b).length > 0, 'a path from camp to camp');
  for (const x of bots) assert.ok(G.Map.isWalkable(x.tile.x, x.tile.y), x.name + ' placed on walkable ground');
});
test('battleground: the player starts beside his own banner (Tống west, Kim east)', () => {
  for (const f of ['Tong', 'Kim']) { const { player } = begin(f); assert.ok(cheb(player.tile, P.banner(f)) <= 4, f + ' player starts at his camp: ' + JSON.stringify(player.tile)); assert.equal(player.hp > 0, true); }
});
test('battleground: a hit on an enemy bot counts in the siege (kill -> score, honor, bot revives at its camp); allies and out-of-siege hits do nothing', () => {
  const { player, bots, ctx } = begin(); const foe = bots.find(b => b.faction !== player.faction), ally = bots.find(b => b.faction === player.faction);
  const hit = amount => ({ hit: true, crit: false, amount });
  const hp0 = foe.hp; G.Combat.dealDamage(ctx, foe, hit(10), null); assert.equal(foe.hp, hp0 - 10, 'damage lands on the enemy bot');
  const a0 = ally.hp; G.Combat.dealDamage(ctx, ally, hit(10), null); assert.equal(ally.hp, a0, 'no friendly fire');
  G.Combat.dealDamage(ctx, foe, hit(1e6), null); assert.equal(P.state.score[player.faction], 1, 'kill scores'); assert.equal(P.state.stats.kills, 1); assert.equal(P.state.stats.honor, 5); assert.equal(foe.hp, foe.maxHp, 'revived');
  P.stop(); const f2 = bots.find(b => b.faction !== player.faction); const h2 = f2.hp; G.Combat.dealDamage(ctx, f2, hit(5), null); assert.equal(f2.hp, h2, 'no effect after the siege');
});
test('battleground: a skill cast at an enemy bot in range damages it (skills work outside towns)', () => {
  const { player, bots, ctx } = begin(); const foe = bots.find(b => b.faction !== player.faction); foe.teleport({ x: player.tile.x + 1, y: player.tile.y });
  const id = Object.keys(G.Data.Skills).find(k => G.Data.Skills[k].weapon !== 'chung' && !G.Data.Skills[k].aoe && G.Data.Skills[k].range >= 1); player.learnedSkills[id] = 1; player.skillBar[0] = id; player.mp = player.maxMp();
  foe.hp = foe.maxHp = 1e6; const r = G.Skills.use(player, 0, foe, ctx); assert.ok(r.ok, 'cast ok: ' + JSON.stringify(r));
  if (r.hit) assert.ok(foe.hp < 1e6, 'the bot lost hp');
});
test('battleground: pickFoe picks the nearest living enemy in range, never an ally', () => {
  const { player, bots } = begin(); const foes = bots.filter(b => b.faction !== player.faction), allies = bots.filter(b => b.faction === player.faction);
  for (const b of bots) b.teleport({ x: 3, y: 3 }); foes[0].teleport({ x: player.tile.x + 5, y: player.tile.y }); foes[1].teleport({ x: player.tile.x + 2, y: player.tile.y }); allies[0].teleport({ x: player.tile.x + 1, y: player.tile.y });
  assert.equal(P.pickFoe(player, bots, 8), foes[1]); foes[1].hp = 0; assert.equal(P.pickFoe(player, bots, 8), foes[0]); assert.equal(P.pickFoe(player, bots, 3), null, 'out of range');
});
test('battleground: leaving mid-match forfeits - the other side wins and the reward is the loser reward', () => {
  const { player } = begin('Tong'); P.state.score.Tong = 5; P.state.score.Kim = 1; const r = P.stop(true);
  assert.equal(r.winner, 'Kim', 'forfeit loses even when ahead'); assert.equal(P.state.active, false);
  const { player: q } = begin('Tong'); P.state.score.Tong = 5; assert.equal(P.stop().winner, 'Tong', 'staying to the end still wins on points');
});
test('battleground: a save made inside the battleground comes back in Lạc Hà Thành, and Auto never picks it as a farm map', () => {
  const p = new E.Player({ name: 'Me', level: 40 }); p.mapId = 'chientruong'; p.tile = { x: 30, y: 20 }; const st = fake(); G.Save.save(p, st); const q = G.Save.load(st);
  assert.equal(q.mapId, 'duongchau'); assert.deepEqual(q.tile, G.Data.Maps.duongchau.spawn);
  assert.notEqual(G.Auto.sanitize({ farmMap: 'chientruong' }).farmMap, 'chientruong');
});
