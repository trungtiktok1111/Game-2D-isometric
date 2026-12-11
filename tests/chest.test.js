const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const C = G.Chest, I = G.Inventory, E = G.Entities, S = G.Save, T = G.Travel;
const mk = () => new E.Player({ name: 'A', level: 10 });
const near = p => { G.Map.load('duongchau'); const n = G.Data.Maps.duongchau.npcs.find(n => n.id === 'ruong_chua_do'); p.tile = { x: n.x + 1, y: n.y }; p.pos = { x: n.x + 1, y: n.y }; p.mapId = 'duongchau'; };
const far = p => { G.Map.load('duongchau'); p.tile = { x: 2, y: 2 }; p.pos = { x: 2, y: 2 }; };
const fillBag = p => { for (let i = 0; i < p.inventory.length; i++) p.inventory[i] = { id: 'huyen_tinh', qty: 99 }; };
test('chest: Lạc Hà Thành has a "Rương Chứa Đồ" NPC on a walkable tile, with its own dialogue', () => {
  const m = G.Data.Maps.duongchau, n = m.npcs.find(n => n.id === 'ruong_chua_do'); assert.ok(n); assert.ok(m.tiles[n.y][n.x] !== 3 && m.tiles[n.y][n.x] !== 4);
  assert.equal(G.Data.Npcs.ruong_chua_do.name, 'Rương Chứa Đồ'); assert.ok(G.Dialogue.open('ruong_chua_do')); assert.equal(G.Nav.NPCNAME.ruong_chua_do, 'Rương Chứa Đồ');
});
test('chest: a new player has an empty 48-slot chest and the setting survives save/load', () => {
  const p = mk(); assert.equal(G.Const.CHEST, 48); assert.equal(p.chest.length, 48); assert.ok(p.chest.every(s => s === null)); assert.equal(p.lastTown, 'duongchau');
  near(p); I.add(p, 'hp_potion', 5); assert.ok(C.deposit(p, I.findItem(p, 'hp_potion'), 5).ok);
  const q = S.fromJSON(S.serialize(p)); assert.equal(q.chest.length, 48); assert.equal(q.chest.find(s => s).id, 'hp_potion'); assert.equal(q.chest.find(s => s).qty, 5); assert.equal(q.lastTown, 'duongchau');
});
test('save: version 3, v2 saves migrate to an empty chest, bad chest data is cleaned', () => {
  assert.ok(S.VERSION >= 3); assert.equal(S.migrate({ v: 2, level: 3 }).v, S.VERSION);
  const o = JSON.parse(S.serialize(mk())); o.v = 2; delete o.chest; delete o.lastTown; const q = S.fromJSON(JSON.stringify(o)); assert.equal(q.chest.length, 48); assert.equal(q.lastTown, 'duongchau');
  const b = JSON.parse(S.serialize(mk())); b.chest = [{ id: 'khong_co', qty: 3 }, { id: 'hp_potion', qty: 9999 }, { id: 'hp_potion', qty: -4 }, 7, null]; b.lastTown = 'huongthuy'; const r = S.fromJSON(JSON.stringify(b));
  assert.equal(r.chest.length, 48); assert.equal(r.chest[0], null); assert.equal(r.chest[1].qty, G.Data.Items.hp_potion.stack); assert.equal(r.chest[2], null); assert.equal(r.chest[3], null); assert.equal(r.lastTown, 'duongchau');
  const c = JSON.parse(S.serialize(mk())); c.chest = 'xx'; assert.equal(S.fromJSON(JSON.stringify(c)).chest.length, 48);
});
test('chest: deposit moves items from the bag into the chest, only next to a chest point', () => {
  const p = mk(); I.add(p, 'hp_potion', 8); const i = I.findItem(p, 'hp_potion');
  far(p); assert.equal(C.deposit(p, i, 3).reason, 'far'); assert.equal(I.count(p, 'hp_potion'), 8);
  near(p); const r = C.deposit(p, i, 3); assert.ok(r.ok); assert.equal(I.count(p, 'hp_potion'), 5); assert.equal(C.count(p, 'hp_potion'), 3);
  assert.equal(C.deposit(p, i, 99).ok, false); assert.equal(C.deposit(p, 30, 1).ok, false);
});
test('chest: withdrawing is possible ONLY at a chest point (not in the field, not far from the chest)', () => {
  const p = mk(); near(p); I.add(p, 'hp_potion', 4); C.deposit(p, I.findItem(p, 'hp_potion'), 4); const ci = p.chest.findIndex(s => s);
  far(p); assert.equal(C.withdraw(p, ci, 4).reason, 'far'); assert.equal(C.count(p, 'hp_potion'), 4);
  G.Map.load('huongthuy'); p.mapId = 'huongthuy'; assert.equal(C.withdraw(p, ci, 1).reason, 'far');
  near(p); assert.ok(C.withdraw(p, ci, 4).ok); assert.equal(C.count(p, 'hp_potion'), 0); assert.equal(I.count(p, 'hp_potion'), 4);
});
test('chest: stacks merge, full chest / full bag refuse without losing anything', () => {
  const p = mk(); near(p); I.add(p, 'hp_potion', 10); C.deposit(p, I.findItem(p, 'hp_potion'), 4); C.deposit(p, I.findItem(p, 'hp_potion'), 6);
  assert.equal(p.chest.filter(s => s).length, 1); assert.equal(C.count(p, 'hp_potion'), 10);
  const q = mk(); near(q); I.add(q, 'hp_potion', 1); for (let i = 0; i < 48; i++) q.chest[i] = { id: 'huyen_tinh', qty: 99 };
  assert.equal(C.deposit(q, I.findItem(q, 'hp_potion'), 1).reason, 'full'); assert.equal(I.count(q, 'hp_potion'), 1);
  const r = mk(); near(r); r.chest[0] = { id: 'hp_potion', qty: 2 }; fillBag(r); assert.equal(C.withdraw(r, 0, 2).reason, 'bagFull'); assert.equal(r.chest[0].qty, 2);
});
test('chest: durability, enhancement and gems travel with the item', () => {
  const p = mk(); near(p); I.add(p, 'kiem_kim', 1); const i = I.findItem(p, 'kiem_kim'); p.inventory[i].dur = 17; p.inventory[i].plus = 3; p.inventory[i].gem = 'ngoc_do_1';
  assert.ok(C.deposit(p, i, 1).ok); const c = p.chest.find(s => s); assert.equal(c.dur, 17); assert.equal(c.plus, 3); assert.equal(c.gem, 'ngoc_do_1');
  assert.ok(C.withdraw(p, p.chest.indexOf(c), 1).ok); const b = p.inventory[I.findItem(p, 'kiem_kim')]; assert.equal(b.dur, 17); assert.equal(b.plus, 3); assert.equal(b.gem, 'ngoc_do_1');
});
test('chest: depositing in a town sets it as the Hồi Thành Phù destination', () => {
  const p = mk(); p.lastTown = 'khac'; near(p); I.add(p, 'hp_potion', 1); C.deposit(p, 0, 1); assert.equal(T.lastTown(p), 'duongchau');
});
test('chest: the personal token and scroll can be stored too, but the bag stays the only place you can use them from', () => {
  const p = mk(); near(p); I.add(p, 'thong_thien_lenh', 1); assert.ok(C.deposit(p, I.findItem(p, 'thong_thien_lenh'), 1).ok); assert.equal(I.count(p, 'thong_thien_lenh'), 0); assert.equal(T.tele(p, 'huongthuy', 'duongchau').reason, 'noToken');
});
