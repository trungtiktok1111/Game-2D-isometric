const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const D = G.Data;
test('items count and required entries', () => {
  assert.ok(Object.keys(D.Items).length >= 25);
  assert.equal(D.Items.hp_potion.type, 'potion');
  assert.equal(D.Items.mp_potion.type, 'potion');
  const els = new Set(Object.values(D.Items).filter(i => i.type === 'weapon').map(i => i.element));
  for (const e of ['kim','moc','thuy','hoa','tho']) assert.ok(els.has(e), 'weapon element ' + e);
  assert.ok(Object.values(D.Items).some(i => i.type === 'mount'));
  assert.ok(Object.values(D.Items).filter(i => i.type === 'chest').length >= 2);
});
test('skills tiers and weapon columns', () => {
  const tiers = new Set([0,10,15,20,30,35,40,45,50,60,70,80]);
  for (const s of Object.values(D.Skills)) assert.ok(tiers.has(s.tier), s.id);
  const common = Object.values(D.Skills).filter(s => !s.sect);
  for (const w of ['quyen','con','dao','chung']) {
    const list = common.filter(s => s.weapon === w);
    assert.ok(list.length >= 4, w);
    assert.equal(new Set(list.map(s => s.tier)).size, list.length);
  }
  assert.equal(new Set(common.map(s => s.tier)).size, 7);
});
test('monsters valid', () => {
  const ms = Object.values(D.Monsters);
  assert.ok(ms.length >= 6);
  assert.ok(Math.min(...ms.map(m => m.level)) <= 2 && Math.max(...ms.map(m => m.level)) >= 35);
  for (const m of ms) for (const d of m.drops) assert.ok(D.Items[d.item], m.id + ' drop ' + d.item);
  for (const d of D.Boss.drops) assert.ok(D.Items[d.item]);
});
test('maps consistent', () => {
  for (const m of Object.values(D.Maps)) {
    assert.equal(m.tiles.length, m.h, m.id);
    for (const row of m.tiles) assert.equal(row.length, m.w);
    assert.notEqual(m.tiles[m.spawn.y][m.spawn.x], 3, m.id + ' spawn');
    for (const p of m.portals) {
      const t = D.Maps[p.to]; assert.ok(t, 'portal target');
      assert.notEqual(t.tiles[p.toY][p.toX], 3, 'portal dest walkable');
      assert.notEqual(m.tiles[p.y][p.x], 3, 'portal tile walkable');
    }
    for (const s of m.monsterSpawns) { assert.ok(D.Monsters[s.monster]); assert.notEqual(m.tiles[s.y][s.x], 3); }
    for (const n of m.npcs) { assert.ok(D.Npcs[n.id]); assert.notEqual(m.tiles[n.y][n.x], 3); }
  }
  assert.equal(D.Maps.duongchau.safe, true);
  assert.ok(D.Maps.bacthaonguyen.bossSpawn);
});
test('level guide, shops', () => {
  assert.equal(D.LevelGuide[0].from, 10);
  assert.ok(D.LevelGuide.length >= 6);
  for (const s of Object.values(D.Shops)) for (const e of s.stock) assert.ok(D.Items[e.item]);
});
