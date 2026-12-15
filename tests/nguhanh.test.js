// 10 ô trang bị và kích hoạt ngũ hành giữa các món (thuộc tính ẩn sáng lên khi món "mẹ" sinh ra hệ của món này).
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, I = G.Inventory, NH = G.NguHanh, D = G.Data;
const GEARSLOTS = ['weapon', 'helmet', 'armor', 'belt', 'boots', 'bracer', 'necklace', 'pendant', 'ring1', 'ring2'];
const mk = (level = 99) => { const p = new E.Player({ level }); p.inventory = p.inventory.map(() => null); return p; };
const put = (p, slot, id, el) => { p.equipment[slot] = { id, dur: D.Items[id].durability, el }; };

test('slots: ten gear slots plus the mount', () => {
  assert.deepEqual(E.SLOTS.filter(s => s !== 'mount').sort(), GEARSLOTS.slice().sort()); assert.ok(E.SLOTS.includes('mount'));
  assert.deepEqual(D.GearTypes.slice().sort(), ['armor', 'belt', 'boots', 'bracer', 'helmet', 'necklace', 'pendant', 'ring', 'weapon']);
});
test('items: belts, bracers and pendants exist from Lv1 to Lv80 and go into their own slot', () => {
  for (const type of ['belt', 'bracer', 'pendant']) {
    const list = Object.values(D.Items).filter(i => i.type === type).sort((a, b) => a.reqLevel - b.reqLevel);
    assert.ok(list.length >= 5, type); assert.equal(list[0].reqLevel, 1); assert.ok(list[list.length - 1].reqLevel >= 80, type);
    const p = mk(); assert.ok(I.add(p, list[0].id)); assert.deepEqual(I.equip(p, 0), { ok: true, slot: type });
  }
});
test('links: twenty arrows, every gear slot is fed by exactly two others and feeds exactly two', () => {
  assert.equal(NH.LINKS.length, 20);
  for (const s of GEARSLOTS) {
    assert.equal(NH.feeders(s).length, 2, s + ' in'); assert.equal(NH.LINKS.filter(([a]) => a === s).length, 2, s + ' out');
    assert.ok(!NH.feeders(s).includes(s));
  }
  assert.equal(new Set(NH.LINKS.map(l => l.join('>'))).size, 20, 'no duplicate arrow');
});
test('elements: generating cycle kim→thuy→moc→hoa→tho→kim', () => {
  assert.deepEqual(NH.GEN, { kim: 'thuy', thuy: 'moc', moc: 'hoa', hoa: 'tho', tho: 'kim' });
  for (const [a, b] of Object.entries(NH.GEN)) assert.equal(NH.MOTHER[b], a);
});
test('a new piece of gear gets an element; a weapon forged with an element keeps it', () => {
  const p = mk(), seen = new Set();
  for (let i = 0; i < 40; i++) { p.inventory = p.inventory.map(() => null); I.add(p, 'mu_vai'); const s = p.inventory[0]; assert.ok(NH.ELEMENTS.includes(NH.elementOf(s)), 'helmet has an element'); seen.add(NH.elementOf(s)); }
  assert.ok(seen.size >= 4, 'elements are varied: ' + [...seen]);
  p.inventory = p.inventory.map(() => null); I.add(p, 'kiem_kim'); assert.equal(NH.elementOf(p.inventory[0]), 'kim');
  p.inventory = p.inventory.map(() => null); I.add(p, 'hp_potion'); assert.equal(p.inventory[0].el, undefined, 'potions have no element');
});
test('activation: a hidden line lights up only when its feeder\'s element generates this piece\'s element', () => {
  const p = mk(), [f1, f2] = NH.feeders('helmet');
  put(p, 'helmet', 'mu_vai', 'thuy');
  assert.deepEqual(NH.active(p).helmet, [false, false], 'no feeders worn');
  put(p, f1, D.Items[firstOf(f1)].id, 'kim'); assert.deepEqual(NH.active(p).helmet, [true, false], 'kim generates thuy');
  put(p, f2, D.Items[firstOf(f2)].id, 'hoa'); assert.deepEqual(NH.active(p).helmet, [true, false], 'hoa does not generate thuy');
  p.equipment[f2].el = 'kim'; assert.deepEqual(NH.active(p).helmet, [true, true]);
  p.equipment[f1].dur = 0; assert.deepEqual(NH.active(p).helmet, [false, true], 'a broken feeder activates nothing');
  p.equipment.helmet.dur = 0; assert.deepEqual(NH.active(p).helmet, [false, false], 'a broken piece shows no hidden line');
});
function firstOf(slot) { const type = slot.startsWith('ring') ? 'ring' : slot; return Object.values(D.Items).filter(i => i.type === type).sort((a, b) => a.reqLevel - b.reqLevel)[0].id; }
test('activation: the hidden stats add to the bonus only while lit', () => {
  const p = mk(), [f1] = NH.feeders('armor'); put(p, 'armor', 'ao_vai', 'moc'); put(p, f1, firstOf(f1), 'hoa');
  const off = I.bonus(p); p.equipment[f1].el = 'thuy'; const on = I.bonus(p);
  const [stat] = NH.HIDDEN.armor, v = NH.hiddenValue(stat, D.Items.ao_vai.reqLevel);
  assert.ok(v > 0); const key = { dmg: 'dmgMax', acc: 'accuracy' }[stat] || stat;
  assert.ok(Math.abs((on[key] - off[key]) - v) < 1e-9, `${stat} +${v}: ${off[key]} -> ${on[key]}`);
});
test('activation: the lit count matches every generating arrow, out of twenty', () => {
  const p = mk(), el = {}; // đếm số dòng sáng phải khớp với từng mũi tên tương sinh
  const order = ['kim', 'thuy', 'moc', 'hoa', 'tho']; GEARSLOTS.forEach((s, i) => { el[s] = order[i % 5]; put(p, s, firstOf(s), el[s]); });
  let lit = 0; for (const s of GEARSLOTS) NH.feeders(s).forEach(f => { if (NH.GEN[el[f]] === el[s]) lit++; });
  assert.equal(NH.count(p), lit); assert.equal(NH.TOTAL, 20);
});
test('equip, unequip, the storage chest and saving keep a piece\'s element', () => {
  const p = mk(); I.add(p, 'dai_vai'); const el = p.inventory[0].el; assert.ok(el);
  I.equip(p, 0); assert.equal(p.equipment.belt.el, el); I.unequip(p, 'belt'); assert.equal(p.inventory.find(Boolean).el, el);
  const box = G.Chest.sanitize([{ id: 'dai_vai', qty: 1, dur: 10, el }]); assert.equal(box[0].el, el);
  assert.ok(NH.ELEMENTS.includes(G.Chest.sanitize([{ id: 'dai_vai', qty: 1, el: 'lua' }])[0].el), 'an unknown element is replaced by a real one');
  I.equip(p, p.inventory.findIndex(Boolean)); const back = G.Save.fromJSON(G.Save.serialize(p)); assert.equal(back.equipment.belt.el, el);
});
test('save: an old save gets elements on its gear and the three new empty slots', () => {
  const p = mk(20); p.equipment.helmet = { id: 'mu_vai', dur: 10 }; p.inventory[0] = { id: 'ao_vai', qty: 1, dur: 10 };
  const o = JSON.parse(G.Save.serialize(p)); o.v = 5; delete o.equipment.belt; delete o.equipment.bracer; delete o.equipment.pendant;
  const q = G.Save.fromJSON(JSON.stringify(o));
  assert.ok(NH.ELEMENTS.includes(q.equipment.helmet.el)); assert.ok(NH.ELEMENTS.includes(q.inventory[0].el));
  for (const s of ['belt', 'bracer', 'pendant']) assert.equal(q.equipment[s], null);
  assert.equal(G.Save.VERSION, 6);
});
test('tooltip: shows the element and both hidden lines, lit or waiting for the generating element', () => {
  const p = mk(); put(p, 'armor', 'ao_vai', 'moc'); const [f1, f2] = NH.feeders('armor'); put(p, f1, firstOf(f1), 'thuy');
  const t = I.tooltip(D.Items.ao_vai, p.equipment.armor, p, 'armor'), txt = t.lines.join('\n');
  assert.match(txt, /Ngũ hành: Mộc/); assert.match(txt, /✓/); assert.match(txt, /Thủy/);
  assert.match(txt, new RegExp('cần ' + NH.LABEL[f2] + ' hệ Thủy'));
});
test('bots and other players are shown with all ten slots and elements', () => {
  const g = G.CharInfo.gear('Kiem Khach', 90);
  for (const s of GEARSLOTS) { assert.ok(g[s], s); assert.ok(NH.ELEMENTS.includes(NH.elementOf(g[s])), s + ' element'); }
});
test('diagram: 10 nodes on two pentagons, 20 arrows lit exactly where the hidden line is active', () => {
  const p = mk(); put(p, 'ring2', 'nhan_bac', 'kim'); put(p, 'necklace', 'day_chuyen_ngoc', 'thuy'); put(p, 'weapon', 'kiem_kim', 'kim');
  const dg = NH.diagram(p, 200);
  assert.equal(dg.nodes.length, 10); assert.equal(dg.arrows.length, 20);
  for (const n of dg.nodes) { assert.ok(n.x >= 0 && n.x <= 200 && n.y >= 0 && n.y <= 200, n.slot); }
  assert.equal(new Set(dg.nodes.map(n => Math.round(n.x) + ',' + Math.round(n.y))).size, 10, 'không trùng chỗ');
  const nk = dg.nodes.find(n => n.slot === 'necklace'), hm = dg.nodes.find(n => n.slot === 'helmet');
  assert.equal(nk.el, 'thuy'); assert.equal(hm.el, null);
  const on = dg.arrows.filter(a => a.on).map(a => a.from + '>' + a.to);
  assert.deepEqual(on, ['ring2>necklace']);   // kim sinh thủy: dây chuyền sáng 1 dòng; thủy không sinh kim nên vũ khí không sáng
  assert.equal(dg.count, NH.count(p));
});
test('tooltip of a worn item opened from a copy (character panel) still shows its lit line', () => {
  const p = mk(); put(p, 'helmet', 'mu_vai', 'tho'); put(p, 'boots', 'giay_co', 'kim');
  const copy = Object.assign({ qty: 1 }, p.equipment.boots), t = I.tooltip(D.Items.giay_co, copy, p, 'boots');
  const i = NH.feeders('boots').indexOf('helmet');
  assert.ok(t.lines.some(l => l.startsWith('✓ ' + NH.STATNAME[NH.HIDDEN.boots[i]])), t.lines.join(' | '));
});
