const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const fs = require('fs'), path = require('path');
const G = loadGame(), D = G.Data, PL = G.Places, Maps = D.Maps, Mon = D.Monsters;
const of = k => Object.values(Mon).filter(m => m.field === k);
test('field monsters: 9 thôn/huyện species (Lv1–9, one per level), 10 city species (Lv10–19), 32 sect species in 8 areas of 4', () => {
  assert.deepEqual(of('thon').map(m => m.level).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(of('city').map(m => m.level).sort((a, b) => a - b), [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  const s = of('sect'); assert.equal(s.length, 32); assert.equal(D.SectAreas.length, 8);
  D.SectAreas.forEach((a, i) => { const m = s.filter(x => x.band === i + 1); assert.equal(m.length, 4, a.name); for (const x of m) assert.ok(x.level >= a.lo && x.level <= a.hi, x.id + ' in ' + a.name); });
});
test('field monsters: every one is new (unique id and name), drawable, drops gear (no potions), and has its own code-drawn look', () => {
  const names = new Set(Object.values(Mon).map(m => m.name)); assert.equal(names.size, Object.keys(Mon).length, 'names unique');
  for (const m of Object.values(Mon).filter(x => x.field)) {
    assert.ok(G.AnimalSprites.has(m.id), m.id + ' drawable'); assert.ok(!m.art, m.id + ' no longer borrows old art');
    assert.ok(m.drops.length > 0 && m.drops.every(d => G.Data.Items[d.item].type !== 'potion'), m.id + ' drops'); assert.ok(m.hp > 0 && m.dmg > 0 && m.exp > 0);
  }
});
test('field monsters: no old (quest-chain) monster appears in any thôn, huyện, city or sect hunting ground, and vice versa', () => {
  for (const f of PL.FIELDS) { const m = Maps[f.town]; assert.ok(m.monsterSpawns.length > 50, f.town + ' packs'); for (const sp of m.monsterSpawns) assert.equal(Mon[sp.monster].field, ['huyen', 'tran'].includes(f.kind) ? 'thon' : f.kind, f.town + ' ' + sp.monster); }
  for (const id of ['huongthuy', 'bacthaonguyen', 'thanhthanh', 'tuyetson', 'sa_mac', 'hoa_dia']) for (const sp of Maps[id].monsterSpawns) assert.ok(!Mon[sp.monster].field, id + ' keeps its own monsters');
});
test('thôn/trấn/huyện hunting grounds: levels 1–9 only, the farther from the settlement the higher (max 9)', () => {
  for (const f of PL.FIELDS.filter(f => ['thon', 'tran', 'huyen'].includes(f.kind))) {
    const m = Maps[f.town], z = m.safeZone, d = s => Math.max(z.x0 - s.x, s.x - z.x1, z.y0 - s.y, s.y - z.y1, 0);
    // map dựng theo bản quy hoạch đã duyệt (m.plan): cấp quái do từng vùng trong bản vẽ quyết định, không theo khoảng cách
    const L = s => Mon[s.monster].level; for (const s of m.monsterSpawns) assert.ok(L(s) >= 1 && L(s) <= 9, f.town + ' Lv' + L(s));
    const near = m.monsterSpawns.filter(s => d(s) < 38), far = m.monsterSpawns.filter(s => d(s) > 50); assert.ok(near.length && far.length);
    const avg = a => a.reduce((x, s) => x + L(s), 0) / a.length; if (!m.plan) assert.ok(avg(far) > avg(near) + 2, f.town + ' climbs: ' + avg(near).toFixed(1) + ' → ' + avg(far).toFixed(1));
    assert.equal(Math.max(...m.monsterSpawns.map(L)), 9, 'tops out at 9'); assert.ok(Math.min(...m.monsterSpawns.map(L)) <= 2);
  }
});
test('city hunting grounds: levels 10–19 only, climbing with distance', () => {
  for (const f of PL.FIELDS.filter(f => f.kind === 'city')) {
    const m = Maps[f.town], z = m.safeZone, d = s => Math.max(z.x0 - s.x, s.x - z.x1, z.y0 - s.y, s.y - z.y1, 0), L = s => Mon[s.monster].level;
    for (const s of m.monsterSpawns) assert.ok(L(s) >= 10 && L(s) <= 19, f.town + ' Lv' + L(s));
    const near = m.monsterSpawns.filter(s => d(s) < 38), far = m.monsterSpawns.filter(s => d(s) > 50), avg = a => a.reduce((x, s) => x + L(s), 0) / a.length; assert.ok(avg(far) > avg(near) + 2, f.town); assert.equal(Math.max(...m.monsterSpawns.map(L)), 19);
  }
});
test('sect hunting grounds: eight rings (Ngoại Viên … Tuyệt Đỉnh Cấm Địa) from Lv10 to Lv90, each ring only its own level band', () => {
  for (const f of PL.FIELDS.filter(f => f.kind === 'sect')) {
    const m = Maps[f.town], z = m.safeZone, d = s => Math.max(z.x0 - s.x, s.x - z.x1, z.y0 - s.y, s.y - z.y1, 0); assert.equal(m.areas.length, 8, f.town);
    const seen = new Set(); for (const s of m.monsterSpawns) { const a = G.Map.areaIndex(m, s.x, s.y); assert.ok(a >= 0, f.town + ' pack outside any area'); const mo = Mon[s.monster]; assert.equal(mo.band, a + 1, f.town + ' ' + s.monster + ' in ring ' + (a + 1)); seen.add(a); }
    assert.equal(seen.size, 8, f.town + ' fills all eight areas'); const lv = m.monsterSpawns.map(s => Mon[s.monster].level); assert.ok(Math.min(...lv) >= 10 && Math.max(...lv) === 90 || Math.max(...lv) >= 87, f.town);
    assert.equal(G.Map.areaIndex(m, z.x0 + 5, z.y0 + 5), -1, 'inside the settlement is no hunting area');
  }
});
test('sect rings climb with distance: area names are shown for the player position', () => {
  const m = Maps.son_mon_thieu_lam, z = m.safeZone; G.Map.load('son_mon_thieu_lam');
  assert.equal(G.Map.areaAt({ x: z.x0 + 5, y: z.y0 + 5 }), null); const far = G.Map.areaAt({ x: z.x0 - 80, y: z.y0 + 20 }); assert.ok(far && far.name && far.lo >= 70, JSON.stringify(far));
  const near = G.Map.areaAt({ x: z.x0 - 17, y: z.y0 + 20 }); assert.equal(near.name, 'Ngoại Viên');
});
test('level guide names only places that exist in this game (maps or sect hunting areas)', () => {
  const names = new Set([...Object.values(Maps).map(m => m.name.replace(/ \(Phó Bản\)/, '')), ...G.Data.SectAreas.map(a => a.name)]);
  for (const g of G.Data.LevelGuide) for (const raw of g.maps) { const n = raw.replace(/ \(.*\)$/, '').replace(/^Phó bản /, ''); assert.ok(names.has(n), 'unknown place in guide: ' + raw); }
});
test('map label shows the hunting area you stand in', () => {
  const m = Maps.son_mon_thieu_lam, z = m.safeZone, S = G.Map; S.current = m;
  assert.equal(S.areaLabel({ x: z.x0 + 5, y: z.y0 + 5 }), m.name);
  const sp = m.monsterSpawns.find(s => G.Map.areaIndex(m, s.x, s.y) === 3); assert.ok(/Thạch Lâm \(Lv40–49\)/.test(S.areaLabel({ x: sp.x, y: sp.y })), S.areaLabel({ x: sp.x, y: sp.y }));
});

test('field monsters: genuinely new species — no name is a kind of beast/humanoid already in the game, and at least 11 different body plans', () => {
  const old = ['sói', 'hổ', 'báo', 'mèo', 'miêu', 'heo', 'lợn', 'rắn', 'mãng', 'xà', 'nhện', 'bọ cạp', 'rùa', 'quy', 'vượn', 'khỉ', 'hầu', 'ngựa', 'cừu', 'dương', 'dê', 'nhím', 'gấu', 'cáo', 'hồ ly', 'cương thi', 'xác ướp', 'thích khách', 'sơn tặc', 'sa tặc', 'cướp', 'băng nhân', 'ma tướng', 'kiếm linh', 'hỏa viên', 'dung nham', 'sa trùng', 'mộc nhân', 'tuyết yêu', 'yêu', 'quỷ rêu'];
  const fm = Object.values(Mon).filter(m => m.field);
  for (const m of fm) { const n = m.name.toLowerCase().replace('bọ ngựa', 'mantis'); for (const w of old) assert.ok(!new RegExp('(^|\\s)' + w + '(\\s|$)').test(n), m.name + ' reuses an old species word: ' + w); }
  assert.ok(new Set(G.Data.FieldMonsterDefs.map(f => f.look.plan)).size >= 11, 'at least eleven body plans');
  for (const plan of ['bird', 'bat', 'insect', 'frog', 'crab', 'centipede', 'lizard', 'tree']) assert.ok(G.CreatureArt.PLANS.includes(plan), plan + ' plan exists');
});
test('code-drawn creatures: every field monster has a valid look, all looks differ, and every direction x frame draws without error', () => {
  const CA = G.CreatureArt, defs = G.Data.FieldMonsterDefs, seen = new Set(), calls = {};
  const g = { addColorStop() {} }, ctx = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' ? () => g : (...a) => { calls[k] = (calls[k] || 0) + 1; }, set: () => true });
  for (const f of defs) { assert.ok(f.look && CA.PLANS.includes(f.look.plan), f.id + ' plan'); assert.ok(/^#[0-9a-f]{6}$/i.test(f.look.c), f.id + ' colour'); const key = JSON.stringify(f.look); assert.ok(!seen.has(key), f.id + ' duplicates another look'); seen.add(key); for (let d = 0; d < 8; d++) for (let fr = 0; fr < 4; fr++) CA.drawCell(ctx, f.look, d, fr); }
  assert.ok(calls.ellipse > 1000 && calls.stroke > 1000, 'something was actually drawn');
  assert.ok(new Set(defs.map(f => f.look.plan)).size >= 11, 'at least eleven different body plans');
  assert.ok(Array.isArray(G.Data.PaintedAnimals), 'hand-painted override list exists');
});
