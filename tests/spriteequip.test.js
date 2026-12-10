const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const EQ = G.SpriteEquip, E = G.Entities;
const rec = () => { const calls = []; const ctx = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (typeof t[k] !== 'undefined' ? t[k] : (...a) => { calls.push([k, ...a]); }), set: (t, k, v) => { t[k] = v; return true; } }); return { ctx, calls }; };
const paints = calls => calls.filter(c => ['fill', 'stroke', 'fillRect', 'strokeRect'].includes(c[0])).length;
const KIT = { weapon: 'sword', glow: '#8fd0ff', hat: 3, shoulder: true, necklace: true, robe: '#fff', trim: '#c9a247' };
const EMPTY = { weapon: 'fist', glow: null, hat: 0, shoulder: false, necklace: false };
const IDLE = { name: 'idle', p: 0 };

test('equip: plan lists only the gear the character actually wears', () => {
  const all = [...EQ.plan(KIT, 2, IDLE).back, ...EQ.plan(KIT, 2, IDLE).front].map(x => x.kind).sort();
  assert.deepEqual(all, ['helmet', 'pauldron', 'pauldron', 'pendant', 'weapon']);
  assert.deepEqual(EQ.plan(EMPTY, 2, IDLE), { back: [], front: [] }, 'bare-handed, bare-headed: nothing to draw');
  assert.deepEqual(EQ.plan(Object.assign({}, KIT, { weapon: 'none' }), 2, IDLE).front.concat(EQ.plan(Object.assign({}, KIT, { weapon: 'none' }), 2, IDLE).back).filter(x => x.kind === 'weapon'), [], 'NPCs hold nothing');
});
test('equip: the weapon sits behind the body when the sword hand faces away, in front otherwise', () => {
  const where = d => { const p = EQ.plan(KIT, d, IDLE); return p.back.some(x => x.kind === 'weapon') ? 'back' : p.front.some(x => x.kind === 'weapon') ? 'front' : null; };
  assert.equal(where(2), 'front'); assert.equal(where(6), 'back'); assert.equal(where(4), 'back'); assert.equal(where(0), 'front');
  for (let d = 0; d < 8; d++) assert.ok(where(d), 'weapon drawn in every direction ' + d);
});
test('equip: only front-facing views show the necklace, side views show a single pauldron', () => {
  const kinds = (d, k) => [...EQ.plan(KIT, d, IDLE).back, ...EQ.plan(KIT, d, IDLE).front].filter(x => x.kind === k).length;
  assert.equal(kinds(2, 'pendant'), 1); assert.equal(kinds(6, 'pendant'), 0); assert.equal(kinds(2, 'pauldron'), 2); assert.equal(kinds(0, 'pauldron'), 1); assert.equal(kinds(4, 'pauldron'), 1);
});
test('equip: the swing starts and ends at the resting angle and moves in between', () => {
  for (const type of ['sword', 'blade', 'staff']) for (const d of [0, 2, 4, 6]) {
    const a = p => EQ.weaponAngle(type, d, { name: 'attack', p }), rest = EQ.weaponAngle(type, d, IDLE);
    assert.ok(Math.abs(a(0) - rest) < 1e-9 && Math.abs(a(1) - rest) < 1e-9, `${type} dir ${d} returns to rest`);
    assert.ok(Math.abs(a(0.4) - rest) > 0.3, `${type} dir ${d} swings`);
  }
  assert.ok(Math.abs(EQ.weaponAngle('sword', 2, { name: 'hit', p: 0.3 }) - EQ.weaponAngle('sword', 2, IDLE)) < 1e-9, 'being hit does not swing the sword');
});
test('equip: draw paints every part in both layers and nothing for an empty kit', () => {
  for (let d = 0; d < 8; d++) for (const st of [IDLE, { name: 'attack', p: 0.4 }, { name: 'walk', p: 0 }]) {
    const a = rec(); EQ.draw(a.ctx, KIT, d, st, 1.2, 'back'); EQ.draw(a.ctx, KIT, d, st, 1.2, 'front'); assert.ok(paints(a.calls) >= 4, `dir ${d} ${st.name} painted`);
    const b = rec(); EQ.draw(b.ctx, EMPTY, d, st, 1.2, 'back'); EQ.draw(b.ctx, EMPTY, d, st, 1.2, 'front'); assert.equal(paints(b.calls), 0);
  }
  for (const w of ['sword', 'blade', 'staff']) { const a = rec(); EQ.draw(a.ctx, Object.assign({}, EMPTY, { weapon: w }), 2, IDLE, 0, 'front'); assert.ok(paints(a.calls) >= 1, w + ' draws'); }
});
test('equip: render shows the equipped gear on a sprite character, and a naked one is unchanged', () => {
  const S = G.Sprites; G.Map.load('duongchau');
  const mk = eq => { const p = new E.Player({ name: 'Kiem', level: 20 }); p.look = Object.assign(G.Create.defaults(), { outfit: 'vodang_nam' }); p.equipment = eq; p.pos = { x: 25, y: 25 }; p.tile = { x: 25, y: 25 }; return p; };
  const c0 = { x: 0, y: 0, w: 800, h: 600 }, sp = G.Map.toScreen(25, 25, c0), cam = { x: sp.x - 400, y: sp.y - 300, w: 800, h: 600, follow() {} };
  S._inject('vodang_nam', { width: 1, height: 1 });
  const run = p => { const a = rec(); G.Render.drawEntity(a.ctx, p, cam); return paints(a.calls); };
  const bare = run(mk({})), armed = run(mk({ weapon: { id: 'kiem_kim' }, helmet: { id: 'mu_sat' }, armor: { id: 'ao_giap' } }));
  assert.ok(armed > bare + 4, `gear adds drawing (${bare} -> ${armed})`);
  S._inject('vodang_nam', undefined);
});

