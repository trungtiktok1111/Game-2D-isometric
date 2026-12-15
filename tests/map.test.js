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
test('minimap shows the game screen as a rectangle centred on the camera, at the minimap scale', () => {
  const f = { x: 20, y: 30 }, v = G.Map.minimapView(220, 132, f), W = G.Const.TILE_W / 2, H = G.Const.TILE_H / 2, cam = { x: (f.x - f.y) * W, y: (f.x + f.y + 1) * H, w: 1280, h: 720 };
  const r = v.viewRect(cam); assert.ok(Math.abs(r.w - 1280 * v.k) < 1e-9 && Math.abs(r.h - 720 * v.k) < 1e-9, 'rectangle = screen size x minimap scale');
  assert.ok(Math.abs(r.x + r.w / 2 - 110) < 1e-6 && Math.abs(r.y + r.h / 2 - 66) < 1e-6, 'camera on the player => rectangle centred in the box');
  const nb = G.Map.mmSize(false, 1280, 720), bb = G.Map.mmSize(true, 1280, 720); assert.ok(nb.w >= 0.11 * 1280 && nb.w <= 0.15 * 1280 && Math.abs(nb.w / nb.h - 1280 / 720) < 0.05, 'normal box is a small corner widget with the screen aspect: ' + nb.w + 'x' + nb.h); assert.ok(Math.abs(bb.w / nb.w - 2) < 0.05 && Math.abs(bb.h / nb.h - 2) < 0.05, 'big box is twice the normal one in each direction'); assert.ok(bb.w <= 0.3 * 1280, 'big box stays under 30% of the window width: ' + bb.w);
  const o = v.viewRect({ x: cam.x + 500, y: cam.y, w: 1280, h: 720 }); assert.ok(Math.abs(o.x - r.x - 500 * v.k) < 1e-9, 'rectangle follows the camera');
});
test('minimap is a window onto the real scene around the player: the player is at its centre, it sees 1.5 game screens, and a bigger box sees proportionally more at the same scale', () => {
  const K = G.Map.MM_K, f = { x: 20, y: 30 }, v = G.Map.minimapView(220, 132, f), c = v.project(f.x, f.y), W = G.Const.TILE_W / 2, H = G.Const.TILE_H / 2;
  assert.ok(Math.abs(c.x - 110) < 1e-6 && Math.abs(c.y - 66) < 1e-6, 'focus tile (its centre) sits in the middle of the box');
  const e = v.project(f.x + 1, f.y), d = v.project(f.x, f.y + 1); assert.ok(e.x > c.x && e.y > c.y && d.x < c.x && d.y > c.y, 'same orientation as the game screen');
  assert.ok(Math.abs((e.x - c.x) - W * K) < 1e-9 && Math.abs((e.y - c.y) - H * K) < 1e-9, 'tiles keep the world proportions');
  for (const [vw, vh] of [[1280, 720], [1555, 745], [1920, 1080]]) {
    const n = G.Map.mmSize(false, vw, vh), b2 = G.Map.mmSize(true, vw, vh), k = G.Map.mmScale(vw, vh);
    assert.ok(Math.abs(n.w / k / vw - 1.5) < 0.02 && Math.abs(n.h / k / vh - 1.5) < 0.02, `normal minimap sees 1.5x the game screen each way at ${vw}x${vh}: ${n.w / k / vw} x ${n.h / k / vh}`);
    assert.ok(Math.abs(b2.w / k / vw - 3) < 0.06 && Math.abs(b2.h / k / vh - 3) < 0.06, 'big box (twice as big, same scale) sees twice as much');
    if (vw <= 1555) assert.ok(k > 0.075 && k < 0.095, `like the reference game the box is ~13% of the screen width, scene shrunk ~11x: k=${k}`);
  }
  const big = G.Map.minimapView(440, 264, f); assert.ok(Math.abs((440 / big.k) / (220 / v.k) - 2) < 1e-9 && big.k === v.k, 'twice the box, twice the view, same scale');
  const far = G.Map.minimapView(220, 132, { x: 40, y: 10 }); assert.ok(far.x0 > v.x0, 'the window follows the player');
});
test('minimap scene built before the scenery art finished loading is rebuilt once the art is ready', () => {
  const M = G.Map;
  assert.ok(M.sceneStale(null, true), 'no scene yet: build one');
  assert.ok(!M.sceneStale({ ready: true }, true), 'scene built with all art: keep it');
  assert.ok(M.sceneStale({ ready: false }, true), 'scene built with placeholders, art now loaded: rebuild it');
  assert.ok(!M.sceneStale({ ready: false }, false), 'art still loading: do not rebuild every frame');
});
test('minimap marker colours follow the reference game: party green, other players red, monsters purple', () => {
  const C = G.Map.MM_COLORS, hue = c => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return { r, g, b }; };
  const gr = hue(C.party), rd = hue(C.player), pu = hue(C.monster), bo = hue(C.boss);
  assert.ok(gr.g > 180 && gr.g > gr.r + 80 && gr.g > gr.b + 80, 'party members are green');
  assert.ok(rd.r > 200 && rd.r > rd.g + 120 && rd.r > rd.b + 120, 'other players are red');
  assert.ok(pu.b > 180 && pu.r > 100 && pu.g < pu.b - 80 && pu.g < pu.r, 'monsters are purple');
  assert.ok(bo.b > 180 && bo.r > 100 && bo.g < bo.b - 100, 'bosses are purple too (just drawn bigger)');
  assert.ok(new Set([C.party, C.player, C.monster]).size === 3, 'three distinct colours');
  assert.ok(G.Map.mmColor({ isParty: true }) === C.party && G.Map.mmColor({}) === C.player && G.Map.mmColor({ isMonster: true }) === C.monster && G.Map.mmColor({ isBoss: true }) === C.boss, 'mmColor picks the colour from the entity');
});
test('minimap: a point on the small map turns back into the tile drawn there', () => {
  const G = globalThis.Game, M = G.Map, focus = { x: 40.5, y: 22.5 }, k = 1 / 11;
  for (const [tx, ty] of [[40, 22], [10, 60], [55, 3], [0, 0]]) {
    const v = M.minimapView(260, 146, focus, k), q = v.project(tx + 0.5, ty + 0.5), t = M.minimapTile(260, 146, focus, k, q.x, q.y);
    assert.deepEqual([t.x, t.y], [tx, ty]);
  }
});
