// Mặt nước thật: nông sát bờ (sáng, trong) → sâu giữa dòng (sẫm), màu theo khí hậu vùng.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), M = G.Map;
test('distance to shore: 1 on the water tiles at the bank, growing toward mid-stream, capped', () => {
  const wet = (i, j) => i >= 0 && i < 9;   // dòng nước rộng 9 ô theo x
  const D = M.shoreDist(wet, -2, 0, 11, 3, 4), at = (i, j) => D.d[(j - D.y0) * D.w + (i - D.x0)];
  assert.strictEqual(at(-1, 1), 0, 'land'); assert.strictEqual(at(0, 1), 1, 'bank'); assert.strictEqual(at(8, 1), 1, 'far bank');
  assert.ok(at(1, 1) === 2 && at(2, 1) === 3 && at(4, 1) === 4, 'grows: ' + [at(1, 1), at(2, 1), at(3, 1), at(4, 1)]);
});
test('water tone: shallow water is lighter than deep water, and every climate keeps water blue-green', () => {
  const lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  for (const th of ['grass', 'sand', 'snow']) { const s = M.waterTone(0, th), d = M.waterTone(1, th);
    assert.ok(lum(s) > lum(d) + 30, th + ' shallow ' + s + ' deep ' + d); assert.ok(d[2] > d[0] && s[2] > s[0], th + ' blue'); }
});
