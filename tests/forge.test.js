const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const F = G.Forge, I = G.Inventory, E = G.Entities, U = G.Util;
const mk = () => { const p = new E.Player({ level: 30 }); p.wallet.luong = 1e6; return p; };
const withWeapon = (p, id = 'kiem_kim', plus = 0) => { p.equipment.weapon = { id, dur: 70, plus }; return p; };
const rig = v => { const old = U.rand; U.rand = () => v; return () => { U.rand = old; }; };

test('forge: cost grows with plus and item level, needs huyen_tinh + luong', () => {
  const it = G.Data.Items.kiem_kim;
  const c0 = F.cost(0, it), c5 = F.cost(5, it);
  assert.ok(c5.luong > c0.luong); assert.ok(c5.stone > c0.stone); assert.equal(c0.stone, 1);
  assert.ok(F.cost(0, G.Data.Items.kiem_thai_cuc).luong > c0.luong);
});
test('forge: success rate falls from 100% and is bounded', () => {
  assert.equal(F.rate(0), 1); for (let i = 1; i < F.MAXPLUS; i++) assert.ok(F.rate(i) < F.rate(i - 1));
  assert.ok(F.rate(F.MAXPLUS - 1) > 0);
});
test('enhance: success consumes cost and raises plus', () => {
  const p = withWeapon(mk()); I.add(p, 'huyen_tinh', 5); const before = p.wallet.luong, rs = rig(0);
  const r = F.enhance(p, 'weapon'); rs();
  assert.equal(r.ok, true); assert.equal(r.success, true); assert.equal(p.equipment.weapon.plus, 1);
  assert.ok(p.wallet.luong < before); assert.equal(I.count(p, 'huyen_tinh'), 4);
});
test('enhance: refuses without stones, without money, on empty slot, on mount, at max', () => {
  const p = withWeapon(mk()); assert.equal(F.enhance(p, 'weapon').reason, 'stone');
  I.add(p, 'huyen_tinh', 5); p.wallet.luong = 0; assert.equal(F.enhance(p, 'weapon').reason, 'funds'); p.wallet.luong = 1e6;
  assert.equal(F.enhance(p, 'helmet').reason, 'empty');
  p.equipment.mount = { id: 'ngua_xich_tho', dur: 1 }; assert.equal(F.enhance(p, 'mount').reason, 'type');
  p.equipment.weapon.plus = F.MAXPLUS; I.add(p, 'huyen_tinh', 99); assert.equal(F.enhance(p, 'weapon').reason, 'max');
});
test('enhance failure: materials are lost; below the safe line plus stays, above it drops by one unless protected', () => {
  let p = withWeapon(mk(), 'kiem_kim', 2); I.add(p, 'huyen_tinh', 20); let rs = rig(0.999);
  let r = F.enhance(p, 'weapon'); rs(); assert.equal(r.success, false); assert.equal(p.equipment.weapon.plus, 2); assert.equal(I.count(p, 'huyen_tinh'), 20 - r.cost.stone);
  p = withWeapon(mk(), 'kiem_kim', F.SAFE + 1); I.add(p, 'huyen_tinh', 40); rs = rig(0.999);
  r = F.enhance(p, 'weapon'); rs(); assert.equal(p.equipment.weapon.plus, F.SAFE); assert.equal(r.dropped, true);
  p = withWeapon(mk(), 'kiem_kim', F.SAFE + 1); I.add(p, 'huyen_tinh', 40); I.add(p, 'manh_sach_ren', 9); rs = rig(0.999);
  r = F.enhance(p, 'weapon', { protect: true }); rs(); assert.equal(p.equipment.weapon.plus, F.SAFE + 1); assert.equal(r.dropped, false); assert.equal(I.count(p, 'manh_sach_ren'), 9 - F.PROTECT);
});
test('protect needs enough scrolls and is only taken when it is actually used', () => {
  const p = withWeapon(mk(), 'kiem_kim', 1); I.add(p, 'huyen_tinh', 9); I.add(p, 'manh_sach_ren', F.PROTECT);
  const rs = rig(0); const r = F.enhance(p, 'weapon', { protect: true }); rs(); assert.equal(r.ok, true);
  assert.equal(I.count(p, 'manh_sach_ren'), F.PROTECT, 'protection scrolls kept when the item is below the safe line or the attempt succeeds');
  const q = withWeapon(mk(), 'kiem_kim', F.SAFE + 1); I.add(q, 'huyen_tinh', 20); assert.equal(F.enhance(q, 'weapon', { protect: true }).reason, 'scroll');
});
test('plus multiplies weapon damage and armour stats in Inventory.bonus', () => {
  const p = withWeapon(mk(), 'kiem_kim', 0), b0 = I.bonus(p); p.equipment.weapon.plus = 5; const b5 = I.bonus(p);
  assert.ok(b5.dmgMax > b0.dmgMax && b5.dmgMin > b0.dmgMin);
  p.equipment.armor = { id: 'ao_giap', dur: 80, plus: 0 }; const d0 = I.bonus(p); p.equipment.armor.plus = 10; const d10 = I.bonus(p);
  assert.ok(d10.def > d0.def && d10.hp > d0.hp);
});
test('plus and gem survive equip and unequip', () => {
  const p = mk(); p.inventory[0] = { id: 'kiem_kim', qty: 1, dur: 60, plus: 4, gem: 'ngoc_do_2' };
  assert.equal(I.equip(p, 0).ok, true); assert.equal(p.equipment.weapon.plus, 4); assert.equal(p.equipment.weapon.gem, 'ngoc_do_2');
  assert.equal(I.unequip(p, 'weapon'), true); const s = p.inventory.find(x => x && x.id === 'kiem_kim'); assert.equal(s.plus, 4); assert.equal(s.gem, 'ngoc_do_2');
});
test('swapping equipment keeps the old piece plus', () => {
  const p = withWeapon(mk(), 'kiem_kim', 6); p.inventory[0] = { id: 'dao_moc', qty: 1, dur: 80 }; p.level = 30;
  assert.equal(I.equip(p, 0).ok, true); assert.equal(p.inventory[0].id, 'kiem_kim'); assert.equal(p.inventory[0].plus, 6); assert.equal(p.equipment.weapon.plus || 0, 0);
});
test('tooltip shows +N and gem line', () => {
  const t = I.tooltip(G.Data.Items.kiem_kim, { id: 'kiem_kim', dur: 60, plus: 3, gem: 'ngoc_do_1' });
  assert.ok(t.title.startsWith('+3 ')); assert.ok(t.lines.some(l => /Ngọc/.test(l)));
  assert.equal(I.tooltip(G.Data.Items.kiem_kim, { id: 'kiem_kim', dur: 60 }).title, G.Data.Items.kiem_kim.name);
});
test('gems: 5 kinds x 3 tiers exist with rising value', () => {
  for (const k of ['do', 'lam', 'luc', 'tim', 'vang']) { let prev = 0; for (let t = 1; t <= 3; t++) { const g = G.Data.Items[`ngoc_${k}_${t}`]; assert.ok(g, k + t); assert.equal(g.type, 'gem'); assert.ok(g.gem.value > prev); prev = g.gem.value; } }
});
test('socket: places gem, replaces older one, adds its bonus', () => {
  const p = withWeapon(mk()); I.add(p, 'ngoc_do_1', 2); const base = I.bonus(p);
  let r = F.socket(p, 'weapon', 'ngoc_do_1'); assert.equal(r.ok, true); assert.equal(p.equipment.weapon.gem, 'ngoc_do_1'); assert.equal(I.count(p, 'ngoc_do_1'), 1);
  const one = I.bonus(p); assert.ok(one.dmgMax > base.dmgMax && one.dmgMin > base.dmgMin);
  I.add(p, 'ngoc_do_2', 1); r = F.socket(p, 'weapon', 'ngoc_do_2'); assert.equal(r.ok, true); assert.equal(r.replaced, 'ngoc_do_1'); assert.ok(I.bonus(p).dmgMax > one.dmgMax);
  p.equipment.armor = { id: 'ao_giap', dur: 50 }; I.add(p, 'ngoc_luc_1', 1); const h0 = I.bonus(p).hp; F.socket(p, 'armor', 'ngoc_luc_1'); assert.ok(I.bonus(p).hp > h0);
});
test('socket: rejects missing gem, empty slot, mount, and funds', () => {
  const p = withWeapon(mk()); assert.equal(F.socket(p, 'weapon', 'ngoc_do_1').reason, 'gem');
  I.add(p, 'ngoc_do_1', 1); assert.equal(F.socket(p, 'helmet', 'ngoc_do_1').reason, 'empty');
  p.wallet.luong = 0; assert.equal(F.socket(p, 'weapon', 'ngoc_do_1').reason, 'funds');
  p.equipment.mount = { id: 'ngua_xich_tho', dur: 1 }; p.wallet.luong = 1e6; assert.equal(F.socket(p, 'mount', 'ngoc_do_1').reason, 'type');
  assert.equal(F.socket(p, 'weapon', 'hp_potion').reason, 'gem');
});
test('combine: 3 gems of one tier become 1 of the next, top tier cannot combine', () => {
  const p = mk(); I.add(p, 'ngoc_lam_1', 7); const r = F.combine(p, 'ngoc_lam_1'); assert.equal(r.ok, true); assert.equal(I.count(p, 'ngoc_lam_1'), 4); assert.equal(I.count(p, 'ngoc_lam_2'), 1);
  assert.equal(F.combine(p, 'ngoc_lam_3').reason, 'top'); const q = mk(); I.add(q, 'ngoc_lam_1', 2); assert.equal(F.combine(q, 'ngoc_lam_1').reason, 'count');
  assert.equal(F.combine(q, 'hp_potion').reason, 'gem');
});
test('combine reuses a slot freed by the consumed gems, but refuses (keeping gems) when truly full', () => {
  const full = () => { const p = mk(); p.inventory = p.inventory.map((_, i) => ({ id: 'huyen_tinh', qty: 99 })); return p; };
  let p = full(); p.inventory[0] = { id: 'ngoc_lam_1', qty: 3 }; assert.equal(F.combine(p, 'ngoc_lam_1').ok, true); assert.equal(I.count(p, 'ngoc_lam_2'), 1); assert.equal(I.count(p, 'ngoc_lam_1'), 0);
  p = full(); p.inventory[0] = { id: 'ngoc_lam_1', qty: 5 }; const r = F.combine(p, 'ngoc_lam_1'); assert.equal(r.ok, false); assert.equal(r.reason, 'bagFull'); assert.equal(I.count(p, 'ngoc_lam_1'), 5);
});
test('save keeps plus and gem; garbage values are cleaned', () => {
  const p = withWeapon(mk(), 'kiem_kim', 3); p.equipment.weapon.gem = 'ngoc_do_2'; const store = {}; const st = { setItem: (k, v) => { store[k] = v; }, getItem: k => store[k] || null };
  G.Save.save(p, st); const q = G.Save.load(st); assert.equal(q.equipment.weapon.plus, 3); assert.equal(q.equipment.weapon.gem, 'ngoc_do_2');
  p.equipment.weapon.plus = 999; p.equipment.weapon.gem = 'hack'; G.Save.save(p, st); const r = G.Save.load(st); assert.ok(r.equipment.weapon.plus <= F.MAXPLUS); assert.equal(r.equipment.weapon.gem, null);
});
test('NPC thợ rèn exists in town with dialogue that opens the forge', () => {
  assert.ok(G.Data.Maps.duongchau.npcs.some(n => n.id === 'tho_ren')); assert.ok(G.Data.Npcs.tho_ren);
  const n = G.Dialogue.open('tho_ren', mk()); assert.ok(n && n.options.some(o => o.action === 'openForge'));
});
test('gems drop from monsters and chests can give gems', () => {
  assert.ok(Object.values(G.Data.Monsters).some(m => m.drops.some(d => /^ngoc_/.test(d.item))));
  assert.ok(G.Data.Shops && Object.values(G.Data.Shops).some(s => s.stock.some(e => e.item === 'ngoc_do_1')));
});
