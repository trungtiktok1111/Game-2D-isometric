const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const P = G.Pets, I = G.Inventory, E = G.Entities, U = G.Util;
const mk = (lv = 20) => new E.Player({ level: lv });
const rig = v => { const old = U.rand; U.rand = () => v; return () => { U.rand = old; }; };

test('pets: data has >=4 species with valid Figure species, rarity and per-level bonuses', () => {
  const ids = Object.keys(G.Data.Pets); assert.ok(ids.length >= 4);
  for (const id of ids) { const d = G.Data.Pets[id]; assert.ok(d.name && d.species && d.dmg > 0 && d.hp > 0 && d.weight > 0, id); assert.ok(G.Figure.SPECIES[d.species], id + ' species'); }
});
test('egg item hatches a pet; using it consumes the egg and rolls by weight', () => {
  const p = mk(); I.add(p, 'trung_thu_cung', 2); const rs = rig(0); const r = I.useItem(p, I.findItem(p, 'trung_thu_cung')); rs();
  assert.equal(r.ok, true); assert.ok(p.pet && G.Data.Pets[p.pet.id]); assert.equal(p.pet.level, 1); assert.equal(I.count(p, 'trung_thu_cung'), 1);
});
test('hatching with a pet already out is refused and keeps the egg', () => {
  const p = mk(); I.add(p, 'trung_thu_cung', 1); P.give(p, 'soi_con'); const r = I.useItem(p, I.findItem(p, 'trung_thu_cung'));
  assert.equal(r.ok, false); assert.equal(r.reason, 'pet'); assert.equal(I.count(p, 'trung_thu_cung'), 1); assert.equal(p.pet.id, 'soi_con');
});
test('release removes the pet', () => { const p = mk(); P.give(p, 'gau_con'); assert.equal(P.release(p), true); assert.equal(p.pet, null); assert.equal(P.release(p), false); });
test('pet exp levels up but never past owner level or max', () => {
  const p = mk(3); P.give(p, 'soi_con'); P.gainExp(p, 1e6); assert.equal(p.pet.level, 3); assert.equal(p.pet.exp, 0, 'no exp stored beyond cap');
  p.level = 90; P.gainExp(p, 1e9); assert.equal(p.pet.level, P.MAXLV);
  const q = mk(); P.gainExp(q, 100); assert.equal(q.pet || null, null, 'no pet no crash');
});
test('bonus scales with level; no pet gives zero; stats feed damage and max HP', () => {
  const p = mk(30); assert.deepEqual(P.bonus(p), { dmgPct: 0, hpPct: 0 }); const hp0 = p.maxHp(), d0 = G.Combat.playerStats(p).dmgMax;
  P.give(p, 'soi_con'); const b1 = P.bonus(p); P.gainExp(p, 1e5); const b2 = P.bonus(p);
  assert.ok(b2.dmgPct > b1.dmgPct && b2.hpPct > b1.hpPct); assert.ok(p.maxHp() > hp0); assert.ok(G.Combat.playerStats(p).dmgMax > d0);
});
test('killing monsters feeds the pet half the exp; bosses give a fixed chunk', () => {
  const p = mk(30); P.give(p, 'ho_con'); const m = new E.Monster(G.Data.Monsters.heo_trang, 8, 8);
  G.Pets.attach(p); G.Events.emit('monsterKilled', { monster: m, exp: 200 }); assert.ok(p.pet.exp > 0 || p.pet.level > 1);
  const before = p.pet.level * 1000 + p.pet.exp; m.isBoss = true; G.Events.emit('monsterKilled', { monster: m, exp: 0 }); assert.ok(p.pet.level * 1000 + p.pet.exp > before);
});
test('pet strike: damages the target on cooldown, only when near; needs live target', () => {
  const p = mk(30); P.give(p, 'soi_con'); G.Map.load('huongthuy'); p.mapId = 'huongthuy'; p.teleport({ x: 10, y: 10 });
  const m = new E.Monster(G.Data.Monsters.heo_trang, 11, 10), ctx = { player: p, monsters: [m], drops: [] }; G.Combat.state.target = m; const hp = m.hp; P.pos = null;
  P.tick(0.1, ctx); assert.equal(m.hp, hp, 'cooldown first'); P.tick(P.COOLDOWN, ctx); assert.ok(m.hp < hp, 'struck');
  const h2 = m.hp; P.tick(0.1, ctx); assert.equal(m.hp, h2); const far = new E.Monster(G.Data.Monsters.heo_trang, 40, 40); G.Combat.state.target = far; const fh = far.hp; P.tick(P.COOLDOWN, ctx); assert.equal(far.hp, fh, 'too far');
  G.Combat.state.target = null; P.tick(P.COOLDOWN, ctx);
});
test('pet follows the owner and snaps back when far', () => {
  const p = mk(); P.give(p, 'soi_con'); p.teleport({ x: 10, y: 10 }); P.pos = { x: 10, y: 10 }; p.pos = { x: 14, y: 10 }; p.tile = { x: 14, y: 10 };
  for (let i = 0; i < 60; i++) P.follow(0.1, p); assert.ok(Math.hypot(P.pos.x - 14, P.pos.y - 10) < 2.5);
  p.pos = { x: 50, y: 50 }; P.follow(0.1, p); assert.ok(Math.hypot(P.pos.x - 50, P.pos.y - 50) < 3, 'teleported');
});
test('save keeps pet; corrupt pet data is dropped or clamped', () => {
  const p = mk(); P.give(p, 'gau_con'); p.pet.level = 7; p.pet.exp = 12; const store = {}; const st = { setItem: (k, v) => { store[k] = v; }, getItem: k => store[k] || null };
  G.Save.save(p, st); let q = G.Save.load(st); assert.equal(q.pet.id, 'gau_con'); assert.equal(q.pet.level, 7); assert.equal(q.pet.exp, 12);
  p.pet = { id: 'rong_than', level: 5, exp: 0 }; G.Save.save(p, st); q = G.Save.load(st); assert.equal(q.pet, null);
  p.pet = { id: 'gau_con', level: 9999, exp: -4 }; G.Save.save(p, st); q = G.Save.load(st); assert.ok(q.pet.level <= P.MAXLV && q.pet.exp >= 0);
});
test('egg is sold for Kim Bính and drops from bosses', () => {
  assert.ok(G.Data.Shops.tapHoa.stock.some(e => e.item === 'trung_thu_cung' && e.cur === 'kimBinh'));
  assert.ok(Object.values(G.Data.Bosses).every(b => b.drops.some(d => d.item === 'trung_thu_cung')));
});
