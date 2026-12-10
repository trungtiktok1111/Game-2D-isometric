const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, D = G.Data, CI = G.CharInfo;
const world = (level = 30, map = 'duongchau') => {
  const p = new E.Player({ tile: D.Maps[map].spawn }); p.level = level; p.name = 'HiệpKhách'; G.Map.load(map); p.mapId = map;
  const S = { player: p, mapId: map, monsters: [], npcs: [], bots: G.Guild.spawnBots(22, map) }; G.Main = { state: S }; return { p, S };
};

test('bot gear is deterministic, valid for the level, and stronger at higher levels', () => {
  const a = CI.gear('TieuPham', 55), b = CI.gear('TieuPham', 55);
  assert.deepEqual(a, b, 'same name + level -> same gear');
  for (const slot of E.SLOTS) { const s = a[slot]; if (!s) continue; const it = D.Items[s.id]; assert.ok(it, slot + ' item exists'); assert.ok(it.reqLevel <= 55, slot + ' within level'); if (slot.startsWith('ring')) assert.equal(it.type, 'ring'); else assert.equal(it.type, slot); }
  for (const slot of ['weapon', 'helmet', 'armor', 'boots', 'necklace']) assert.ok(a[slot], slot + ' worn at Lv55');
  assert.ok(CI.power(CI.gear('TieuPham', 85), 85) > CI.power(a, 55), 'higher level -> more power');
  assert.notDeepEqual(CI.gear('TieuPham', 55), CI.gear('LaoMap', 55), 'different people differ');
});
test('very low level bots wear little or nothing but never crash', () => {
  const g = CI.gear('NewbieX', 3); for (const slot of E.SLOTS) if (g[slot]) assert.ok(D.Items[g[slot].id].reqLevel <= 3); assert.ok(CI.power(g, 3) >= 0);
});
test('profile of the player uses the real equipment, level and location', () => {
  const { p, S } = world(40); p.sect = Object.keys(D.Sects)[0]; p.guild = 'Thiên Địa Hội'; p.rank = 'Phó Bang';
  const pr = CI.profile('hiệpkhách', S); assert.equal(pr.kind, 'player'); assert.equal(pr.name, 'HiệpKhách'); assert.equal(pr.level, 40); assert.equal(pr.equipment, p.equipment);
  assert.equal(pr.guild, 'Thiên Địa Hội'); assert.equal(pr.rank, 'Phó Bang'); assert.equal(pr.mapId, 'duongchau'); assert.deepEqual(pr.tile, p.tile); assert.equal(pr.sectName, D.Sects[p.sect].name);
});
test('profile of a bot on this map: its own level/guild/tile plus generated gear and sect', () => {
  const { S } = world(40); const b = S.bots[3]; const pr = CI.profile(b.name.toUpperCase(), S);
  assert.equal(pr.kind, 'bot'); assert.equal(pr.name, b.name); assert.equal(pr.level, b.level); assert.equal(pr.guild, b.guild); assert.equal(pr.mapId, 'duongchau'); assert.deepEqual(pr.tile, b.tile);
  assert.ok(pr.power > 0 || b.level < 5); assert.ok(pr.equipment); assert.equal(pr.sectName, CI.profile(b.name, S).sectName, 'stable');
  if (b.level >= 10) assert.ok(pr.sectName, 'sect from level 10'); else assert.equal(pr.sectName, null);
});
test('unknown names still get a plausible card, flagged as not seen here', () => {
  const { S } = world(40); const pr = CI.profile('NguoiLaHoanToan', S);
  assert.equal(pr.kind, 'unknown'); assert.equal(pr.mapId, null); assert.ok(pr.level >= 5 && pr.level <= 99); assert.ok(pr.equipment); assert.deepEqual(CI.profile('NguoiLaHoanToan', S).equipment, pr.equipment);
  assert.equal(CI.profile('', S), null); assert.equal(CI.profile(null, S), null);
});
test('equipment rows list every slot with the item name (or empty)', () => {
  const { S } = world(60); const rows = CI.rows(CI.profile(S.bots[0].name, S));
  assert.equal(rows.length, E.SLOTS.length); for (const r of rows) { assert.ok(r.slot && r.label); if (r.item) assert.ok(r.item.id && r.name); }
});
