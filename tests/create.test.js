const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const C = G.Create, E = G.Entities;

test('create: name validation trims, bounds length, rejects odd characters and bot names', () => {
  assert.deepEqual(C.validateName('  Lệnh Hồ Xung  '), { ok: true, name: 'Lệnh Hồ Xung' });
  assert.equal(C.validateName('a').reason, 'short'); assert.equal(C.validateName('').reason, 'short'); assert.equal(C.validateName('x'.repeat(13)).reason, 'long');
  assert.equal(C.validateName('<b>hi</b>').reason, 'chars'); assert.equal(C.validateName('a   b').ok, true); assert.equal(C.validateName('a   b').name, 'a b');
  assert.equal(C.validateName(G.Guild.NAMES[0]).reason, 'taken'); assert.equal(C.validateName(null).reason, 'short'); assert.equal(C.validateName(42).reason, 'short');
});
test('create: options exist and defaults are valid', () => {
  assert.ok(C.HAIR.length >= 5 && C.ROBE.length >= 5 && C.SKIN.length >= 3 && C.STYLES >= 3); assert.ok(C.validateLook(C.defaults()));
});
test('create: validateLook rejects out-of-range or non-colour values', () => {
  const d = C.defaults(); assert.equal(C.validateLook(Object.assign({}, d, { hairStyle: 9 })), false); assert.equal(C.validateLook(Object.assign({}, d, { hair: 'red; x' })), false); assert.equal(C.validateLook(null), false); assert.equal(C.validateLook({}), false);
});
test('create: make builds a starter player with name, look, faction and starter kit', () => {
  const p = C.make({ name: ' Tiểu Long ', look: Object.assign(C.defaults(), { hairStyle: 2 }), faction: 'Kim' });
  assert.equal(p.name, 'Tiểu Long'); assert.equal(p.look.hairStyle, 2); assert.equal(p.faction, 'Kim'); assert.equal(p.level, 1); assert.ok(p.equipment.weapon); assert.ok(G.Inventory.count(p, 'hp_potion') > 0); assert.equal(p.created, true);
  assert.equal(p.mapId, 'lang_hoa_binh'); assert.deepEqual(p.tile, G.Data.Maps.lang_hoa_binh.spawn);
  assert.equal(C.make({ name: '?', look: null }), null, 'invalid name gives no player'); assert.equal(C.make({ name: 'Ổn Định', look: { bad: 1 } }).look.hairStyle, C.defaults().hairStyle, 'bad look falls back');
  assert.equal(C.make({ name: 'Ổn Định', faction: 'Hack' }).faction, 'Tong');
});
test('create: look overrides the procedural appearance of the player and keeps gear/sect colours', () => {
  const p = C.make({ name: 'Khách', look: Object.assign(C.defaults(), { hair: C.HAIR[2], robe: C.ROBE[3], skin: C.SKIN[1], hairStyle: 1 }) });
  const L = G.Anim.look(p); assert.equal(L.hair, C.HAIR[2]); assert.equal(L.robe, C.ROBE[3]); assert.equal(L.skin, C.SKIN[1]); assert.equal(L.hairStyle, 1);
  p.sect = 'thieulam'; assert.equal(G.Anim.look(p).trim, G.Data.Sects.thieulam.color);
  p.equipment.armor = { id: 'ao_giap', dur: 50 }; assert.equal(G.Anim.look(p).robe, '#c9a247', 'armour recolours the robe');
  const q = new E.Player({ name: 'NoLook' }); assert.ok(G.Anim.look(q).robe);
});
test('create: look and name survive save/load; corrupt look/name are repaired', () => {
  const store = {}, st = { setItem: (k, v) => { store[k] = v; }, getItem: k => store[k] || null };
  const p = C.make({ name: 'Bạch Y', look: Object.assign(C.defaults(), { hairStyle: 2 }) }); G.Save.save(p, st); let q = G.Save.load(st); assert.equal(q.look.hairStyle, 2); assert.equal(q.name, 'Bạch Y'); assert.equal(q.created, true);
  p.look = { hair: 'javascript:1', robe: 3 }; p.name = '<script>'; G.Save.save(p, st); q = G.Save.load(st); assert.ok(C.validateLook(q.look)); assert.ok(C.validateName(q.name).ok);
});
