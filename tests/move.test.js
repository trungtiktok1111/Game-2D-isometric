const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const fs = require('fs'), path = require('path');
const G = loadGame(), M = G.Move;
const mk = (x = 20, y = 25) => { G.Map.load('duongchau'); const p = new G.Entities.Player({ name: 'T', tile: { x, y } }); p.tile = { x, y }; p.pos = { x, y }; return p; };
const css = fs.readFileSync(path.join(__dirname, '..', 'css/ui.css'), 'utf8');
const barColor = k => (css.match(new RegExp('\\.bar\\.' + k + ' i\\{background:linear-gradient\\((#[0-9a-f]+)')) || [])[1];
const hue = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r > g && r > b ? 'red' : b > r && b > g ? 'blue' : g > r && g > b ? 'green' : '?'; };
test('bars: sinh lực is red, nội lực blue, thể lực green', () => { assert.equal(hue(barColor('hp')), 'red'); assert.equal(hue(barColor('mp')), 'blue'); assert.equal(hue(barColor('sp')), 'green'); });
test('sprint: 1.5x speed while stamina lasts, drains stamina, stops at 0 and cannot restart until some has regenerated', () => {
  const p = mk(), walk = p.speedMul(); p.stamina = 100; p.path = [{ x: 30, y: 25 }];
  M.tick(p, 1, true); assert.ok(p.sprint); assert.ok(Math.abs(p.speedMul() / walk - M.SPRINT_MUL) < 1e-9); assert.ok(p.stamina < 100 && p.stamina > 80);
  for (let i = 0; i < 20; i++) M.tick(p, 1, true); assert.equal(p.stamina >= 0, true); assert.ok(!p.sprint, 'out of breath'); assert.equal(p.speedMul(), walk);
  M.tick(p, 0.1, true); assert.ok(!p.sprint, 'still winded right away');
  p.stamina = 100; M.tick(p, 0.1, true); assert.ok(p.sprint);
});
test('sprint costs nothing when standing still, and stamina regenerates faster at rest than when walking', () => {
  const p = mk(); p.stamina = 50; M.tick(p, 1, true); assert.ok(!p.sprint); const rest = p.stamina; assert.ok(rest > 50);
  const q = mk(); q.stamina = 50; q.path = [{ x: 30, y: 25 }]; M.tick(q, 1, false); assert.ok(q.stamina > 50 && q.stamina < rest);
});
test('leap (phi thân): hops 4 tiles over obstacles for 30 stamina, 1.5s cooldown, lands on a walkable tile', () => {
  const p = mk(); p.facing = 0; p.stamina = 100; const r = M.leap(p, 1, 0);   // hướng +x
  assert.ok(r.ok); assert.equal(p.stamina, 100 - M.LEAP_COST); assert.ok(p.leap);
  for (let i = 0; i < 60 && p.leap; i++) M.tick(p, 0.02, false);
  assert.ok(!p.leap); assert.deepEqual(p.tile, { x: 24, y: 25 }); assert.ok(G.Map.isWalkable(p.tile.x, p.tile.y));
  assert.equal(M.leap(p, 1, 0).reason, 'cooldown'); M.tick(p, 1.6, false); p.stamina = 10; assert.equal(M.leap(p, 1, 0).reason, 'stamina');
});
test('leap passes over a wall but never lands inside one, and refuses when nothing ahead is open', () => {
  const p = mk(), m = G.Map.current, saved = m.tiles[25].slice(); try {
    for (let x = 19; x <= 30; x++) m.tiles[25][x] = 0; m.tiles[25][22] = 3; m.tiles[25][23] = 3; p.stamina = 100;
    assert.ok(M.leap(p, 1, 0).ok); for (let i = 0; i < 60 && p.leap; i++) M.tick(p, 0.02, false); assert.deepEqual(p.tile, { x: 24, y: 25 }, 'over the wall');
    const q = mk(); for (let x = 21; x <= 30; x++) m.tiles[25][x] = 3; q.stamina = 100; assert.equal(M.leap(q, 1, 0).reason, 'blocked'); assert.equal(q.stamina, 100, 'no stamina lost on a failed leap');
  } finally { m.tiles[25] = saved; }
});
test('server accepts the top sprint/leap speeds (mounted sprint, a 4 tile hop in 0.4s)', () => {
  const hub = fs.readFileSync(path.join(__dirname, '..', 'server/hub.js'), 'utf8'); const v = +hub.match(/MAX_SPEED: (\d+)/)[1];
  assert.ok(v >= 4 * 1.6 * M.SPRINT_MUL + 0.5, 'mounted sprint ' + v); assert.ok(v >= 4 / M.LEAP_SEC, 'leap');
});
