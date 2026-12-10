const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const D = G.Data, I = G.Inventory, E = G.Entities, Items = D.Items;
const SLOTS = ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'];
const gear = () => Object.values(Items).filter(i => SLOTS.includes(i.type));
const TIERS = [10, 20, 30, 40, 50, 60, 70, 80, 90];
const mk = (level = 90) => new E.Player({ level });

test('gear: weapons, helmets, armour and boots exist for every ten-level tier from 10 to 90', () => {
  for (const slot of ['weapon', 'helmet', 'armor', 'boots']) for (const t of TIERS) {
    const found = gear().filter(i => i.type === slot && Math.floor(i.reqLevel / 10) * 10 === t);
    assert.ok(found.length >= 1, `${slot} tier ${t}`);
  }
  assert.ok(gear().filter(i => i.type === 'necklace').length >= 5 && gear().filter(i => i.type === 'ring').length >= 5);
  assert.deepEqual(D.GearTiers, TIERS);
});
test('gear: a higher required level always means stronger stats within a slot', () => {
  for (const slot of SLOTS) {
    const list = gear().filter(i => i.type === slot).sort((a, b) => a.reqLevel - b.reqLevel), key = slot === 'weapon' ? 'dmgMax' : 'def';
    for (let i = 1; i < list.length; i++) if (list[i].reqLevel > list[i - 1].reqLevel) assert.ok(list[i][key] > list[i - 1][key], `${list[i].id} (${list[i].reqLevel}) beats ${list[i - 1].id} (${list[i - 1].reqLevel})`);
  }
});
test('gear: every piece the player can wear has a name, an icon and a price, and is equipable at its level', () => {
  for (const it of gear()) {
    assert.ok(it.name && it.icon && it.price > 0, it.id);
    const p = mk(it.reqLevel); I.add(p, it.id, 1); assert.equal(I.equip(p, 0).ok, true, `${it.id} equips at level ${it.reqLevel}`);
    const q = mk(Math.max(1, it.reqLevel - 1)); if (it.reqLevel > 1) { I.add(q, it.id, 1); assert.equal(I.equip(q, 0).reason, 'level', it.id); }
  }
});
test('sets: six 3-piece sets (helmet, armour, boots) at levels 20/40/60/70/80/90', () => {
  const ids = Object.keys(D.Sets); assert.equal(ids.length, 6);
  for (const [sid, s] of Object.entries(D.Sets)) {
    assert.ok(s.name && s.bonus[2] && s.bonus[3], sid); assert.equal(s.pieces.length, 3);
    assert.deepEqual(s.pieces.map(id => Items[id].type).sort(), ['armor', 'boots', 'helmet']);
    for (const id of s.pieces) { assert.equal(Items[id].set, sid); assert.equal(Math.floor(Items[id].reqLevel / 10) * 10, s.tier); }
  }
  assert.deepEqual(Object.values(D.Sets).map(s => s.tier).sort((a, b) => a - b), [20, 40, 60, 70, 80, 90]);
});
test('sets: wearing 2 or 3 pieces adds the set bonus, a broken piece does not count', () => {
  const s = D.Sets[Object.keys(D.Sets)[1]], p = mk(90), wear = (n, durs) => { p.equipment = {}; s.pieces.slice(0, n).forEach((id, i) => { p.equipment[Items[id].type] = { id, dur: durs ? durs[i] : 50 }; }); return I.bonus(p); };
  const raw = n => s.pieces.slice(0, n).reduce((a, id) => ({ def: a.def + Items[id].def, hp: a.hp + Items[id].hpBonus }), { def: 0, hp: 0 });
  const b1 = wear(1), b2 = wear(2), b3 = wear(3);
  assert.equal(b1.def, raw(1).def, 'one piece: no bonus');
  assert.equal(b2.def, raw(2).def + (s.bonus[2].def || 0)); assert.ok((s.bonus[2].def || 0) > 0);
  assert.equal(b3.def, raw(3).def + (s.bonus[2].def || 0) + (s.bonus[3].def || 0));
  assert.ok(b3.hp >= raw(3).hp + (s.bonus[3].hp || 0)); assert.ok((s.bonus[3].hp || 0) > 0 && (s.bonus[3].dmg || 0) > 0);
  assert.equal(b3.dmgMin, s.bonus[3].dmg, 'full set adds damage');
  assert.equal(wear(3, [50, 50, 0]).def, b2.def, 'a broken third piece adds neither its stats nor the 3-piece bonus');
  assert.equal(wear(3, [50, 0, 0]).def, b1.def, 'two broken pieces leave only one working');
});
test('sets: tooltip shows the set name, piece count and both bonuses', () => {
  const s = D.Sets[Object.keys(D.Sets)[0]], p = mk(90); p.equipment = { helmet: { id: s.pieces.find(id => Items[id].type === 'helmet'), dur: 50 } };
  const it = Items[s.pieces[0]], t = I.tooltip(it, { dur: 50 }, p), txt = t.lines.join('\n');
  assert.ok(txt.includes(s.name) && /\(1\/3\)/.test(txt), txt); assert.ok(/\(2\)/.test(txt) && /\(3\)/.test(txt));
  assert.ok(!I.tooltip(Items.kiem_kim, { dur: 50 }, p).lines.some(l => /\/3\)/.test(l)), 'plain gear has no set line');
});
test('drops: every monster from level 10 drops several pieces of gear that fit its level, at modest rates', () => {
  for (const m of Object.values(D.Monsters)) {
    if (m.level < 10) continue;
    const g = m.drops.filter(d => SLOTS.includes(Items[d.item].type));
    assert.ok(g.length >= 3, `${m.id} has ${g.length} gear drops`);
    for (const d of g) { const it = Items[d.item]; assert.ok(it.reqLevel <= m.level + 10 && it.reqLevel >= m.level - 30, `${m.id} (${m.level}) drops ${d.item} (${it.reqLevel})`); assert.ok(d.rate > 0 && d.rate <= 0.08, `${m.id} ${d.item} rate ${d.rate}`); }
  }
});
test('drops: bosses guarantee a good chance at gear of their tier', () => {
  for (const b of Object.values(D.Bosses)) { const g = b.drops.filter(d => SLOTS.includes(Items[d.item].type) && d.rate >= 0.1); assert.ok(g.length >= 3, `${b.id} ${g.length}`); }
});
test('dungeon: the clear reward picks gear of the player level tier, and covers every high-tier item over a run of levels', () => {
  const Dg = G.Dungeon; assert.equal(typeof Dg.gearPool, 'function');
  for (const lv of [20, 35, 50, 79, 99]) { const pool = Dg.gearPool(lv); assert.ok(pool.length >= 6, 'pool ' + lv); for (const id of pool) assert.ok(Items[id].reqLevel <= lv + 5 && Items[id].reqLevel >= lv - 25, `${id} for ${lv}`); }
  assert.ok(Dg.gearPool(99).some(id => Items[id].reqLevel >= 90));
  assert.equal(Dg.gearReward(60, 0), Dg.gearPool(60)[0]); assert.equal(Dg.gearReward(60, 0.999), Dg.gearPool(60).slice(-1)[0]);
});
test('every piece of gear can be obtained somewhere: a drop, a boss, a shop or a dungeon clear', () => {
  const src = new Set();
  for (const m of Object.values(D.Monsters)) for (const d of m.drops) src.add(d.item);
  for (const b of Object.values(D.Bosses)) for (const d of b.drops) src.add(d.item);
  for (const s of Object.values(D.Shops)) for (const e of s.stock) src.add(e.item);
  for (let lv = 20; lv <= 99; lv++) for (const id of G.Dungeon.gearPool(lv)) src.add(id);
  const starter = new Set(['kiem_go']); // vũ khí tân thủ phát lúc tạo nhân vật
  const missing = gear().filter(i => !src.has(i.id) && !starter.has(i.id)).map(i => i.id); assert.deepEqual(missing, []);
});
test('look: helmets, armour colours and shoulder plates come from the item, not from its id', () => {
  const A = G.Anim, p = mk(90), look = () => A.look(p);
  p.equipment = { helmet: { id: 'mu_sat', dur: 50 } }; assert.equal(look().hat, 3);
  const cloth = gear().find(i => i.type === 'helmet' && i.look && i.look.hat === 'cloth'); p.equipment = { helmet: { id: cloth.id, dur: 50 } }; assert.equal(look().hat, 1);
  const plate = gear().find(i => i.type === 'armor' && i.look && i.look.shoulder && i.id !== 'ao_giap'); assert.ok(plate, 'some new armour has shoulder plates');
  p.equipment = { armor: { id: plate.id, dur: 50 } }; assert.equal(look().shoulder, true); assert.equal(look().robe, plate.look.robe);
  p.equipment = { armor: { id: 'ao_vai', dur: 50 } }; assert.equal(look().shoulder, false);
});
