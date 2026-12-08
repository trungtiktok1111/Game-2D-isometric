const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const C = G.Combat, E = G.Entities;
function mk(opts = {}) {
  G.Map.load('huongthuy');
  const player = new E.Player({ tile: { x: 10, y: 20 }, level: opts.level || 5 });
  const monsters = (opts.monsters || []).map(([id, x, y]) => new E.Monster(G.Data.Monsters[id], x, y));
  const ctx = { player, monsters, drops: [] };
  Object.assign(C.state, { auto: false, autoLoot: false, waypoints: [], wpIndex: 0, target: null, deadWait: 0, randomTarget: false, range: 500 });
  return ctx;
}
function frame(ctx, dt) { C.tick(dt, ctx); C.updateMonsters(dt, ctx); ctx.player.step(dt); }
test('elementMultiplier table', () => {
  assert.equal(C.elementMultiplier('kim', 'moc'), 1.3); assert.equal(C.elementMultiplier('moc', 'kim'), 0.7);
  assert.equal(C.elementMultiplier('moc', 'tho'), 1.3); assert.equal(C.elementMultiplier('tho', 'thuy'), 1.3);
  assert.equal(C.elementMultiplier('thuy', 'hoa'), 1.3); assert.equal(C.elementMultiplier('hoa', 'kim'), 1.3);
  assert.equal(C.elementMultiplier('kim', 'kim'), 1); assert.equal(C.elementMultiplier(null, 'hoa'), 1);
});
test('calcDamage same element yields 10 or 15 on hit', () => {
  G.Util.seed(5); let hits = 0;
  for (let i = 0; i < 200; i++) { const r = C.calcDamage({ dmgMin: 10, dmgMax: 10, element: 'tho' }, { element: 'tho' }); if (r.hit) { hits++; assert.ok(r.amount === 10 || r.amount === 15, 'amount ' + r.amount); assert.equal(r.crit, r.amount === 15); } else assert.equal(r.amount, 0); }
  assert.ok(hits > 100); G.Util.unseed();
});
test('calcDamage with winning element multiplies by 1.3', () => {
  G.Util.seed(9); let seen = false;
  for (let i = 0; i < 200; i++) { const r = C.calcDamage({ dmgMin: 10, dmgMax: 10, element: 'kim' }, { element: 'moc' }); if (r.hit && !r.crit) { assert.equal(r.amount, 13); seen = true; } }
  assert.ok(seen); G.Util.unseed();
});
test('pickTarget skips dead and chooses nearest', () => {
  const ctx = mk({ monsters: [['heo_trang', 14, 20], ['heo_trang', 12, 20], ['heo_trang', 11, 20]] });
  ctx.monsters[2].takeDamage(1e9);
  assert.equal(C.pickTarget(ctx.player, ctx.monsters), ctx.monsters[1]);
  assert.equal(C.pickTarget(ctx.player, []), null);
});
test('onPlayerDeath respawns in town with 50% hp and -10% exp', () => {
  const ctx = mk({ level: 20 }); ctx.player.exp = 500; ctx.player.hp = 0; C.state.target = {};
  C.onPlayerDeath(ctx);
  assert.deepEqual(ctx.player.tile, G.Data.Maps.duongchau.spawn);
  assert.equal(ctx.player.hp, Math.round(ctx.player.maxHp() / 2)); assert.equal(ctx.player.exp, 450);
  assert.equal(C.state.target, null); assert.ok(C.state.deadWait > 0); assert.equal(G.Map.current.id, 'duongchau');
});
test('onPlayerDeath never makes exp negative', () => {
  const ctx = mk(); ctx.player.exp = 0; C.onPlayerDeath(ctx); assert.equal(ctx.player.exp, 0);
});
test('auto-combat kills a monster, grants exp, loots', () => {
  G.Util.seed(3); const ctx = mk({ monsters: [['heo_trang', 14, 20]] }); C.state.auto = true; C.state.autoLoot = true;
  ctx.monsters[0].maxHp = ctx.monsters[0].hp = 30;
  for (let i = 0; i < 400; i++) frame(ctx, 0.1);
  assert.equal(ctx.monsters[0].state === 'dead' || ctx.monsters[0].hp === ctx.monsters[0].maxHp, true);
  assert.ok(ctx.player.exp > 0 || ctx.player.level > 5); assert.ok(ctx.player.wallet.luong > 58130); G.Util.unseed();
});
test('auto-farm walks waypoints in a loop when no monsters', () => {
  const ctx = mk(); C.state.auto = true; C.state.waypoints = [{ x: 12, y: 20 }, { x: 14, y: 20 }];
  let max = 0; for (let i = 0; i < 400; i++) { frame(ctx, 0.1); max = Math.max(max, C.state.wpIndex); }
  assert.ok(max >= 1); assert.ok(C.state.wpIndex === 0 || C.state.wpIndex === 1);
});
test('dying under auto does not loop deaths', () => {
  const ctx = mk({ monsters: [['heo_trang', 11, 20]] }); const m = ctx.monsters[0]; m.def = Object.assign({}, m.def, { dmg: 99999 });
  C.state.auto = true; let deaths = 0; const f = () => deaths++; G.Events.on('playerDied', f);
  for (let i = 0; i < 60; i++) frame(ctx, 0.1);
  G.Events.off('playerDied', f); assert.ok(deaths <= 1, 'deaths ' + deaths); assert.equal(G.Map.current.id, 'duongchau');
});
test('ignore list skips monster types in pickTarget', () => {
  const ctx = mk({ monsters: [['heo_trang', 12, 20], ['soi_xam', 14, 20]] }); C.state.ignore = { heo_trang: true };
  assert.equal(C.pickTarget(ctx.player, ctx.monsters), ctx.monsters[1]); C.state.ignore = { heo_trang: true, soi_xam: true }; assert.equal(C.pickTarget(ctx.player, ctx.monsters), null); C.state.ignore = {};
});
test('skipJunk leaves cheap drops on the ground, takes valuable ones', () => {
  const ctx = mk(); Object.assign(C.state, { autoLoot: true, skipJunk: true });
  ctx.drops.push({ id: 'a', item: 'hp_potion', qty: 1, tile: { x: 10, y: 20 }, ttl: 60 }, { id: 'b', item: 'huyen_tinh', qty: 1, tile: { x: 10, y: 20 }, ttl: 60 });
  C.tick(0.1, ctx); assert.deepEqual(ctx.drops.map(d => d.id), ['a']); C.state.skipJunk = false;
});
test('autoDismantle converts picked gear to money', () => {
  const ctx = mk(); Object.assign(C.state, { autoLoot: true, autoDismantle: true }); const lu = ctx.player.wallet.luong;
  ctx.drops.push({ id: 'g', item: 'kiem_kim', qty: 1, tile: { x: 10, y: 20 }, ttl: 60 }); C.tick(0.1, ctx);
  assert.equal(G.Inventory.findItem(ctx.player, 'kiem_kim'), -1); assert.ok(ctx.player.wallet.luong > lu); assert.equal(ctx.drops.length, 0); C.state.autoDismantle = false;
});
test('autoMerge turns 10 scrap shards into a chest, keeps the remainder', () => {
  const ctx = mk(); C.state.autoMerge = true; G.Inventory.add(ctx.player, 'manh_sach_ren', 25); C.autoManage(ctx.player);
  assert.equal(G.Inventory.count(ctx.player, 'manh_sach_ren'), 5); assert.equal(G.Inventory.count(ctx.player, 'ruong_dong_sat'), 2); C.state.autoMerge = false;
});
test('useSkills=false keeps skills on the bar untouched during auto fight', () => {
  G.Skills.reset(); const ctx = mk({ level: 20, monsters: [['heo_trang', 11, 20]] }); ctx.player.skillPoints = 3; G.Skills.learn(ctx.player, 'quyen_0'); ctx.player.mp = ctx.player.maxMp();
  Object.assign(C.state, { auto: true, useSkills: false }); for (let i = 0; i < 40; i++) frame(ctx, 0.1);
  assert.equal(G.Skills.cooldownOf('quyen_0'), 0); C.state.useSkills = true; C.state.auto = false;
});
test('auto with no monster in range and no waypoints walks toward the nearest living monster', () => {
  const ctx = mk({ monsters: [['heo_trang', 30, 20]] }); C.state.auto = true; const x0 = ctx.player.tile.x;
  for (let i = 0; i < 60; i++) frame(ctx, 0.1);
  assert.ok(ctx.player.tile.x > x0 + 3, 'moved to ' + ctx.player.tile.x); C.state.auto = false;
});
test('auto seek ignores ignored monster types and does nothing when none remain', () => {
  const ctx = mk({ monsters: [['heo_trang', 30, 20]] }); Object.assign(C.state, { auto: true, ignore: { heo_trang: true } }); const x0 = ctx.player.tile.x;
  for (let i = 0; i < 30; i++) frame(ctx, 0.1);
  assert.equal(ctx.player.tile.x, x0); C.state.auto = false; C.state.ignore = {};
});
test('auto seek never walks toward a world boss on its own', () => {
  const ctx = mk({ monsters: [['heo_trang', 30, 20]] }); ctx.monsters[0].isBoss = true; C.state.auto = true; const x0 = ctx.player.tile.x;
  for (let i = 0; i < 30; i++) frame(ctx, 0.1);
  assert.equal(ctx.player.tile.x, x0); C.state.auto = false;
});
