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
test('boss respawns after RESPAWN_BOSS seconds with full hp', () => {
  B.spawn('bacthaonguyen'); B.hit('A', B.state.maxHp); const ctx = mkctx();
  B.tick(B.RESPAWN - 20, ctx); assert.equal(B.state.active, false); B.tick(30, ctx); assert.equal(B.state.active, true); assert.equal(B.state.hp, B.state.maxHp); assert.deepEqual(B.state.contributions, {});
});
test('nearby bots chip at the boss', () => {
  const ctx = mkctx(); B.spawn('bacthaonguyen'); const t = B.entity.tile;
  ctx.bots = [new E.Bot({ name: 'Bot1', level: 30, faction: 'Tong', tile: { x: t.x - 2, y: t.y } })];
  for (let i = 0; i < 20; i++) B.tick(1, ctx);
  assert.ok(B.state.hp < B.state.maxHp); assert.ok(B.state.contributions.Bot1 > 0);
});
test('bots hitting the boss turn to face it (from every side), instead of keeping their old heading', () => {
  const ang = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, 3], [0, -3], [2, 2]]) {
    const ctx = mkctx(); B.spawn('bacthaonguyen'); const t = B.entity.tile, bot = new E.Bot({ name: 'Bot1', level: 30, faction: 'Tong', tile: { x: t.x + dx, y: t.y + dy } }); bot.facing = 2.2 + dx; ctx.bots = [bot];
    B.tick(1.1, ctx); assert.equal(bot.state, 'fight'); assert.ok(ang(bot.facing, Math.atan2(-dy, -dx)) < 1e-6, `bot at (${dx},${dy}) faces the boss: ${bot.facing.toFixed(2)}`);
  }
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

