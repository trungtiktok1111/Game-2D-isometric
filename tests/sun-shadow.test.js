// Bóng đổ theo một hướng nắng chung: bóng là hình của chính vật thể, ngả dọc trục ô của góc chiếu isometric (2:1), không phải đốm tròn.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), M = G.Map;
test('shadows fall along the isometric axis, back and to the right, shorter than the object', () => {
  for (const h of [10, 60, 200]) { const s = M.shadowAt(100, 300, 100, 300 - h), dx = s.x - 100, dy = s.y - 300;
    assert.ok(dx > 0 && dy < 0, 'direction ' + h); assert.ok(Math.abs(dy / dx + 0.5) < 1e-9, 'follows the 2:1 tile axis ' + dy / dx);
    const L = Math.hypot(dx, dy); assert.ok(L >= 0.5 * h && L <= 0.9 * h, 'length ' + L + ' for height ' + h); }
});
test('the foot of an object casts onto itself; parts below the ground line are not skewed', () => {
  assert.deepStrictEqual(M.shadowAt(100, 300, 120, 300), { x: 120, y: 300 }); assert.deepStrictEqual(M.shadowAt(100, 300, 90, 330), { x: 90, y: 330 });
});
test('a building casts from the middle of its footprint, a tree or a person from its foot', () => {
  const HH = G.Const.TILE_H / 2; assert.strictEqual(M.shadowBase({ fp: 3 }, { by: 500 }), 500 - 3 * HH);
  assert.strictEqual(M.shadowBase({ fp: 0 }, { by: 500 }), 500); assert.strictEqual(M.shadowBase({ fp: 2 }, { by: 500, anchored: true }), 500);
});
