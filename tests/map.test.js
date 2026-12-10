const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
G.Map.load('huongthuy');
const cam = { x: 120, y: 340, w: 800, h: 600 };
test('toTile inverts toScreen', () => {
  for (const [x, y] of [[7, 9], [0, 0], [25, 3], [33, 41]]) {
    const s = G.Map.toScreen(x, y, cam); const t = G.Map.toTile(s.x, s.y, cam);
    assert.deepEqual([t.x, t.y], [x, y]);
  }
});
test('isWalkable out of bounds is false', () => {
  assert.equal(G.Map.isWalkable(-1, 3), false); assert.equal(G.Map.isWalkable(3, 999), false);
  assert.equal(G.Map.isWalkable(G.Map.current.spawn.x, G.Map.current.spawn.y), true);
});
function adjacent(a, b) { return Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1; }
test('findPath to walkable tile', () => {
  const sp = G.Map.current.spawn; const goal = { x: 20, y: 20 };
  assert.ok(G.Map.isWalkable(goal.x, goal.y));
  const p = G.Map.findPath(sp, goal);
  assert.ok(p.length > 0);
  let prev = sp;
  for (const n of p) { assert.ok(G.Map.isWalkable(n.x, n.y)); assert.ok(adjacent(prev, n)); prev = n; }
});
test('findPath to wall ends on walkable tile near wall', () => {
  const m = G.Map.current; let wall = null;
  for (let y = 10; y < 20 && !wall; y++) for (let x = 6; x < 20; x++) if (m.tiles[y][x] === 3) { wall = { x, y }; break; }
  assert.ok(wall, 'found wall');
  const p = G.Map.findPath(m.spawn, wall);
  assert.ok(p.length > 0);
  const end = p[p.length - 1]; assert.ok(G.Map.isWalkable(end.x, end.y));
  assert.ok(Math.max(Math.abs(end.x - wall.x), Math.abs(end.y - wall.y)) <= 3);
});
test('findPath handles out-of-bounds and same tile', () => {
  const sp = G.Map.current.spawn;
  assert.ok(Array.isArray(G.Map.findPath(sp, { x: -5, y: -5 })));
  assert.ok(Array.isArray(G.Map.findPath(sp, { x: 9999, y: 9999 })));
  assert.deepEqual(G.Map.findPath(sp, sp), []);
});
test('no diagonal corner cutting through walls', () => {
  const p = G.Map.findPath(G.Map.current.spawn, { x: 30, y: 40 }); let prev = G.Map.current.spawn;
  for (const n of p) { if (n.x !== prev.x && n.y !== prev.y) { assert.ok(G.Map.isWalkable(n.x, prev.y) && G.Map.isWalkable(prev.x, n.y)); } prev = n; }
});
test('camera follows and resizes', () => {
  G.Camera.resize(1000, 700); G.Camera.follow({ x: 10, y: 10 });
  const s = G.Map.toScreen(10, 10, G.Camera);
  assert.ok(Math.abs(s.x - 500) < 1 && Math.abs(s.y - 350) < 40);
});
test('minimap is drawn like the world (isometric diamond): every tile and corner of every map lands inside the canvas, in the same left/right/up/down order as on screen', () => {
  for (const id of Object.keys(G.Data.Maps)) {
    const m = G.Data.Maps[id], gm = G.Map.minimapGeom(m, 220, 132);
    for (const [x, y] of [[0, 0], [m.w, 0], [0, m.h], [m.w, m.h], [m.w / 2, m.h / 2]]) { const p = gm.project(x, y); assert.ok(p.x >= 0 && p.x <= 220 && p.y >= 0 && p.y <= 132, id + ' ' + x + ',' + y + ' -> ' + p.x + ',' + p.y); }
    const a = gm.project(0, 0), r = gm.project(m.w, 0), l = gm.project(0, m.h), b = gm.project(m.w, m.h), c = gm.project(m.w / 2, m.h / 2);
    assert.ok(a.y < r.y && a.y < l.y && b.y > r.y && l.x < a.x && a.x < r.x, id + ': diamond orientation'); assert.ok(Math.abs(c.x - 110) < 1.5 && Math.abs(c.y - 66) < 1.5, id + ': centred');
    const e = gm.project(5, 5), f = gm.project(6, 5), g2 = gm.project(5, 6); assert.ok(f.x > e.x && f.y > e.y && g2.x < e.x && g2.y > e.y, id + ': +x goes right-down, +y goes left-down, like toScreen');
  }
});
