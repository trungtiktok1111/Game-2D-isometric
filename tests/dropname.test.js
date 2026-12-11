// Vật phẩm rơi dưới đất phải hiện tên (kèm số lượng nếu > 1); nhiều món chồng một ô thì tên xếp lên nhau, không đè.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), R = G.Render;
const rec = () => { const texts = []; const ctx = new Proxy({}, { get: (t, k) => k === 'fillText' ? (s, x, y) => texts.push({ s, x, y }) : k === 'measureText' ? s => ({ width: String(s).length * 6 }) : (t[k] !== undefined ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); return { ctx, texts }; };
const cam = { x: 0, y: 0, w: 800, h: 600 };
test('ground drops: the item name is drawn over the item', () => {
  const { ctx, texts } = rec(); R.beginDrops(); R.drawDrop(ctx, { item: 'huyen_tinh', qty: 1, tile: { x: 10, y: 10 } }, cam);
  assert.ok(texts.some(t => t.s === G.Data.Items.huyen_tinh.name), 'name drawn: ' + JSON.stringify(texts.map(t => t.s)));
});
test('ground drops: a stack shows its quantity', () => {
  const { ctx, texts } = rec(); R.beginDrops(); R.drawDrop(ctx, { item: 'huyen_tinh', qty: 5, tile: { x: 10, y: 10 } }, cam);
  assert.ok(texts.some(t => t.s === G.Data.Items.huyen_tinh.name + ' ×5'), JSON.stringify(texts.map(t => t.s)));
});
test('ground drops: several items on one tile stack their names instead of overlapping', () => {
  const { ctx, texts } = rec(); R.beginDrops(); for (const item of ['huyen_tinh', 'kiem_go', 'giay_co']) R.drawDrop(ctx, { item, qty: 1, tile: { x: 10, y: 10 } }, cam);
  const ys = texts.filter(t => Object.values(G.Data.Items).some(i => i.name === t.s)).map(t => t.y); assert.equal(new Set(ys).size, 3, 'distinct heights ' + ys);
});
