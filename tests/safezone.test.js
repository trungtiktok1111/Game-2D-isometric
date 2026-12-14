// Khu an toàn: hình chữ nhật (thôn, sơn môn) hoặc vùng ô lưới bất kỳ (thành thần thú: tường đi theo dáng thân).
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), PL = G.Places;
const rect = { x0: 10, y0: 20, x1: 30, y1: 40 };
// vùng lưới 4×4 ô, mỗi ô 10×10; chỉ ô (1,0) [x10..19,y0..9] và (2,1) [x20..29,y10..19] thuộc khu an toàn; khung bao x10..29, y0..19
const cells = { x0: 10, y0: 0, x1: 29, y1: 19, g: 10, n: 4, cells: '0100' + '0010' + '0000' + '0000' };
test('safe zone: a rectangle keeps working as before', () => {
  assert.strictEqual(PL.inSafe(rect, 10, 20), true); assert.strictEqual(PL.inSafe(rect, 30, 40), true); assert.strictEqual(PL.inSafe(rect, 31, 40), false);
  assert.strictEqual(PL.safeGap(rect, 35, 30), 5); assert.strictEqual(PL.safeGap(rect, 20, 30), 0);
});
test('safe zone: a cell region only covers its own cells, not the whole bounding box', () => {
  assert.strictEqual(PL.inSafe(cells, 15, 5), true); assert.strictEqual(PL.inSafe(cells, 25, 15), true);
  assert.strictEqual(PL.inSafe(cells, 25, 5), false, 'inside the box but not a safe cell'); assert.strictEqual(PL.inSafe(cells, 15, 15), false); assert.strictEqual(PL.inSafe(cells, 5, 5), false);
  assert.strictEqual(PL.safeGap(cells, 15, 25), 6, 'below the region'); assert.strictEqual(PL.safeGap(cells, 15, 5), 0); assert.strictEqual(PL.safeGap(cells, 15, 10), 1, 'just under cell (1,0)');
});
test('safe zone: the current map answers safeAt from its cell region', () => {
  const Maps = G.Data.Maps, id = '__cells_test', t = Array.from({ length: 40 }, () => new Array(40).fill(0));
  Maps[id] = { id, name: 'x', w: 40, h: 40, tiles: t, ground: t, props: [], portals: [], npcs: [], monsterSpawns: [], spawn: { x: 15, y: 5 }, safe: false, safeZone: cells };
  G.Map.load(id); assert.strictEqual(G.Map.safeAt({ x: 15, y: 5 }), true); assert.strictEqual(G.Map.safeAt({ x: 25, y: 5 }), false); delete Maps[id]; G.Map.load('duongchau');
});
