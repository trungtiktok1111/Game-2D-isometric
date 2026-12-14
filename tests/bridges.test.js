// Cầu vòm gỗ bắc qua sông/suối: nước chảy liền dưới gầm cầu (nền vẫn là nước, thuyền đi qua được), nhưng người vẫn đi trên cầu được.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), Maps = G.Data.Maps;
test('arched bridges keep the water flowing underneath while staying walkable', () => {
  let n = 0; for (const id of ['lang_truc_lam', 'lang_ngu_ben']) { const m = Maps[id]; assert.ok(m.arches && m.arches.length >= 3, id + ' arches');
    for (const [x0, y0, x1, y1] of m.arches) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { n++; assert.strictEqual(m.ground[y][x], 3, id + ' land under the bridge at ' + x + ',' + y); assert.strictEqual(m.tiles[y][x], 4, id + ' bridge not walkable at ' + x + ',' + y); } }
  assert.ok(n > 40, 'bridge tiles ' + n);
});
test('the river under a bridge is one unbroken channel: water on both sides of the crossing along the flow', () => {
  for (const id of ['lang_truc_lam', 'lang_ngu_ben']) { const m = Maps[id];
    for (const [x0, y0, x1, y1, dir] of m.arches) { const alongX = dir ? dir === 'x' : x1 - x0 >= y1 - y0;   // cầu dài theo x thì nước chảy theo y
      const before = alongX ? [...Array(x1 - x0 + 1)].map((_, i) => [x0 + i, y0 - 1]) : [...Array(y1 - y0 + 1)].map((_, i) => [x0 - 1, y0 + i]);
      const after = alongX ? [...Array(x1 - x0 + 1)].map((_, i) => [x0 + i, y1 + 1]) : [...Array(y1 - y0 + 1)].map((_, i) => [x1 + 1, y0 + i]);
      const wet = a => a.filter(([x, y]) => m.ground[y][x] === 3).length / a.length; assert.ok(wet(before) > 0.6 && wet(after) > 0.6, id + ' bridge ' + [x0, y0, x1, y1] + ' not across a channel'); } }
});
