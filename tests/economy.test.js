const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const X = G.Economy, I = G.Inventory, E = G.Entities;
const mk = (name = 'A') => new E.Player({ name, level: 10 });
const fill = p => { for (let i = 0; i < 36; i++) p.inventory[i] = { id: 'huyen_tinh', qty: 99 }; };
test('spend/earn basics', () => {
  const p = mk(); X.earn(p, 'xu', 5); assert.equal(X.balance(p, 'xu'), 22);
  assert.equal(X.spend(p, 'xu', 100), false); assert.equal(X.balance(p, 'xu'), 22);
  assert.equal(X.spend(p, 'xu', -5), false); assert.equal(X.spend(p, 'xu', 0), false); assert.equal(X.balance(p, 'xu'), 22);
  assert.equal(X.spend(p, 'xu', 22), true); assert.equal(X.balance(p, 'xu'), 0); assert.equal(X.spend(p, 'bogus', 1), false);
});
test('buy deducts price and adds item', () => {
  const p = mk(); const r = X.buy(p, 'tapHoa', 'hp_potion', 3);
  assert.equal(r.ok, true); assert.equal(p.wallet.luong, 58130 - 90); assert.equal(I.count(p, 'hp_potion'), 3);
});
test('buy with kimBinh uses shop price override', () => {
  const p = mk(); assert.equal(X.buy(p, 'tapHoa', 'ngua_bach_long', 1).ok, true); assert.equal(p.wallet.kimBinh, 10);
});
test('buy fails on funds, unknown and bag full without charging', () => {
  const p = mk(); assert.equal(X.buy(p, 'tapHoa', 'ruong_hong_anh', 1).reason, 'funds'); assert.equal(p.wallet.kimBinh, 40);
  assert.equal(X.buy(p, 'tapHoa', 'kiem_go', 1).reason, 'unknown'); assert.equal(X.buy(p, 'nope', 'hp_potion', 1).reason, 'unknown');
  fill(p); assert.equal(X.buy(p, 'tapHoa', 'hp_potion', 1).reason, 'bagFull'); assert.equal(p.wallet.luong, 58130);
});
test('sell pays 25% in luong', () => {
  const p = mk(); I.add(p, 'hp_potion', 4); const r = X.sell(p, 0, 4);
  assert.equal(r.ok, true); assert.equal(r.gained, Math.floor(30 * 0.25 * 4)); assert.equal(p.wallet.luong, 58130 + r.gained); assert.equal(I.count(p, 'hp_potion'), 0);
  assert.equal(X.sell(p, 0, 1).ok, false);
});
test('market list/buy transfers item and money', () => {
  const a = mk('A'), b = mk('B'); I.add(a, 'huyen_tinh', 3); X.Market.listings.length = 0;
  const l = X.Market.list(a, 0, 500, 'luong', 2); assert.equal(l.ok, true); assert.equal(I.count(a, 'huyen_tinh'), 1);
  assert.equal(X.Market.buy(b, l.id).ok, true); assert.equal(I.count(b, 'huyen_tinh'), 2); assert.equal(b.wallet.luong, 58130 - 500); assert.ok(a.wallet.luong > 58130);
  assert.equal(X.Market.buy(b, l.id).reason, 'gone');
});
test('market refuses own listing, bad price, funds and full bag', () => {
  const a = mk('A'), b = mk('B'); I.add(a, 'huyen_tinh', 1); X.Market.listings.length = 0;
  assert.equal(X.Market.list(a, 0, 0, 'luong').ok, false); assert.equal(X.Market.list(a, 0, 10, 'bogus').ok, false);
  const l = X.Market.list(a, 0, 90000, 'luong'); assert.equal(X.Market.buy(a, l.id).reason, 'own');
  assert.equal(X.Market.buy(b, l.id).reason, 'funds');
  const c = mk('C'); fill(c); assert.equal(X.Market.buy(c, l.id).ok === false, true); assert.equal(c.wallet.luong, 58130); assert.equal(X.Market.listings.length, 1);
});
test('bots keep market bounded and never crash', () => {
  const p = mk(); X.Market.listings.length = 0;
  for (let i = 0; i < 3000; i++) { X.Market.tickBots(1, p); assert.ok(X.Market.listings.length <= 30); }
  assert.ok(X.Market.appraise(G.Data.Items.kiem_kim) > 0);
});
test('market cancel returns item, rejects strangers and full bags', () => {
  const a = mk('A'), b = mk('B'); I.add(a, 'huyen_tinh', 3); X.Market.listings.length = 0;
  const l = X.Market.list(a, 0, 100, 'luong', 3); assert.equal(X.Market.cancel(b, l.id).ok, false);
  fill(a); assert.equal(X.Market.cancel(a, l.id).ok, false); assert.equal(X.Market.listings.length, 1);
  a.inventory[0] = null; assert.equal(X.Market.cancel(a, l.id).ok, true); assert.equal(X.Market.listings.length, 0); assert.equal(I.count(a, 'huyen_tinh') >= 3, true);
});
