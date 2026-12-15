// Mọi món trang bị (10 ô: vũ khí, mũ, áo, thắt lưng, giày, hộ uyển, dây chuyền, ngọc bội, nhẫn) có icon vẽ riêng đã duyệt trong assets/ui/items.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const fs = require('fs'), path = require('path');
const G = loadGame();
test('every gear item has its own painted icon file', () => {
  const gear = Object.values(G.Data.Items).filter(i => G.Data.GearTypes.includes(i.type)), miss = gear.filter(i => !fs.existsSync(path.join(__dirname, '..', 'assets/ui/items', i.id + '.webp')));
  assert.equal(miss.length, 0, 'missing: ' + miss.map(i => i.id));
});
test('belts, bracers and pendants show their painted icon', () => {
  for (const it of Object.values(G.Data.Items).filter(i => ['belt', 'bracer', 'pendant'].includes(i.type))) assert.equal(G.ArtIcons.source(it), 'assets/ui/items/' + it.id + '.webp', it.id);
});
