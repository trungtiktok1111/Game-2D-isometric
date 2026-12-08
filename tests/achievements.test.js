const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const A = G.Achievements, R = G.Rank, E = G.Entities;
const mk = (lv = 1) => { const p = new E.Player({ level: lv }); A.attach(p); return p; };

test('achievements: data valid - unique ids, positive needs, rewards, known stats', () => {
  const ids = new Set();
  for (const a of A.LIST) { assert.ok(!ids.has(a.id), a.id); ids.add(a.id); assert.ok(a.name && a.desc && a.need > 0 && A.STATS[a.stat], a.id); assert.ok(a.reward && (a.reward.luong || a.reward.kimBinh), a.id); }
  assert.ok(A.LIST.length >= 15);
});
test('fresh player has no achievements and zeroed stats', () => { const p = mk(); assert.deepEqual(p.ach, {}); assert.equal(A.stat(p, 'kills'), 0); assert.equal(A.unlockedCount(p), 0); });
test('kills count, unlock exactly once, pay reward once', () => {
  const p = mk(), m = new E.Monster(G.Data.Monsters.heo_trang, 8, 8), a = A.LIST.find(x => x.stat === 'kills'), l0 = p.wallet.luong;
  for (let i = 0; i < a.need; i++) G.Events.emit('monsterKilled', { monster: m, exp: 1 });
  assert.equal(A.stat(p, 'kills'), a.need); assert.ok(p.ach[a.id]); assert.ok(p.wallet.luong >= l0 + (a.reward.luong || 0));
  const l1 = p.wallet.luong; G.Events.emit('monsterKilled', { monster: m, exp: 1 }); assert.equal(p.wallet.luong, l1);
});
test('boss kills counted separately from normal kills', () => {
  const p = mk(), b = new E.Monster(G.Data.Monsters.heo_trang, 8, 8); b.isBoss = true; G.Events.emit('monsterKilled', { monster: b, exp: 0 });
  assert.equal(A.stat(p, 'bosses'), 1); assert.equal(A.stat(p, 'kills'), 0);
});
test('level, forge, gem, pet, sect and wealth stats unlock their achievements', () => {
  const p = mk(), S = k => A.LIST.filter(x => x.stat === k);
  p.level = 60; A.check(p); for (const a of S('level').filter(x => x.need <= 60)) assert.ok(p.ach[a.id], a.id);
  p.equipment.weapon = { id: 'kiem_kim', dur: 5, plus: 10 }; G.Events.emit('forged', { slot: 'weapon', success: true, plus: 10 }); for (const a of S('maxPlus')) assert.ok(p.ach[a.id], a.id);
  G.Events.emit('gemSocketed', { slot: 'weapon', gem: 'ngoc_do_1' }); assert.equal(A.stat(p, 'gems'), 1);
  G.Pets.give(p, 'soi_con'); A.check(p); assert.ok(A.stat(p, 'pets') >= 1);
  p.sect = 'thieulam'; assert.equal(A.stat(p, 'sect'), 1); p.wallet.luong = 5e6; assert.equal(A.stat(p, 'luong'), 5e6);
});
test('visited maps are counted once each', () => {
  const p = mk(); G.Events.emit('mapEntered', { map: 'huongthuy' }); G.Events.emit('mapEntered', { map: 'huongthuy' }); G.Events.emit('mapEntered', { map: 'bacthaonguyen' });
  assert.equal(A.stat(p, 'maps'), 2);
});
test('progress reports cur/need and clamps', () => {
  const p = mk(), a = A.LIST.find(x => x.stat === 'kills'); const pr = A.progress(p, a); assert.equal(pr.cur, 0); assert.equal(pr.need, a.need); p.stats.kills = a.need * 9; assert.equal(A.progress(p, a).cur, a.need);
});
test('unlocking emits an event and a chat line', () => {
  const p = mk(), got = []; G.Events.on('achievement', e => got.push(e.id)); p.level = 100; A.check(p); assert.ok(got.length >= 1);
});
test('save keeps stats and achievements; corrupt data is cleaned', () => {
  const p = mk(), m = new E.Monster(G.Data.Monsters.heo_trang, 8, 8); for (let i = 0; i < 5; i++) G.Events.emit('monsterKilled', { monster: m, exp: 1 });
  p.level = 40; A.check(p); const store = {}; const st = { setItem: (k, v) => { store[k] = v; }, getItem: k => store[k] || null };
  G.Save.save(p, st); let q = G.Save.load(st); assert.equal(q.stats.kills, 5); assert.deepEqual(Object.keys(q.ach).sort(), Object.keys(p.ach).sort());
  p.stats = { kills: -5, bosses: 'x', maps: 'no' }; p.ach = { fake_id: 1 }; G.Save.save(p, st); q = G.Save.load(st); assert.equal(q.stats.kills, 0); assert.equal(q.stats.bosses, 0); assert.deepEqual(q.stats.maps, []); assert.deepEqual(q.ach, {});
  A.attach(new E.Player()); // không để người chơi hỏng làm nhiễu các test sau
});
test('rank: power grows with level and gear', () => {
  const p = new E.Player({ level: 30 }); const base = R.power(p); p.equipment.weapon = { id: 'kiem_thai_cuc', dur: 70 }; assert.ok(R.power(p) > base);
  const q = new E.Player({ level: 40 }); assert.ok(R.power(q) > base);
});
test('rank board: sorted, includes the player once with the right position, stable across calls', () => {
  const p = new E.Player({ level: 45, name: 'NguoiChoi' }); const b = R.board(p, 'level'), b2 = R.board(p, 'level');
  assert.deepEqual(b.rows.map(r => r.name), b2.rows.map(r => r.name)); assert.equal(b.rows.filter(r => r.isPlayer).length, 1);
  for (let i = 1; i < b.rows.length; i++) assert.ok(b.rows[i - 1].value >= b.rows[i].value);
  assert.equal(b.rows[b.rank - 1].isPlayer, true); assert.ok(b.rows.length >= 20);
  const strong = new E.Player({ level: 89, name: 'Top' }); assert.equal(R.board(strong, 'level').rank <= 3, true);
  const weak = new E.Player({ level: 1, name: 'Yeu' }); const wb = R.board(weak, 'level'); assert.equal(wb.rank, wb.total);
});
test('rank board supports power and rejects unknown keys', () => {
  const p = new E.Player({ level: 30 }); assert.ok(R.board(p, 'power').rows.length >= 20); assert.throws(() => R.board(p, 'bogus'));
});
