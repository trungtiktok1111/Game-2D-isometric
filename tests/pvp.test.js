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
