const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const FX = G.FX, E = G.Entities;
const proxyCtx = () => new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (typeof t[k] !== 'undefined' ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
const cam = { x: 0, y: 0, w: 800, h: 600 };
G.Map.load('huongthuy');

test('planForSkill: style follows weapon, colour follows element, size/shake grow with tier', () => {
  const S = G.Data.Skills;
  assert.equal(FX.planForSkill(S.quyen_10).style, 'palm'); assert.equal(FX.planForSkill(S.dao_10).style, 'blade');
  assert.equal(FX.planForSkill(S.con_10).style, 'staff'); assert.equal(FX.planForSkill(S.chung_10).style, 'aura');
  assert.equal(FX.planForSkill(S.dao_10).element, 'hoa'); assert.equal(FX.planForSkill(S.dao_10).c1, FX.colors('hoa')[0]);
  const lo = FX.planForSkill(S.dao_0), hi = FX.planForSkill(S.dao_60); assert.ok(hi.size > lo.size); assert.ok(hi.shake > lo.shake); assert.equal(lo.shake, 0); assert.ok(hi.parts > lo.parts);
  assert.deepEqual(FX.colors('khong-co'), FX.colors(null));
});
test('five elements have distinct colours', () => { assert.equal(new Set(['kim', 'moc', 'thuy', 'hoa', 'tho'].map(e => FX.colors(e)[0])).size, 5); });
test('projectile skills travel then spawn an impact when they land', () => {
  FX.clear(); FX.cast(FX.planForSkill(G.Data.Skills.dao_10), { x: 5, y: 5 }, { x: 9, y: 5 });
  assert.ok(FX.count().list >= 1); const kinds0 = FX.kinds(); assert.ok(kinds0.includes('proj'));
  for (let i = 0; i < 4; i++) FX.step(0.1); assert.ok(!FX.kinds().includes('proj'), 'projectile landed'); assert.ok(FX.count().list + FX.count().parts > 0, 'impact spawned');
  for (let i = 0; i < 30; i++) FX.step(0.1); assert.equal(FX.count().list, 0); assert.equal(FX.count().parts, 0);
});
test('staff and aura skills spawn at the caster, palm launches an orb', () => {
  FX.clear(); FX.cast(FX.planForSkill(G.Data.Skills.con_10), { x: 5, y: 5 }, { x: 6, y: 5 }); assert.ok(FX.kinds().includes('sweep'));
  FX.clear(); FX.cast(FX.planForSkill(G.Data.Skills.chung_10), { x: 5, y: 5 }, null); assert.ok(FX.kinds().includes('spiral'));
  FX.clear(); FX.cast(FX.planForSkill(G.Data.Skills.quyen_10), { x: 5, y: 5 }, { x: 8, y: 5 }); assert.ok(FX.kinds().includes('proj'));
});
test('particle count is capped', () => { FX.clear(); for (let i = 0; i < 100; i++) FX.burst('hoa', 5, 5, 20, 1); assert.ok(FX.count().parts <= FX.MAXPARTS); });
test('shake keeps the strongest request and decays to zero', () => {
  FX.clear(); FX.shake(2, 0.3); FX.shake(6, 0.3); FX.shake(1, 0.3); assert.equal(FX.shakeAmp(), 6);
  let big = 0; for (let i = 0; i < 3; i++) { const o = FX.shakeStep(0.05); big = Math.max(big, Math.abs(o.x) + Math.abs(o.y)); } assert.ok(big > 0);
  for (let i = 0; i < 20; i++) FX.shakeStep(0.1); const z = FX.shakeStep(0.1); assert.equal(z.x, 0); assert.equal(z.y, 0);
});
test('events: crit hit shakes the screen, boss AoE spawns a ring and shakes hard, level up spawns effects', () => {
  FX.clear(); FX.shakeStep(5); const m = new E.Monster(G.Data.Monsters.heo_trang, 8, 8), p = new E.Player({ tile: { x: 7, y: 8 } });
  G.Events.emit('damage', { target: m, amount: 30, hit: true, crit: true, source: p, skill: null }); assert.ok(FX.count().list + FX.count().parts > 0); assert.ok(FX.shakeAmp() > 0);
  FX.clear(); FX.shakeStep(5); G.Events.emit('bossAoe', { tile: { x: 8, y: 8 } }); assert.ok(FX.kinds().includes('ring')); assert.ok(FX.shakeAmp() >= 5);
  FX.clear(); G.Events.emit('levelup', { level: 5, at: { x: 3, y: 3 } }); assert.ok(FX.count().list + FX.count().parts > 0);
  FX.clear(); G.Events.emit('damage', { target: m, amount: 0, hit: false, crit: false, source: p }); assert.equal(FX.count().list + FX.count().parts, 0, 'a miss makes no hit sparks');
});
test('a monster kill releases a spirit puff; a boss kill is bigger', () => {
  FX.clear(); const m = new E.Monster(G.Data.Monsters.heo_trang, 8, 8); G.Events.emit('monsterKilled', { monster: m, exp: 5 }); const small = FX.count().parts + FX.count().list;
  FX.clear(); m.isBoss = true; G.Events.emit('monsterKilled', { monster: m, exp: 0 }); assert.ok(FX.count().parts + FX.count().list > small);
});
test('Combat.pickup emits itemPicked', () => {
  const player = new E.Player({ tile: { x: 10, y: 20 } }); let got = null; G.Events.on('itemPicked', e => { got = e; });
  const ctx = { player, monsters: [], drops: [{ id: 'z', item: 'hp_potion', qty: 1, tile: { x: 10, y: 20 }, ttl: 60 }] };
  assert.equal(G.Combat.pickup(ctx, ctx.drops[0]), true); assert.equal(got.item, 'hp_potion');
});
test('FX.draw handles every effect kind without throwing', () => {
  FX.clear(); const S = G.Data.Skills;
  for (const id of ['quyen_10', 'quyen_60', 'dao_10', 'dao_60', 'con_20', 'chung_30']) FX.cast(FX.planForSkill(S[id]), { x: 5, y: 5 }, { x: 8, y: 6 });
  for (const el of ['kim', 'moc', 'thuy', 'hoa', 'tho']) FX.burst(el, 6, 6, 10, 1);
  FX.levelUp({ x: 6, y: 6 }); FX.bossSlam({ x: 7, y: 7 }); FX.spirit({ x: 6, y: 7 }, false); FX.hitSparks({ x: 6, y: 6 }, '#fff', true);
  for (let i = 0; i < 12; i++) FX.draw(proxyCtx(), cam, 0.05); assert.ok(FX.count().list >= 0);
});
