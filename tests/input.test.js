const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const In = G.Input, E = G.Entities;
const mem = () => { const s = {}; return { setItem: (k, v) => { s[k] = String(v); }, getItem: k => (k in s ? s[k] : null), removeItem: k => { delete s[k]; } }; };
G.Map.load('huongthuy');

test('input: default hotkeys have no duplicates and never use WASD/arrows/digits/Enter/Escape', () => {
  In.reset(); const codes = Object.values(In.bindings()); assert.equal(new Set(codes).size, codes.length);
  for (const c of codes) assert.ok(!In.isReserved(c), c);
  assert.equal(In.actionFor('KeyI'), 'inventory'); assert.equal(In.actionFor('KeyH'), 'auto'); assert.equal(In.actionFor('KeyJ'), 'assist'); assert.equal(In.actionFor('KeyW'), null);
});
test('input: rebind moves a key, swaps on conflict, rejects reserved and unknown actions', () => {
  In.reset(); assert.deepEqual(In.rebind('inventory', 'KeyN'), { ok: true, swapped: null }); assert.equal(In.actionFor('KeyN'), 'inventory'); assert.equal(In.actionFor('KeyI'), null);
  const r = In.rebind('skills', 'KeyN'); assert.equal(r.ok, true); assert.equal(r.swapped, 'inventory'); assert.equal(In.actionFor('KeyN'), 'skills'); assert.equal(In.actionFor('KeyK'), 'inventory');
  assert.equal(In.rebind('skills', 'KeyW').ok, false); assert.equal(In.rebind('skills', 'ArrowUp').ok, false); assert.equal(In.rebind('skills', 'Digit3').ok, false); assert.equal(In.rebind('bogus', 'KeyQ').ok, false); assert.equal(In.rebind('skills', 'not a code').ok, false);
  In.reset(); assert.equal(In.actionFor('KeyK'), 'skills');
});
test('input: bindings persist and bad stored data falls back to defaults', () => {
  const st = mem(); In.reset(); In.rebind('pet', 'KeyQ'); assert.equal(In.save(st), true);
  In.reset(); In.load(st); assert.equal(In.actionFor('KeyQ'), 'pet');
  st.setItem(In.KEY, '{"pet":"KeyW","inventory":"KeyQ","skills":5}'); In.reset(); In.load(st); assert.equal(In.actionFor('KeyW'), null); assert.equal(In.actionFor('KeyK'), 'skills'); assert.equal(new Set(Object.values(In.bindings())).size, Object.keys(In.bindings()).length);
  st.setItem(In.KEY, 'not json'); In.reset(); In.load(st); assert.equal(In.actionFor('KeyI'), 'inventory'); assert.equal(In.save({ setItem() { throw new Error('x'); } }), false);
});
test('input: movement keys map to screen directions then to isometric tile steps', () => {
  const v = (...k) => In.moveVec(new Set(k));
  assert.deepEqual(v('KeyW'), { x: 0, y: -1 }); assert.deepEqual(v('ArrowDown'), { x: 0, y: 1 }); assert.deepEqual(v('KeyA', 'KeyD'), { x: 0, y: 0 }); assert.deepEqual(v('KeyW', 'KeyD'), { x: 1, y: -1 });
  assert.deepEqual(In.tileStep({ x: 0, y: -1 }), { x: -1, y: -1 }); assert.deepEqual(In.tileStep({ x: 1, y: 0 }), { x: 1, y: -1 }); assert.deepEqual(In.tileStep({ x: 0, y: 1 }), { x: 1, y: 1 }); assert.deepEqual(In.tileStep({ x: -1, y: 0 }), { x: -1, y: 1 });
  assert.deepEqual(In.tileStep({ x: 1, y: -1 }), { x: 0, y: -1 }); assert.deepEqual(In.tileStep({ x: 0, y: 0 }), { x: 0, y: 0 });
  const cam = { x: 0, y: 0, w: 800, h: 600 }, a = G.Map.toScreen(10, 10, cam), b = G.Map.toScreen(10 + In.tileStep({ x: 0, y: -1 }).x, 10 + In.tileStep({ x: 0, y: -1 }).y, cam); assert.ok(b.y < a.y, 'W goes up the screen');
});
test('input: walkTarget picks a walkable neighbour, slides along walls, null when boxed in', () => {
  const p = new E.Player({ tile: { x: 10, y: 10 } }); assert.deepEqual(In.walkTarget(p, { x: 1, y: 1 }), { x: 11, y: 11 });
  p.teleport({ x: 1, y: 1 }); const t = In.walkTarget(p, { x: -1, y: -1 }); assert.equal(t, null, 'border wall ahead');
  let y = 5; while (!(G.Map.isWalkable(1, y) && G.Map.isWalkable(1, y + 1))) y++;
  p.teleport({ x: 1, y }); const s = In.walkTarget(p, { x: -1, y: 1 }); assert.deepEqual(s, { x: 1, y: y + 1 }, 'slides along the wall');
  assert.equal(In.walkTarget(p, { x: 0, y: 0 }), null);
});
test('input: touch stick has a dead zone, clamps to unit length, and reports direction', () => {
  assert.deepEqual(In.stickVec(3, 2, 50), { x: 0, y: 0 }); const a = In.stickVec(40, 0, 50); assert.ok(a.x > 0.7 && Math.abs(a.y) < 1e-9);
  const b = In.stickVec(500, 500, 50); assert.ok(Math.abs(Math.hypot(b.x, b.y) - 1) < 1e-9); const c = In.stickVec(0, -45, 50); assert.ok(c.y < -0.8);
  assert.deepEqual(In.snap8({ x: 0.1, y: -0.95 }), { x: 0, y: -1 }); assert.deepEqual(In.snap8({ x: 0.7, y: 0.7 }), { x: 1, y: 1 }); assert.deepEqual(In.snap8({ x: 0, y: 0 }), { x: 0, y: 0 });
});
