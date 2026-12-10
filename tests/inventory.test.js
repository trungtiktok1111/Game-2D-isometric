const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const I = G.Inventory, E = G.Entities;
const mk = (level = 10) => new E.Player({ level });
test('add stacks across slots', () => {
  const p = mk(); assert.equal(I.add(p, 'hp_potion', 120), true);
  assert.deepEqual(p.inventory.filter(Boolean).map(s => s.qty), [99, 21]);
  assert.equal(I.add(p, 'hp_potion', 10), true); assert.equal(p.inventory[1].qty, 31);
});
test('full bag rejects add atomically and emits bagFull', () => {
  const p = mk(); for (let i = 0; i < 36; i++) p.inventory[i] = { id: 'huyen_tinh', qty: 99 };
  const snap = JSON.stringify(p.inventory); let fired = 0; const f = () => fired++; G.Events.on('bagFull', f);
  assert.equal(I.add(p, 'hp_potion', 1), false); assert.equal(I.add(p, 'huyen_tinh', 1), false);
  G.Events.off('bagFull', f); assert.equal(JSON.stringify(p.inventory), snap); assert.equal(fired, 2);
});
test('add partial overflow is refused without losing items', () => {
  const p = mk(); for (let i = 0; i < 35; i++) p.inventory[i] = { id: 'huyen_tinh', qty: 99 }; p.inventory[35] = { id: 'hp_potion', qty: 90 };
  assert.equal(I.add(p, 'hp_potion', 20), false); assert.equal(p.inventory[35].qty, 90);
});
test('equip blocked by level, item stays in bag', () => {
  const p = mk(5); p.inventory[0] = { id: 'dao_moc', qty: 1, dur: 80 };
  assert.deepEqual(I.equip(p, 0), { ok: false, reason: 'level' }); assert.equal(p.inventory[0].id, 'dao_moc'); assert.equal(p.equipment.weapon, null);
});
test('equip rejects non-equipable', () => { const p = mk(); I.add(p, 'hp_potion', 1); assert.equal(I.equip(p, 0).reason, 'type'); });
test('equip swaps old item back to same slot', () => {
  const p = mk(10); p.equipment.weapon = { id: 'kiem_go', dur: 50 }; p.inventory[0] = { id: 'kiem_kim', qty: 1, dur: 70 };
  assert.equal(I.equip(p, 0).ok, true); assert.equal(p.equipment.weapon.id, 'kiem_kim'); assert.equal(p.inventory[0].id, 'kiem_go'); assert.equal(p.inventory[0].dur, 50);
});
test('rings fill ring1 then ring2', () => {
  const p = mk(10); I.add(p, 'nhan_dong', 1); I.add(p, 'nhan_dong', 1);
  I.equip(p, 0); I.equip(p, 1); assert.ok(p.equipment.ring1 && p.equipment.ring2);
});
test('bonus sums gear and takes element from weapon', () => {
  const p = mk(40); p.equipment.weapon = { id: 'kiem_thuy', dur: 80 }; p.equipment.armor = { id: 'ao_vai', dur: 50 };
  const b = I.bonus(p); assert.equal(b.element, 'thuy'); assert.equal(b.dmgMin, G.Data.Items.kiem_thuy.dmgMin); assert.equal(b.def, G.Data.Items.ao_vai.def); assert.ok(b.hp > 0);
  assert.equal(p.maxHp(), 100 + 20 * 39 + b.hp);
});
test('broken gear gives no bonus', () => {
  const p = mk(40); p.equipment.weapon = { id: 'kiem_thuy', dur: 0 }; assert.equal(I.bonus(p).dmgMin, 0);
});
test('wear reduces weapon durability', () => { const p = mk(); p.equipment.weapon = { id: 'kiem_go', dur: 10 }; I.wear(p); assert.ok(p.equipment.weapon.dur < 10); });
test('tooltip lists durability, requirements and element', () => {
  const t = I.tooltip(G.Data.Items.kiem_thuy, { dur: 50 });
  assert.ok(t.lines.some(l => l.startsWith('Độ bền: 50/'))); assert.ok(t.lines.some(l => l.startsWith('Yêu cầu cấp')));
  assert.ok(t.lines.some(l => l.startsWith('Thuộc tính Ngũ hành: Thủy'))); assert.ok(t.lines.some(l => l.startsWith('Sát thương nhỏ nhất')));
});
test('unequip fails when bag full and keeps item worn', () => {
  const p = mk(10); p.equipment.weapon = { id: 'kiem_kim', dur: 70 }; for (let i = 0; i < 36; i++) p.inventory[i] = { id: 'huyen_tinh', qty: 99 };
  assert.equal(I.unequip(p, 'weapon'), false); assert.equal(p.equipment.weapon.id, 'kiem_kim');
});
test('unequip returns item with durability', () => {
  const p = mk(10); p.equipment.weapon = { id: 'kiem_kim', dur: 33 }; assert.equal(I.unequip(p, 'weapon'), true); assert.equal(I.findItem(p, 'kiem_kim') >= 0, true); assert.equal(p.inventory[0].dur, 33);
});
test('potion heals and is consumed', () => {
  const p = mk(10); I.add(p, 'hp_potion', 2); p.hp = 10; assert.equal(I.useItem(p, 0).ok, true); assert.ok(p.hp > 10); assert.equal(p.inventory[0].qty, 1);
});
test('chest not consumed when bag is full', () => {
  const p = mk(10); for (let i = 0; i < 35; i++) p.inventory[i] = { id: 'huyen_tinh', qty: 99 }; p.inventory[35] = { id: 'ruong_dong_sat', qty: 1 };
  const r = I.useItem(p, 35); assert.equal(r.ok, false); assert.equal(p.inventory[35].qty, 1);
});
test('mount toggle and speed', () => {
  const p = mk(10); assert.equal(G.Mount.toggle(p), false); assert.equal(G.Mount.speedMultiplier(p), 1);
  p.equipment.mount = { id: 'ngua_xich_tho', dur: 1 }; assert.equal(G.Mount.toggle(p), true); assert.equal(G.Mount.speedMultiplier(p), 1.6);
  I.unequip(p, 'mount'); assert.equal(p.mounted, false); assert.equal(G.Mount.speedMultiplier(p), 1);
});
test('potions heal a share of maximum health on top of the flat amount, so they stay useful at high level', () => {
  const heal = lv => { const p = mk(lv); I.add(p, 'hp_potion', 1); p.hp = 1; I.useItem(p, 0); return p.hp - 1; };
  const h1 = heal(1), h30 = heal(30), h60 = heal(60);
  assert.equal(h1, 99, 'level 1: a full heal, capped by max hp');
  assert.ok(h30 > 120 + 100 && h60 > h30 + 100, `heals grow with level: ${h1} ${h30} ${h60}`);
  const mp = lv => { const p = mk(lv); I.add(p, 'mp_potion', 1); p.mp = 0; I.useItem(p, 0); return p.mp; };
  assert.ok(mp(60) > mp(10) + 80, 'mana potions scale too');
});