// ---- boss giữ máu khi người chơi chết / rời map; bot đến đánh cùng thật ----
const Gd = G.Guild;
const fresh = () => { B.spawn('huongthuy'); B.forgetAll(); }; // quên mọi trận trước
const warm = () => { fresh(); G.Map.load('bacthaonguyen'); B.spawn('bacthaonguyen', true); return B.entity; };
test('boss: health and contributions survive the player dying and coming back', () => {
  warm(); B.hit('Me', B.state.maxHp * 0.4); const hp = B.entity.hp; assert.ok(Math.abs(hp / B.state.maxHp - 0.6) < 0.01);
  B.spawn('bacthaonguyen', true); // người chơi chết, tải lại bản đồ
  assert.ok(Math.abs(B.entity.hp / B.entity.maxHp - 0.6) < 0.02, 'still about 60%: ' + B.entity.hp / B.entity.maxHp); assert.ok(B.state.contributions.Me > 0, 'contribution kept');
});
test('boss: slowly heals while you are away and forgets the fight after ten minutes', () => {
  warm(); B.hit('Me', B.state.maxHp * 0.5); const hp0 = B.entity.hp; B.spawn('huongthuy', true); for (let i = 0; i < 60; i++) B.tick(1, { player: null, bots: [] }); // rời map 60s
  B.spawn('bacthaonguyen', true); const hp1 = B.entity.hp; assert.ok(hp1 > hp0, 'regenerated a bit'); assert.ok(hp1 < B.entity.maxHp * 0.6, 'but nowhere near full');
  B.hit('Me', B.entity.maxHp * 0.3); B.spawn('huongthuy', true); for (let i = 0; i < B.FORGET + 5; i++) B.tick(1, { player: null, bots: [] });
  B.spawn('bacthaonguyen', true); assert.equal(B.entity.hp, B.entity.maxHp, 'full again after the window'); assert.deepEqual(B.state.contributions, {});
});
test('boss: a killed boss is not remembered, and each boss keeps its own state', () => {
  warm(); B.hit('Me', B.state.maxHp * 2); assert.equal(B.entity.state, 'dead'); B.spawn('bacthaonguyen', true); assert.equal(B.entity.state, 'dead', 'a kill is not forgotten: it stays dead until its respawn time'); B.tick(B.RESPAWN + 1, { player: null, bots: [] }); assert.equal(B.entity.hp, B.entity.maxHp, 'fresh after it respawns');
  fresh(); B.spawn('bacthaonguyen', true); B.hit('Me', B.state.maxHp * 0.3); B.spawn('thanhthanh', true); assert.equal(B.entity.hp, B.entity.maxHp, 'other boss untouched'); B.hit('Me', B.state.maxHp * 0.5);
  B.spawn('bacthaonguyen', true); assert.ok(Math.abs(B.entity.hp / B.entity.maxHp - 0.7) < 0.02); B.spawn('thanhthanh', true); assert.ok(Math.abs(B.entity.hp / B.entity.maxHp - 0.5) < 0.02);
});
test('boss: without the restore flag spawn still starts full (dungeon / debug callers)', () => { warm(); B.hit('Me', B.state.maxHp * 0.5); B.spawn('bacthaonguyen'); assert.equal(B.entity.hp, B.entity.maxHp); });
test('boss: your party bots walk over and fight it when you are at the boss, and stay home when you are far away', () => {
  const e = warm(); e.teleport(G.Data.Maps.bacthaonguyen.bossSpawn); e.spawn = { x: e.tile.x, y: e.tile.y }; /* trùm về chỗ cố định cho bài đo khoảng cách */ const bots = Gd.spawnBots(22, 'bacthaonguyen'); const p = new E.Player({ name: 'Me', level: 40, guild: bots.find(b => b.guild).guild, tile: { x: e.tile.x - 6, y: e.tile.y } });
  bots.forEach((b, i) => b.teleport({ x: e.tile.x - 16 - (i % 5), y: e.tile.y - 2 + (i % 5) })); const crew = Gd.party(p, bots).slice(0, 4);
  const ctx = { player: p, bots, monsters: [], drops: [] };
  for (let i = 0; i < 400; i++) { B.tick(0.1, ctx); for (const b of bots) b.update(0.1); p.hp = p.maxHp(); }
  const near = crew.filter(b => Math.max(Math.abs(b.tile.x - e.tile.x), Math.abs(b.tile.y - e.tile.y)) <= 8); assert.ok(near.length >= Math.min(2, crew.length), `crew near boss ${near.length}/${crew.length}`);
  assert.ok(crew.some(b => B.state.contributions[b.name] > 0), 'bots damaged the boss');
  warm(); const far = new E.Player({ name: 'Me', level: 40, tile: { x: 5, y: 5 } }), bots2 = Gd.spawnBots(22, 'bacthaonguyen'); bots2.forEach(b => b.teleport({ x: 8, y: 8 }));
  for (let i = 0; i < 300; i++) { B.tick(0.1, { player: far, bots: bots2, monsters: [], drops: [] }); for (const b of bots2) b.update(0.1); }
  assert.ok(Object.keys(B.state.contributions).length === 0, 'nobody fights a boss the player is nowhere near');
});
test('boss: the crew helps but does not carry — four bots take well under a quarter of the boss per minute', () => {
  for (const [map, id] of [['bacthaonguyen', 'hac_phong'], ['thanhthanh', 'thanh_thanh'], ['tuyetson', 'tuyet_son'], ['hoa_dia', 'long_de']]) {
    fresh(); G.Map.load(map); B.spawn(map, true); const e = B.entity, bots = Gd.spawnBots(22, map).slice(0, 4); bots.forEach(b => b.teleport({ x: e.tile.x - 2, y: e.tile.y }));
    const p = new E.Player({ name: 'Me', level: 40, tile: { x: e.tile.x - 3, y: e.tile.y } }); const hp0 = e.hp;
    for (let i = 0; i < 600; i++) B.tick(0.1, { player: p, bots, monsters: [], drops: [] });
    assert.ok((hp0 - e.hp) / e.maxHp < 0.25, `${id}: bots took ${Math.round((hp0 - e.hp) / e.maxHp * 100)}% in 60s`); assert.ok(hp0 - e.hp > 0, id + ' bots do something');
  }
});
