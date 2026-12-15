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

// ---------- hiệu ứng riêng của từng môn phái ----------
const MOTIF = { thieulam: ['wheel', 'wheel'], vodang: ['taiji', 'taiji'], caibang: ['bubbles', 'cloud'], nga_mi: ['lotus', 'lotus'], duongmon: ['needles', 'needles'] };
const SHAPE = { nga_mi: 'petal', caibang: 'bubble', duongmon: 'needle' };
const counting = () => { const calls = []; const ctx = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (typeof t[k] !== 'undefined' ? t[k] : (...a) => { calls.push(k); }), set: (t, k, v) => { t[k] = v; return true; } }); return { ctx, calls }; };
test('sect skills carry their sect, signature motif and palette; generic skills do not', () => {
  const S = G.Data.Skills, seen = new Set();
  for (const [sect, [motif]] of Object.entries(MOTIF)) {
    const plan = FX.planForSkill(S[G.Data.Sects[sect].skills[0]]); assert.equal(plan.sect, sect); assert.equal(plan.motif, motif);
    assert.equal(plan.c1, FX.SECT_FX[sect].colors[0]); seen.add(plan.c1 + plan.c2);
    assert.equal(FX.planForSkill(S[G.Data.Sects[sect].routes[0].skills[3]]).motif, motif, 'every tier of the sect keeps its motif');
  }
  assert.equal(seen.size, 5, 'five distinct palettes');
  const generic = FX.planForSkill(S.dao_10); assert.equal(generic.sect, undefined); assert.equal(generic.motif, undefined);
});
test('a sect attack leaves its signature effect on the target after the projectile lands', () => {
  for (const [sect, [, kind]] of Object.entries(MOTIF)) {
    FX.clear(); FX.cast(FX.planForSkill(G.Data.Skills[G.Data.Sects[sect].skills[0]]), { x: 5, y: 5 }, { x: 8, y: 5 });
    FX.step(0.45); assert.ok(FX.kinds().includes(kind), `${sect} -> ${kind}; got ${FX.kinds().join(',')}`);
  }
});
test('sect buffs and heals play their motif around the caster at once', () => {
  for (const id of ['thieulam_ht_15', 'vodang_ht_15', 'nga_mi_ht_15', 'nga_mi_ht_30a']) {
    FX.clear(); const s = G.Data.Skills[id], plan = FX.planForSkill(s); FX.cast(plan, { x: 5, y: 5 }, null);
    assert.ok(FX.kinds().includes(MOTIF[s.sect][1]), `${id} shows ${MOTIF[s.sect][1]}`);
  }
});
test('sect effects throw their own kind of debris', () => {
  for (const [sect, shape] of Object.entries(SHAPE)) {
    FX.clear(); for (let k = 0; k < 6 && !FX.parts.some(p => p.shape === shape); k++) { FX.cast(FX.planForSkill(G.Data.Skills[G.Data.Sects[sect].routes[0].skills[1]]), { x: 5, y: 5 }, { x: 7, y: 5 }); FX.step(0.45); } // hạt ngẫu nhiên: thử vài lần
    assert.ok(FX.parts.some(p => p.shape === shape), `${sect} throws ${shape}`);
  }
  for (const shape of ['petal', 'bubble', 'needle']) { const a = counting(); FX.clear(); FX.parts.push({ x: 6, y: 6, ox: 0, oy: -10, vx: 0, vy: 0, g: 0, life: 1, age: 0.2, size: 3, color: '#fff', shape, rot: 0.3, vr: 0 }); FX.draw(a.ctx, cam, 0.01); assert.ok(a.calls.some(c => c === 'fill' || c === 'stroke'), shape + ' is drawn'); }
});
test('each signature motif paints something, over its whole life', () => {
  for (const kind of ['wheel', 'taiji', 'cloud', 'lotus', 'needles']) for (const dt of [0.02, 0.3, 0.7]) {
    FX.clear(); FX.add(kind, 6, 6, { life: 0.9, c1: '#fff', c2: '#fa0', size: 1, to: { x: 9, y: 6 }, from: { x: 5, y: 6 } }); const a = counting(); FX.draw(a.ctx, cam, dt);
    assert.ok(a.calls.filter(c => c === 'fill' || c === 'stroke').length >= 2, `${kind} @${dt} paints`);
  }
});
test('every sect skill casts and draws cleanly in all frames', () => {
  FX.clear(); for (const sect of Object.keys(MOTIF)) for (const id of G.Data.Sects[sect].skills) { const s = G.Data.Skills[id]; assert.ok(s, id); FX.cast(FX.planForSkill(s), { x: 5, y: 5 }, s.weapon === 'chung' ? null : { x: 8, y: 6 }); }
  for (let i = 0; i < 30; i++) assert.doesNotThrow(() => FX.draw(counting().ctx, cam, 0.05)); assert.ok(FX.count().parts <= FX.MAXPARTS);
});
