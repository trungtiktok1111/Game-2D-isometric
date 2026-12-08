const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const B = G.Boss, E = G.Entities;
const mkctx = () => { G.Map.load('bacthaonguyen'); return { player: new E.Player({ name: 'Me', level: 40, tile: { x: 30, y: 30 } }), monsters: [], drops: [] }; };
test('spawn on boss map activates with full hp', () => {
  G.Map.load('bacthaonguyen'); B.spawn('bacthaonguyen');
  assert.equal(B.state.active, true); assert.equal(B.state.hp, G.Data.Boss.hp); assert.equal(B.state.maxHp, G.Data.Boss.hp); assert.equal(B.state.name, G.Data.Boss.name);
  assert.ok(B.entity && B.entity.isBoss);
});
test('spawn on map without boss stays inactive', () => { B.spawn('huongthuy'); assert.equal(B.state.active, false); assert.equal(B.entity, null); });
test('hit accumulates contributions and lowers hp', () => {
  B.spawn('bacthaonguyen'); B.hit('A', 100); B.hit('B', 50); B.hit('A', 25);
  assert.deepEqual(B.state.contributions, { A: 125, B: 50 }); assert.equal(B.state.hp, B.state.maxHp - 175);
});
test('kill fires bossKilled exactly once and deactivates', () => {
  B.spawn('bacthaonguyen'); let n = 0; const f = () => n++; G.Events.on('bossKilled', f);
  B.hit('A', B.state.maxHp); B.hit('A', 999); B.hit('B', 999); G.Events.off('bossKilled', f);
  assert.equal(n, 1); assert.equal(B.state.active, false);
});
test('boss respawns after 120s with full hp', () => {
  B.spawn('bacthaonguyen'); B.hit('A', B.state.maxHp); const ctx = mkctx();
  B.tick(100, ctx); assert.equal(B.state.active, false); B.tick(30, ctx); assert.equal(B.state.active, true); assert.equal(B.state.hp, B.state.maxHp); assert.deepEqual(B.state.contributions, {});
});
test('nearby bots chip at the boss', () => {
  const ctx = mkctx(); B.spawn('bacthaonguyen'); const t = B.entity.tile;
  ctx.bots = [new E.Bot({ name: 'Bot1', level: 30, faction: 'Tong', tile: { x: t.x - 2, y: t.y } })];
  for (let i = 0; i < 20; i++) B.tick(1, ctx);
  assert.ok(B.state.hp < B.state.maxHp); assert.ok(B.state.contributions.Bot1 > 0);
});
test('boss AoE hurts player standing close', () => {
  const ctx = mkctx(); B.spawn('bacthaonguyen'); const t = B.entity.tile; ctx.player.teleport({ x: t.x - 1, y: t.y }); const hp = ctx.player.hp;
  for (let i = 0; i < 10; i++) B.tick(1, ctx); assert.ok(ctx.player.hp < hp || G.Map.current.id === 'duongchau');
});
test('player damage counts as contribution via damage event', () => {
  const ctx = mkctx(); B.spawn('bacthaonguyen'); G.Events.emit('damage', { target: B.entity, amount: 321, hit: true, source: ctx.player });
  assert.equal(B.state.contributions.Me, 321);
});
test('reward scales with contribution and respects full bag via ground drops', () => {
  const ctx = mkctx(); B.spawn('bacthaonguyen'); B.state.contributions = { Me: B.state.maxHp * 0.3 };
  for (let i = 0; i < 36; i++) ctx.player.inventory[i] = { id: 'huyen_tinh', qty: 99 };
  const lu = ctx.player.wallet.luong; const r = B.reward(ctx.player, ctx);
  assert.ok(r.luong > 0); assert.equal(ctx.player.wallet.luong, lu + r.luong); assert.ok(ctx.drops.length >= 1);
  const none = B.reward(new E.Player({ name: 'Idle' }), ctx); assert.equal(none.luong, 0);
});
test('Combat.killMonster does not double-reward boss', () => {
  const ctx = mkctx(); B.spawn('bacthaonguyen'); const lu = ctx.player.wallet.luong; G.Combat.killMonster(ctx, B.entity); assert.equal(ctx.player.wallet.luong, lu);
});