// ---- giày / áo / nhẫn hiện trên nhân vật sprite ----
const kinds = (look, d) => { const p = EQ.plan(look, d, IDLE); return [...p.back, ...p.front].map(x => x.kind).sort(); };
test('equip: boots show as a pair of shoes in the boot colour, sash for armour, one band per ring', () => {
  const L = { weapon: 'fist', hat: 0, boots: '#2b6f77', bootsOn: true, sashOn: true, robe: '#5a3a8a', trim: '#e8d070', rings: ['#ffd24a', '#5ae0b8'] };
  for (let d = 0; d < 8; d++) assert.deepEqual(kinds(L, d), ['boot', 'boot', 'ring', 'ring', 'sash'], 'dir ' + d);
  assert.ok(EQ.plan(L, 2, IDLE).front.filter(x => x.kind === 'boot').every(b => b.color === '#2b6f77'));
  assert.deepEqual(kinds({ weapon: 'fist', hat: 0, boots: '#222' }, 2), [], 'nothing equipped, nothing drawn');
});
test('equip: every new part paints something without throwing', () => {
  const L = { weapon: 'fist', hat: 0, boots: '#2b6f77', bootsOn: true, sashOn: true, robe: '#5a3a8a', trim: '#e8d070', rings: ['#ffd24a'] };
  for (let d = 0; d < 8; d++) { const r = rec(); EQ.draw(r.ctx, L, d, IDLE, 0, 'back'); EQ.draw(r.ctx, L, d, IDLE, 0, 'front'); assert.ok(paints(r.calls) >= 4, 'dir ' + d); }
});
test('equip: Anim.look reports boots tier colour, armour sash and ring colours for the player', () => {
  const p = new E.Player({ tile: { x: 1, y: 1 } }); const none = G.Anim.look(p);
  assert.ok(!none.bootsOn && !none.sashOn && (!none.rings || none.rings.length === 0));
  const give = (slot, id) => { p.equipment[slot] = { id, uid: 'u' + id }; };
  give('boots', 'giay_co'); give('armor', 'phi_van_bao'); give('ring1', 'nhan_dong'); give('ring2', 'nhan_vang');
  const L = G.Anim.look(p);
  assert.ok(L.bootsOn && L.sashOn && L.rings.length === 2 && L.rings[0] !== L.rings[1]);
  const a = G.Anim.look(Object.assign(p, { equipment: { boots: { id: 'giay_co', uid: 'a' } } })).boots, b = G.Anim.look(Object.assign(p, { equipment: { boots: { id: 'hai_cuu_thien', uid: 'b' } } })).boots;
  assert.notEqual(a, b, 'a Lv80 boot looks different from a Lv1 boot');
});
