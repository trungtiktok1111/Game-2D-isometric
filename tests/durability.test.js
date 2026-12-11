// Độ bền: vũ khí không được hỏng trong một buổi chơi bình thường, hỏng thì phải báo và sửa được ở Thợ Rèn.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), I = G.Inventory, E = G.Entities;
const mk = (id = 'kiem_go') => { const p = new E.Player(); p.level = 30; p.wallet.luong = 0; I.add(p, id, 1); I.equip(p, I.findItem(p, id)); return p; };
const W = p => p.equipment.weapon;
test('weapon still works after 3000 hits (a long grinding session)', () => {
  const p = mk(); for (let i = 0; i < 3000; i++) I.wear(p);
  assert.ok(W(p).dur > 0, 'dur ' + W(p).dur); assert.ok(I.bonus(p).dmgMax > 0);
});
test('repairCost is 0 for fresh gear and grows with damage', () => {
  const p = mk(); assert.equal(I.repairCost(p), 0); W(p).dur = 0; const c = I.repairCost(p); assert.ok(c > 0);
  W(p).dur = G.Data.Items[W(p).id].durability / 2; assert.ok(I.repairCost(p) < c && I.repairCost(p) > 0);
});
test('repair restores a broken weapon and charges luong', () => {
  const p = mk(); W(p).dur = 0; const need = I.repairCost(p); G.Economy.earn(p, 'luong', need + 7);
  const r = I.repair(p); assert.ok(r.ok && r.cost === need, JSON.stringify(r));
  assert.equal(W(p).dur, G.Data.Items[W(p).id].durability); assert.equal(G.Economy.balance(p, 'luong'), 7); assert.ok(I.bonus(p).dmgMax > 0);
});
test('repair with too little luong changes nothing', () => {
  const p = mk(); W(p).dur = 0; const r = I.repair(p); assert.ok(!r.ok && r.reason === 'funds'); assert.equal(W(p).dur, 0);
});
test('repair with nothing worn out is a free no-op', () => {
  const p = mk(); const r = I.repair(p); assert.ok(r.ok && r.cost === 0);
});
test('warns once at low durability and once when the weapon breaks', () => {
  const p = mk(), msgs = [], old = G.Chat.system; G.Chat.system = t => msgs.push(t);
  try { const max = G.Data.Items[W(p).id].durability; W(p).dur = max * 0.2 + 0.03; for (let i = 0; i < 10; i++) I.wear(p); const low = msgs.length; W(p).dur = 0.03; for (let i = 0; i < 10; i++) I.wear(p);
    assert.equal(low, 1, 'low warning ' + msgs); assert.equal(msgs.length, 2, 'broken warning ' + msgs); assert.ok(/hỏng/.test(msgs[1])); } finally { G.Chat.system = old; }
});
test('Thợ Rèn offers repair', () => {
  const n = G.Dialogue.open('tho_ren', new E.Player()); assert.ok(n.options.some(o => o.action === 'repairAll'), JSON.stringify(n.options));
});
