const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const fs = require('fs'), path = require('path');
const G = loadGame();
const S = G.Sprites, E = G.Entities;

test('sprites: atlas metadata is complete and the PNG really has that size', () => {
  const m = G.Data.Sprites.thieulam; assert.equal(m.cols, 10); assert.equal(m.rows, 8); assert.equal(m.idle.length, 8);
  for (const i of m.idle) assert.ok(Number.isInteger(i) && i >= 0 && i < m.cols);
  const f = path.join(__dirname, '..', m.file), b = fs.readFileSync(f);
  assert.equal(b.slice(1, 4).toString(), 'PNG'); assert.equal(b.readUInt32BE(16), m.cols * m.frameW); assert.equal(b.readUInt32BE(20), m.rows * m.frameH);
  assert.ok(m.footX > 0 && m.footX < m.frameW && m.footY > 0 && m.footY <= m.frameH);
});
test('sprites: rect picks the right cell for direction row and frame column, wrapping and clamping', () => {
  const m = G.Data.Sprites.thieulam, r = S.rect('thieulam', 2, 3); assert.deepEqual(r, { sx: 3 * m.frameW, sy: 2 * m.frameH, sw: m.frameW, sh: m.frameH });
  assert.deepEqual(S.rect('thieulam', 10, 13), S.rect('thieulam', 2, 3), 'direction and frame wrap around'); assert.deepEqual(S.rect('thieulam', -1, -1), S.rect('thieulam', 7, 9));
  assert.equal(S.rect('nope', 0, 0), null);
});
test('sprites: skin is chosen from the outfit look or Thiếu Lâm membership, only for players', () => {
  const p = new E.Player({ name: 'A' }); assert.equal(S.skinFor(p), null);
  p.look = Object.assign(G.Create.defaults(), { outfit: 'thieulam' }); assert.equal(S.skinFor(p), 'thieulam');
  p.look = G.Create.defaults(); p.sect = 'thieulam'; assert.equal(S.skinFor(p), 'thieulam'); p.sect = 'vodang'; assert.equal(S.skinFor(p), null);
  assert.equal(S.skinFor({ isMonster: true, sect: 'thieulam' }), null); assert.equal(S.skinFor(null), null);
});
test('sprites: look validation accepts the outfit option but not arbitrary strings', () => {
  const d = G.Create.defaults(); assert.equal(G.Create.validateLook(Object.assign({}, d, { outfit: 'thieulam' })), true); assert.equal(G.Create.validateLook(Object.assign({}, d, { outfit: 'basic' })), true);
  assert.equal(G.Create.validateLook(Object.assign({}, d, { outfit: '../../x' })), false); assert.equal(G.Create.validateLook(d), true);
});
test('sprites: pose - running loops the cycle, idle holds the idle frame, melee plays the cycle once', () => {
  const m = G.Data.Sprites.thieulam;
  const a = S.pose({ name: 'walk', p: 0 }, 2, 0), b = S.pose({ name: 'walk', p: 0 }, 2, 1 / m.fps); assert.equal(a.frame, 0); assert.equal(b.frame, 1);
  assert.equal(S.pose({ name: 'walk', p: 0 }, 2, m.cols / m.fps).frame, 0, 'loops after one full cycle'); assert.ok(S.pose({ name: 'walk', p: 0 }, 2, 123.456).frame < m.cols);
  assert.equal(S.pose({ name: 'idle', p: 0 }, 3, 5).frame, m.idle[3]); assert.equal(S.pose({ name: 'hit', p: 0.2 }, 3, 5).frame, m.idle[3]);
  const k0 = S.pose({ name: 'attack', p: 0, move: 'punch' }, 0, 9), k1 = S.pose({ name: 'attack', p: 0.99, move: 'punch' }, 0, 9); assert.equal(k0.frame, 0); assert.equal(k1.frame, m.cols - 1);
  assert.ok(S.pose({ name: 'attack', p: 0.5, move: 'punch' }, 0, 1).lean > 0); assert.equal(S.pose({ name: 'idle', p: 0 }, 0, 1).lean, 0);
  assert.ok(Math.abs(S.pose({ name: 'idle', p: 0 }, 0, 0.8).squash - 1) < 0.03);
});
test('sprites: draw is safe before the image has loaded and in node (no Image)', () => {
  const ctx = new Proxy({}, { get: () => () => {} }); assert.equal(S.ready('thieulam'), false); assert.equal(S.draw(ctx, 'thieulam', 0, { frame: 0, lean: 0, squash: 1 }), false);
  assert.doesNotThrow(() => S.load('thieulam'));
});
test('sprites: draw scales by drawScale and anchors the foot point at the origin', () => {
  const calls = []; const ctx = new Proxy({}, { get: (t, k) => (...a) => { if (k === 'drawImage') calls.push(a); } });
  S._inject('thieulam', { width: 1440, height: 1152 }); assert.equal(S.ready('thieulam'), true);
  assert.equal(S.draw(ctx, 'thieulam', 2, { frame: 4, lean: 0, squash: 1 }), true); const m = G.Data.Sprites.thieulam, c = calls[0];
  assert.deepEqual(c.slice(1, 5), [4 * m.frameW, 2 * m.frameH, m.frameW, m.frameH]); assert.equal(c[5], -m.footX * m.drawScale); assert.equal(c[6], -m.footY * m.drawScale); assert.equal(c[7], m.frameW * m.drawScale);
  S._inject('thieulam', null);
});
test('sprites: render draws the monk sprite for a Thiếu Lâm player and falls back to the procedural body without it', () => {
  const p = new E.Player({ name: 'Tang', level: 20 }); p.sect = 'thieulam'; let n = 0; const ctx = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (k === 'drawImage' ? () => { n++; } : (typeof t[k] !== 'undefined' ? t[k] : () => {})), set: (t, k, v) => { t[k] = v; return true; } });
  G.Map.load('duongchau'); p.pos = { x: 25, y: 25 }; p.tile = { x: 25, y: 25 }; const c0 = { x: 0, y: 0, w: 800, h: 600 }, sp = G.Map.toScreen(25, 25, c0), cam = { x: sp.x - 400, y: sp.y - 300, w: 800, h: 600, follow() {} };
  assert.doesNotThrow(() => G.Render.drawEntity(ctx, p, cam)); assert.equal(n, 0, 'image not loaded yet -> procedural fallback');
  S._inject('thieulam', { width: 1440, height: 1152 }); assert.doesNotThrow(() => G.Render.drawEntity(ctx, p, cam)); assert.ok(n >= 1, 'sprite drawn once loaded'); S._inject('thieulam', null);
});
