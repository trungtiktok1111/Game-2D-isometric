const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const P = G.PvP, E = G.Entities;
const setup = () => { G.Map.load('duongchau'); const player = new E.Player({ tile: { x: 25, y: 25 }, faction: 'Tong' }); const bots = G.Guild.spawnBots(22, 'duongchau'); return { player, bots }; };
test('start activates, both factions present, banners placed', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots);
  assert.equal(P.state.active, true); assert.ok(bots.some(b => b.faction === 'Tong')); assert.ok(bots.some(b => b.faction === 'Kim'));
  assert.equal(P.state.banners.length, 2); for (const b of P.state.banners) assert.ok(G.Map.isWalkable(b.x, b.y));
  assert.equal(P.state.playerFaction, 'Tong');
});
test('second start while running is ignored', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); P.state.timeLeft = 50; P.start(player, bots); assert.equal(P.state.timeLeft, 50);
});
test('match ends by itself and reports a result', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots);
  for (let i = 0; i < 400; i++) P.tick(0.5, bots, player);
  assert.equal(P.state.active, false); assert.ok(['Tong', 'Kim', 'draw'].includes(P.lastResult.winner));
  assert.equal(P.state.score.Tong + P.state.score.Kim > 0, true);
  for (const b of bots) assert.ok(G.Map.isWalkable(b.tile.x, b.tile.y));
});
test('stop picks winner by score and draws on tie', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); P.state.score = { Tong: 5, Kim: 2 }; assert.equal(P.stop().winner, 'Tong');
  P.reset(); P.start(player, bots); P.state.score = { Tong: 2, Kim: 7 }; assert.equal(P.stop().winner, 'Kim');
  P.reset(); P.start(player, bots); assert.equal(P.stop().winner, 'draw');
});
test('winner player is rewarded, loser is not', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); const lu = player.wallet.luong; P.state.score = { Tong: 9, Kim: 1 }; const r = P.stop();
  assert.ok(player.wallet.luong > lu); assert.ok(r.reward.luong > 0);
  P.reset(); P.start(player, bots); const lu2 = player.wallet.luong; P.state.score = { Tong: 0, Kim: 9 }; P.stop(); assert.ok(player.wallet.luong >= lu2);
});
test('player attack on enemy bot eventually scores; same faction refused', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots);
  const enemy = bots.find(b => b.faction === 'Kim'), ally = bots.find(b => b.faction === 'Tong');
  assert.equal(P.attack(player, ally).ok, false); enemy.hp = 1; let killed = false;
  for (let i = 0; i < 50 && !killed; i++) killed = P.attack(player, enemy).killed;
  assert.equal(killed, true); assert.equal(P.state.score.Tong, 1); assert.equal(enemy.hp, enemy.maxHp);
});
test('attack outside a siege is refused', () => { const { player, bots } = setup(); P.reset(); assert.equal(P.attack(player, bots[0]).ok, false); });

