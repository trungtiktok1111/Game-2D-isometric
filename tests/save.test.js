const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const S = G.Save, E = G.Entities;
const fake = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; }, _m: m }; };
test('roundtrip keeps player state', () => {
  const p = new E.Player({ name: 'Trung', level: 33 }); p.exp = 777; p.wallet.xu = 99; p.milestonesClaimed = [10, 20];
  p.learnedSkills = { quyen_0: 3 }; p.skillBar[0] = 'quyen_0'; G.Inventory.add(p, 'hp_potion', 12); p.equipment.weapon = { id: 'kiem_kim', dur: 55 }; p.mapId = 'huongthuy'; p.tile = { x: 9, y: 8 }; p.guild = 'Thiên Địa Hội'; p.rank = 'Bang Chúng';
  const st = fake(); assert.equal(S.save(p, st), true); const q = S.load(st);
  for (const k of ['name', 'level', 'exp', 'wallet', 'inventory', 'equipment', 'learnedSkills', 'milestonesClaimed', 'skillBar', 'mapId', 'guild']) assert.deepEqual(q[k], p[k], k);
  assert.deepEqual(q.tile, { x: 9, y: 8 }); assert.ok(q.hp > 0);
});
test('bad json / wrong version / empty give null', () => {
  const st = fake(); assert.equal(S.load(st), null);
  st.setItem(S.KEY, '{bad json'); assert.equal(S.load(st), null);
  st.setItem(S.KEY, '{"v":999}'); assert.equal(S.load(st), null);
  st.setItem(S.KEY, '"hello"'); assert.equal(S.load(st), null);
  st.setItem(S.KEY, '{"v":1,"level":"abc"}'); assert.equal(S.load(st), null);
});
test('throwing storage is survived', () => {
  const bad = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceededError'); }, removeItem() { throw new Error('x'); } };
  assert.equal(S.load(bad), null); assert.equal(S.save(new E.Player(), bad), false); S.clear(bad);
});
test('serialize holds only player state', () => {
  const s = S.serialize(new E.Player()); for (const k of ['bots', 'monsters', 'listings']) assert.ok(!s.includes('"' + k + '"'));
  assert.equal(JSON.parse(s).v, S.VERSION);
});
test('corrupt inventory shape is repaired to defaults', () => {
  const st = fake(); st.setItem(S.KEY, JSON.stringify({ v: 1, level: 5, inventory: 'x', equipment: null, wallet: null, skillBar: 3 }));
  const q = S.load(st); assert.equal(q.inventory.length, 36); assert.equal(q.skillBar.length, 9); assert.ok(q.wallet.luong >= 0); assert.ok('weapon' in q.equipment);
});
