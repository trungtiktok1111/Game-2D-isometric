const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const D = G.Data, F = G.Figure, R = G.Render, E = G.Entities;

test('five more monsters, levels climbing, each drawable (beast species or humanoid look)', () => {
  const ids = Object.keys(D.Monsters); assert.ok(ids.length >= 13, 'monsters: ' + ids.length);
  for (const id of ids) assert.ok(F.SPECIES[id] || R.HUMAN_MONSTERS[id] || G.AnimalSprites.has(id), id + ' has art');
  for (const id of ['soi_den', 'gau_den', 'thich_khach', 'ho_tuyet', 'mang_xa', 'bang_nhan']) { assert.ok(D.Monsters[id], id); assert.ok(D.Monsters[id].level >= 40, id + ' level'); assert.ok(D.Monsters[id].drops.every(d => D.Items[d.item]), id + ' drops exist'); }
  assert.ok(new Set(ids.map(i => D.Monsters[i].name)).size === ids.length);
});
test('two new maps chained by portals, every portal reachable from the arrival point', () => {
  const chain = ['duongchau', 'huongthuy', 'bacthaonguyen', 'thanhthanh', 'tuyetson'];
  for (let i = 0; i < chain.length - 1; i++) {
    const a = D.Maps[chain[i]], b = D.Maps[chain[i + 1]]; assert.ok(a && b, chain[i + 1]);
    const fwd = a.portals.find(p => p.to === b.id), back = b.portals.find(p => p.to === a.id); assert.ok(fwd, a.id + ' -> ' + b.id); assert.ok(back, b.id + ' -> ' + a.id);
    G.Map.load(a.id); assert.ok(G.Map.findPath(a.spawn, { x: fwd.x, y: fwd.y }).length > 1, a.id + ' portal reachable');
    G.Map.load(b.id); assert.ok(G.Map.findPath({ x: fwd.toX, y: fwd.toY }, { x: back.x, y: back.y }).length > 1, b.id + ' back portal reachable');
    for (const s of b.monsterSpawns) assert.ok(G.Map.findPath({ x: fwd.toX, y: fwd.toY }, { x: s.x, y: s.y }).length > 1, b.id + ' spawn ' + s.monster + ' reachable');
  }
});
test('monster levels fit their map: later maps hold stronger monsters', () => {
  const lvl = id => Math.min(...D.Maps[id].monsterSpawns.map(s => D.Monsters[s.monster].level)), top = id => Math.max(...D.Maps[id].monsterSpawns.map(s => D.Monsters[s.monster].level));
  assert.ok(lvl('thanhthanh') >= 40 && top('thanhthanh') <= 55); assert.ok(lvl('tuyetson') >= 55); assert.ok(lvl('thanhthanh') > top('huongthuy'));
  assert.equal(D.Maps.tuyetson.theme, 'snow');
});
test('each boss map spawns its own boss; rewards use that boss', () => {
  assert.ok(D.Bosses.hac_phong && D.Bosses.thanh_thanh && D.Bosses.tuyet_son); assert.equal(D.Boss, D.Bosses.hac_phong);
  const B = G.Boss; B.spawn('thanhthanh'); assert.equal(B.entity.name, D.Bosses.thanh_thanh.name); assert.equal(B.state.maxHp, D.Bosses.thanh_thanh.hp);
  B.spawn('tuyetson'); assert.equal(B.entity.name, D.Bosses.tuyet_son.name); assert.ok(D.Bosses.tuyet_son.level > D.Bosses.thanh_thanh.level);
  B.spawn('bacthaonguyen'); assert.equal(B.entity.name, D.Bosses.hac_phong.name);
  const p = new E.Player(); p.level = 30; G.Boss.hit(p.name, G.Boss.state.maxHp * 0.5); const r = G.Boss.reward(p, { drops: [] }); assert.ok(r.exp > 0 && r.exp <= D.Bosses.hac_phong.exp);
  for (const b of Object.values(D.Bosses)) for (const d of b.drops) assert.ok(D.Items[d.item], b.id + ' drop ' + d.item);
  assert.ok(R.BOSSLOOKS.thanh_thanh && R.BOSSLOOKS.tuyet_son && R.BOSSLOOKS.hac_phong);
});
test('new beasts draw in all five views', () => {
  const log = () => { const l = []; return [new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (typeof t[k] !== 'undefined' ? t[k] : (...a) => { l.push(k + a.map(x => typeof x === 'number' ? x.toFixed(1) : '').join(',')); }), set: (t, k, v) => { t[k] = v; return true; } }), l]; };
  const views = [{ side: 1, back: false }, { side: 0.5, back: false }, { side: 0, back: false }, { side: 0.5, back: true }, { side: 0, back: true }];
  for (const id of ['soi_den', 'gau_den', 'ho_tuyet', 'mang_xa', 'bang_nhan']) { const sigs = views.map(v => { const [c, l] = log(); F.beast(c, id, v, { name: 'idle', p: 0 }, 1); return l.join('|'); }); assert.equal(new Set(sigs).size, 5, id); }
});
