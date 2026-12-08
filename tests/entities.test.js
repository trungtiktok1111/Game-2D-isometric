const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities;
test('expToNext curve', () => { assert.equal(E.expToNext(1), 100); assert.equal(E.expToNext(4), 800); });
test('gainExp levels up, grants skill point, heals', () => {
  const p = new E.Player(); const sp = p.skillPoints; p.hp = 1;
  assert.equal(p.gainExp(100), 1);
  assert.equal(p.level, 2); assert.equal(p.skillPoints, sp + 1); assert.equal(p.hp, p.maxHp());
});
test('gainExp capped at level 99', () => {
  const p = new E.Player(); p.gainExp(1e12); assert.equal(p.level, 99); assert.ok(p.exp >= 0);
});
test('levelup event emitted', () => {
  let got = null; const f = e => got = e; G.Events.on('levelup', f); new E.Player().gainExp(100); G.Events.off('levelup', f);
  assert.equal(got.level, 2);
});
test('player starts with default wallet and 9 skill slots', () => {
  const p = new E.Player(); assert.deepEqual(p.wallet, { luong: 58130, xu: 17, kimBinh: 40 }); assert.equal(p.skillBar.length, 9); assert.equal(p.inventory.length, 36);
});
test('player follows path', () => {
  G.Map.load('huongthuy'); const p = new E.Player(); p.tile = { x: 6, y: 25 }; p.pos = { x: 6, y: 25 };
  p.setPath([{ x: 7, y: 25 }, { x: 8, y: 25 }]);
  for (let i = 0; i < 100; i++) p.step(0.05);
  assert.deepEqual(p.tile, { x: 8, y: 25 }); assert.equal(p.path.length, 0);
});
test('monster aggro, chase, attack', () => {
  G.Map.load('huongthuy'); const def = G.Data.Monsters.heo_trang; const m = new E.Monster(def, 10, 20);
  m.update(0.1, { x: 40, y: 40 }); assert.notEqual(m.state, 'chase');
  m.update(0.1, { x: 13, y: 20 }); assert.equal(m.state, 'chase');
  let atk = null; for (let i = 0; i < 80; i++) { const r = m.update(0.1, { x: 13, y: 20 }); if (r && r.attack) atk = r; }
  assert.equal(m.state, 'attack'); assert.ok(atk && atk.attack > 0);
});
test('monster takeDamage kills, respawns after 15s', () => {
  G.Map.load('huongthuy'); const m = new E.Monster(G.Data.Monsters.heo_trang, 10, 20);
  assert.equal(m.takeDamage(m.maxHp), true); assert.equal(m.state, 'dead');
  m.update(14, { x: 50, y: 50 }); assert.equal(m.state, 'dead');
  m.update(2, { x: 50, y: 50 }); assert.equal(m.state, 'idle'); assert.equal(m.hp, m.maxHp);
});
test('bot wanders without error and stays walkable', () => {
  G.Map.load('duongchau'); const b = new E.Bot({ name: 'A', level: 10, faction: 'Tong', tile: { x: 25, y: 20 } });
  for (let i = 0; i < 1000; i++) { b.update(0.2); assert.ok(G.Map.isWalkable(b.tile.x, b.tile.y)); }
});
