// Trang bị thường (không thuộc bộ) phải mua được bằng lượng ở Tạp Hóa — người chơi giàu không bị kẹt với Kiếm Gỗ vì không rơi đúng món.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), D = G.Data, GEAR = ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'];
const stock = D.Shops.tapHoa.stock, normal = Object.values(D.Items).filter(i => GEAR.includes(i.type) && !i.set && (i.reqLevel || 1) >= 10);
test('shop: every non-set piece of gear from Lv10 up is sold for luong', () => {
  for (const i of normal) { const s = stock.find(x => x.item === i.id); assert.ok(s, i.id + ' (Lv' + i.reqLevel + ') is not sold'); assert.equal(s.cur, 'luong', i.id); }
});
test('shop: gear prices follow the level — about 150–400 kills of income per piece, and a Lv99 with 1.6 million luong can buy the best weapon', () => {
  const income = L => 5 + 6 * L;
  for (const i of normal) { const s = stock.find(x => x.item === i.id), price = s.price || i.price; assert.ok(price >= income(i.reqLevel) * 99 && price <= income(i.reqLevel) * 401, `${i.id} costs ${price} vs ${income(i.reqLevel)} luong per kill`); }
  const w = stock.find(x => x.item === 'kiem_do_long'); assert.ok(w && (w.price || D.Items.kiem_do_long.price) <= 1600000);
});
test('shop: buying a weapon takes the luong and puts it in the bag', () => {
  const p = new G.Entities.Player({ name: 'T', level: 99 }); p.wallet.luong = 2e6; const s = stock.find(x => x.item === 'kiem_thuy'), before = p.wallet.luong;
  const r = G.Economy.buy(p, 'tapHoa', 'kiem_thuy'); assert.ok(r.ok, JSON.stringify(r)); assert.ok(G.Inventory.count(p, 'kiem_thuy') >= 1); assert.ok(p.wallet.luong < before);
});
