// Chỗ nối giữa các loại nền (cỏ, đất, đá, nước): đường viền mềm nối giữa các tâm ô, không còn răng cưa theo cạnh ô vuông.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), M = G.Map;
const field = (cells, k, x, y) => M.groundField((i, j) => cells(i, j), k, x, y);
test('ground blend: a staircase of tiles becomes a straight diagonal edge', () => {
  const stair = (i, j) => (i > j ? 1 : 0);   // ô x > y là đường đất: cạnh ô vuông thành bậc thang
  for (let t = -4; t <= 4; t += 0.125) { const f = field(stair, 1, t + 0.5, t); assert.ok(Math.abs(f - 0.5) <= 0.07, 'edge strays from the diagonal at ' + t + ': ' + f); }
  assert.ok(field(stair, 1, 3, 0) === 1 && field(stair, 1, 0, 3) === 0, 'inside and outside stay solid');
});
test('ground blend: a road one tile wide keeps its full width', () => {
  const road = (i, j) => (i === 0 ? 1 : 0);
  for (let y = -3; y <= 3; y += 0.25) { assert.ok(M.groundAlpha(field(road, 1, 0, y), 0) >= 0.99, 'road centre');
    for (const x of [-0.3, 0.3]) assert.ok(M.groundAlpha(field(road, 1, x, y), M.groundNoise(x, y)) > 0.5, 'road narrows at ' + x + ',' + y);
    for (const x of [-0.8, 0.8]) assert.ok(M.groundAlpha(field(road, 1, x, y), M.groundNoise(x, y)) < 0.5, 'road spills at ' + x + ',' + y); }
});
test('ground blend: higher layers nest inside lower ones (no gaps where three grounds meet)', () => {
  const r = (i, j) => Math.floor(Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 4);
  for (let n = 0; n < 2000; n++) { const x = (n * 0.37) % 20, y = (n * 0.61) % 20, nz = M.groundNoise(x, y);
    for (let k = 1; k < 3; k++) assert.ok(M.groundAlpha(field(r, k + 1, x, y), nz) <= M.groundAlpha(field(r, k, x, y), nz) + 1e-9, 'layer ' + (k + 1) + ' outside ' + k); }
});
test('ground blend: the edge wobbles a little (organic), never more than a third of a tile', () => {
  let lo = 1, hi = -1; for (let n = 0; n < 4000; n++) { const v = M.groundNoise(n * 0.173, n * 0.291); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  assert.ok(lo < -0.3 && hi > 0.3 && lo >= -1 && hi <= 1, lo + ' ' + hi);
  const stair = (i, j) => (i > j ? 1 : 0); for (let t = -4; t <= 4; t += 0.1) { assert.ok(M.groundAlpha(field(stair, 1, t + 0.5 + 0.34, t - 0.34), M.groundNoise(t, t)) === 1, 'wobble too wide');
    assert.ok(M.groundAlpha(field(stair, 1, t + 0.5 - 0.34, t + 0.34), M.groundNoise(t, t)) === 0, 'wobble too wide'); }
});
