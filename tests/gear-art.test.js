// Mọi món trang bị (vũ khí, mũ, áo, giày, dây chuyền, nhẫn) có icon vẽ riêng đã duyệt trong assets/ui/items.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const fs = require('fs'), path = require('path');
const G = loadGame();
test('every gear item has its own painted icon file', () => {
  const gear = Object.values(G.Data.Items).filter(i => ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'].includes(i.type)), miss = gear.filter(i => !fs.existsSync(path.join(__dirname, '..', 'assets/ui/items', i.id + '.webp')));
  assert.equal(miss.length, 0, 'missing: ' + miss.map(i => i.id));
});