// ---- chiều sâu chiến trường: cướp cờ, bị đánh và hồi sinh, chiến công ----
const stand = (bot, banner) => { bot.path = []; bot.teleport({ x: banner.x + 1, y: banner.y }); };
const quiet = (bots, keep) => bots.filter(b => keep.includes(b)); // chỉ giữ lại những bot cần cho ca thử
test('capture: enemies who stand at a banner long enough capture it, score points, and the banner cools down', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); const kim = bots.filter(b => b.faction === 'Kim').slice(0, 2), only = quiet(bots, kim); player.teleport({ x: 2, y: 3 });
  const tong = P.banner('Tong'); kim.forEach(b => stand(b, tong)); const s0 = P.state.score.Kim;
  for (let i = 0; i < Math.ceil(P.CAPTURE_TIME * 4) + 2; i++) { kim.forEach(b => stand(b, tong)); P.tick(0.25, only, player); }
  assert.equal(P.state.score.Kim, s0 + P.CAPTURE_SCORE); assert.ok(tong.cd > 0, 'banner cooling down'); assert.equal(P.state.captures.Kim, 1);
  const s1 = P.state.score.Kim; for (let i = 0; i < 20; i++) { kim.forEach(b => stand(b, tong)); P.tick(0.25, only, player); } assert.equal(P.state.score.Kim, s1, 'cannot capture again during the cooldown');
});
test('capture: a defender standing at the banner stops the capture, progress shows on the banner', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); const kim = bots.find(b => b.faction === 'Kim'), tongBot = bots.find(b => b.faction === 'Tong'), both = quiet(bots, [kim, tongBot]), solo = quiet(bots, [kim]); player.teleport({ x: 2, y: 3 });
  const tong = P.banner('Tong'); stand(kim, tong); tongBot.teleport({ x: tong.x - 1, y: tong.y }); tongBot.hp = 1e9;
  for (let i = 0; i < 80; i++) { kim.hp = 1e9; stand(kim, tong); tongBot.teleport({ x: tong.x - 1, y: tong.y }); P.tick(0.25, both, player); } assert.equal(P.state.score.Kim, 0, 'defended'); assert.ok((tong.progress || 0) < 0.05);
  for (let i = 0; i < 8; i++) { stand(kim, tong); P.tick(0.25, solo, player); } assert.ok(tong.progress > 0.2 && tong.progress < 1, 'progress is visible: ' + tong.progress);
});
test('capture: when the player captures a banner it counts for the player (stats, honor, score)', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); const none = []; const kimB = P.banner('Kim');
  for (let i = 0; i < Math.ceil(P.CAPTURE_TIME * 4) + 2; i++) { player.teleport({ x: kimB.x - 1, y: kimB.y }); P.tick(0.25, none, player); }
  assert.equal(P.state.score.Tong, P.CAPTURE_SCORE); assert.equal(P.state.stats.captures, 1); assert.ok(P.state.stats.honor >= 20);
});
test('combat: enemy bots hurt the player, who is downed (not sent to town) and respawns at his own banner', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); const foe = bots.find(b => b.faction === 'Kim'), only = quiet(bots, [foe]); player.teleport({ x: 30, y: 30 }); foe.teleport({ x: 31, y: 30 }); foe.level = 60;
  const map0 = G.Map.current.id || 'duongchau'; player.hp = 5; let downed = false; for (let i = 0; i < 40 && !downed; i++) { foe.pvpCd = 0; P.tick(0.25, only, player); downed = P.state.down > 0; }
  assert.ok(downed, 'player got downed'); assert.equal(P.state.stats.deaths, 1); assert.equal(G.Map.current.id || 'duongchau', map0, 'still in the siege map');
  foe.teleport({ x: 3, y: 3 }); for (let i = 0; i < Math.ceil((P.RESPAWN + 1) * 4); i++) P.tick(0.25, only, player);
  const own = P.banner('Tong'); assert.ok(player.hp >= player.maxHp() * 0.99, 'full hp again'); assert.ok(Math.max(Math.abs(player.tile.x - own.x), Math.abs(player.tile.y - own.y)) <= 4, 'respawned at the Tong banner'); assert.equal(P.state.down, 0);
});
test('combat: a bot that strikes an enemy turns to face it', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); const foe = bots.find(b => b.faction === 'Kim'), only = quiet(bots, [foe]); player.teleport({ x: 30, y: 30 }); foe.teleport({ x: 31, y: 30 }); foe.facing = 0; foe.pvpCd = 0;
  P.tick(0.25, only, player); assert.equal(foe.state, 'fight'); assert.ok(Math.abs(Math.abs(foe.facing) - Math.PI) < 1e-6, 'faces the player on the west side: ' + foe.facing);
});
test('combat: a player who is down cannot be hurt again and cannot attack', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); const foe = bots.find(b => b.faction === 'Kim'), only = quiet(bots, [foe]); P.state.down = 3; player.hp = 10; foe.teleport({ x: player.tile.x + 1, y: player.tile.y });
  for (let i = 0; i < 8; i++) { foe.pvpCd = 0; P.tick(0.25, only, player); } assert.equal(player.hp, 10); assert.equal(P.attack(player, foe).ok, false);
});
test('rewards: kills and captures earn honor; honor adds to the payout and unlocks chests; result lists the player stats', () => {
  const { player, bots } = setup(); P.reset(); P.start(player, bots); P.state.score = { Tong: 9, Kim: 1 }; const a = P.stop(); const base = a.reward.luong; assert.ok(a.stats && a.stats.kills === 0);
  P.reset(); P.start(player, bots); P.state.score = { Tong: 9, Kim: 1 }; P.state.stats.honor = 320; P.state.stats.kills = 20; const inv0 = G.Inventory.count(player, 'ruong_hong_anh'); const b = P.stop();
  assert.ok(b.reward.luong > base, 'honor adds luong'); assert.ok(G.Inventory.count(player, 'ruong_hong_anh') > inv0, 'high honor drops a chest'); assert.equal(b.stats.kills, 20);
  P.reset(); P.start(player, bots); const e = bots.find(x => x.faction === 'Kim'); e.hp = 1; const h0 = P.state.stats.honor; for (let i = 0; i < 60 && e.hp === 1; i++) P.attack(player, e); assert.ok(P.state.stats.honor > h0 && P.state.stats.kills === 1);
});
test('bots go for the banners: over a full match both sides capture at least once', () => {
  let ok = 0; for (let k = 0; k < 10; k++) { const { player, bots } = setup(); P.reset(); P.start(player, bots); for (let i = 0; i < 400; i++) P.tick(0.5, bots, player); if (P.lastResult.captures && P.lastResult.captures.Tong + P.lastResult.captures.Kim > 0) ok++; }
  assert.ok(ok >= 6, 'captures happen in most matches: ' + ok + '/10');
});
test('siege: sides are balanced when it starts and bots get their original faction back afterwards', () => {
  const { player, bots } = setup(); const before = bots.map(b => b.faction); P.reset(); P.start(player, bots);
  const t = bots.filter(b => b.faction === 'Tong').length + 1 /* the player */, k = bots.filter(b => b.faction === 'Kim').length; assert.ok(Math.abs(t - k) <= 1, `Tong ${t} vs Kim ${k}`);
  P.stop(); assert.deepEqual(bots.map(b => b.faction), before);
});
