const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities;
const rec = () => { const calls = []; const ctx = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (typeof t[k] !== 'undefined' ? t[k] : (...a) => { calls.push([k, ...a]); }), set: (t, k, v) => { t[k] = v; return true; } }); return { ctx, calls }; };
const paints = calls => calls.filter(c => ['fill', 'stroke', 'fillRect', 'strokeRect', 'drawImage'].includes(c[0])).length;

// Vũ khí cầm tay trên nhân vật sprite đã gỡ (sẽ làm lại sau): nhân vật luôn tay không, trang bị chỉ tính chỉ số.
test('render: a sprite character is drawn empty-handed whatever weapon is equipped', () => {
  const S = G.Sprites; G.Map.load('duongchau');
  const mk = eq => { const p = new E.Player({ name: 'Kiem', level: 20 }); p.look = Object.assign(G.Create.defaults(), { outfit: 'vodang_nam' }); p.equipment = eq; p.pos = { x: 25, y: 25 }; p.tile = { x: 25, y: 25 }; return p; };
  const c0 = { x: 0, y: 0, w: 800, h: 600 }, sp = G.Map.toScreen(25, 25, c0), cam = { x: sp.x - 400, y: sp.y - 300, w: 800, h: 600, follow() {} };
  S._inject('vodang_nam', { width: 1, height: 1 });
  const run = p => { const a = rec(); G.Render.drawEntity(a.ctx, p, cam); return paints(a.calls); };
  const bare = run(mk({}));
  for (const id of ['kiem_kim', 'dao_moc', 'con_hoa']) assert.equal(run(mk({ weapon: { id } })), bare, id + ' adds nothing to the drawing');
  S._inject('vodang_nam', undefined);
  assert.equal(G.SpriteEquip, undefined, 'the old weapon overlay module is gone');
});
test('render: a player still waiting for a sprite (drawn by code) is empty-handed too', () => {
  G.Map.load('duongchau');
  const mk = eq => { const p = new E.Player({ name: 'Kiem', level: 20 }); p.look = Object.assign(G.Create.defaults(), { outfit: null }); p.equipment = eq; p.pos = { x: 25, y: 25 }; p.tile = { x: 25, y: 25 }; return p; };
  const c0 = { x: 0, y: 0, w: 800, h: 600 }, sp = G.Map.toScreen(25, 25, c0), cam = { x: sp.x - 400, y: sp.y - 300, w: 800, h: 600, follow() {} };
  const run = p => { const a = rec(); G.Render.drawEntity(a.ctx, p, cam); return paints(a.calls); };
  const bare = run(mk({}));
  for (const id of ['kiem_kim', 'dao_moc', 'con_hoa']) assert.equal(run(mk({ weapon: { id } })), bare, id);
});
test('anim: Anim.look reports boots tier colour, armour sash and ring colours for the player', () => {
  const p = new E.Player({ tile: { x: 1, y: 1 } }); const none = G.Anim.look(p);
  assert.ok(!none.bootsOn && !none.sashOn && (!none.rings || none.rings.length === 0));
  const give = (slot, id) => { p.equipment[slot] = { id, uid: 'u' + id }; };
  give('boots', 'giay_co'); give('armor', 'phi_van_bao'); give('ring1', 'nhan_dong'); give('ring2', 'nhan_vang');
  const L = G.Anim.look(p);
  assert.ok(L.bootsOn && L.sashOn && L.rings.length === 2 && L.rings[0] !== L.rings[1]);
  const a = G.Anim.look(Object.assign(p, { equipment: { boots: { id: 'giay_co', uid: 'a' } } })).boots, b = G.Anim.look(Object.assign(p, { equipment: { boots: { id: 'hai_cuu_thien', uid: 'b' } } })).boots;
  assert.notEqual(a, b, 'a Lv80 boot looks different from a Lv1 boot');
});
