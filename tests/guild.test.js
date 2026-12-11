const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const Gd = G.Guild;
test('ranks list', () => { assert.deepEqual(Gd.RANKS, ['Chủ Bang', 'Phó Bang', 'Trưởng Lão', 'Đường Chủ', 'Bang Chúng']); });
test('spawnBots returns 22 walkable bots, unique names, one leader per guild', () => {
  G.Map.load('duongchau'); const bots = Gd.spawnBots(22, 'duongchau');
  assert.equal(bots.length, 22); assert.equal(new Set(bots.map(b => b.name)).size, 22);
  for (const b of bots) assert.ok(G.Map.isWalkable(b.tile.x, b.tile.y));
  const guilds = new Set(bots.filter(b => b.guild).map(b => b.guild)); assert.ok(guilds.size >= 2);
  for (const g of guilds) assert.ok(bots.filter(b => b.guild === g && b.rank === 'Chủ Bang').length <= 1);
  assert.ok(bots.some(b => b.faction === 'Tong') && bots.some(b => b.faction === 'Kim'));
});
test('titleFor', () => {
  assert.equal(Gd.titleFor({ guild: null }), ''); assert.equal(Gd.titleFor({}), '');
  assert.ok(Gd.titleFor({ guild: 'Thiên Địa Hội', rank: 'Phó Bang' }).includes('Phó Bang'));
});
test('party is at most 5 and from same guild when player has one', () => {
  G.Map.load('duongchau'); const bots = Gd.spawnBots(22, 'duongchau'); const g = bots.find(b => b.guild).guild;
  const party = Gd.party({ guild: g, faction: 'Tong' }, bots); assert.ok(party.length <= 5); assert.ok(party.every(b => b.guild === g));
  assert.ok(Gd.party({ guild: null, faction: 'Tong' }, bots).length <= 5);
});
test('bots match the level of the map they stand in (every map, not just the first three)', () => {
  const D = G.Data;
  for (const m of Object.values(D.Maps)) {
    if (m.dungeon) continue;
    const bots = G.Guild.spawnBots(22, m.id), lv = bots.map(b => b.level);
    if (m.safe || m.battleground || m.town) { assert.ok(Math.min(...lv) >= 5 && Math.max(...lv) <= 99, m.id); assert.ok(Math.max(...lv) - Math.min(...lv) >= 15, 'town and battleground bots span many levels'); continue; }
    const ml = m.monsterSpawns.map(s => D.Monsters[s.monster].level), lo = Math.min(...ml), hi = Math.max(...ml);
    for (const b of bots) assert.ok(b.level >= lo - 8 && b.level <= hi + 6, `${m.id}: bot Lv${b.level} outside ${lo}-${hi}`);
    assert.ok(lv.filter(l => l >= lo - 2).length >= 15, m.id + ' most bots are at the map level');
  }
});

// ---- bang hội có chiều sâu: rời bang, cống hiến, thăng chức, lợi ích ----
const E = G.Entities, Q = G.Quests;
const mkp = (o = {}) => { const p = new E.Player(Object.assign({ level: 30, name: 'HiepKhach' }, o)); Gd.me = p; G.Chat.reset(); return p; };
test('guild: join sets guild, rank and faction; rejoining the same guild is refused; switching resets contribution', () => {
  const p = mkp(); assert.equal(Gd.join(p, 'Hắc Long Bang').ok, true); assert.equal(p.guild, 'Hắc Long Bang'); assert.equal(p.rank, 'Bang Chúng'); assert.equal(p.faction, 'Kim'); assert.equal(p.guildContrib, 0);
  assert.equal(Gd.join(p, 'Hắc Long Bang').ok, false); p.guildContrib = 400; assert.equal(Gd.join(p, 'Thiên Địa Hội').ok, true); assert.equal(p.guildContrib, 0); assert.equal(p.rank, 'Bang Chúng');
  assert.equal(Gd.join(p, 'Bang Không Có').ok, false);
});
test('guild: leaving clears guild, rank and contribution; leaving with no guild is refused; faction is kept', () => {
  const p = mkp(); assert.equal(Gd.leave(p).ok, false); Gd.join(p, 'Hắc Long Bang'); p.guildContrib = 900; const r = Gd.leave(p);
  assert.equal(r.ok, true); assert.equal(p.guild, null); assert.equal(p.rank, null); assert.equal(p.guildContrib, 0); assert.equal(p.faction, 'Kim'); assert.equal(Gd.titleFor(p), '');
});
test('guild: rank follows contribution (player can climb to Phó Bang, never past it)', () => {
  assert.deepEqual(Gd.RANK_STEPS.map(s => s.rank), ['Bang Chúng', 'Đường Chủ', 'Trưởng Lão', 'Phó Bang']);
  const need = Gd.RANK_STEPS.map(s => s.need); assert.deepEqual(need.slice().sort((a, b) => a - b), need); assert.equal(need[0], 0);
  assert.equal(Gd.rankFor(0), 'Bang Chúng'); assert.equal(Gd.rankFor(need[1] - 1), 'Bang Chúng'); assert.equal(Gd.rankFor(need[1]), 'Đường Chủ'); assert.equal(Gd.rankFor(need[3]), 'Phó Bang'); assert.equal(Gd.rankFor(1e9), 'Phó Bang');
});
test('guild: contribution earns promotions and announces them; outside a guild it does nothing', () => {
  const p = mkp(); assert.equal(Gd.addContrib(p, 100), 0); assert.equal(p.guildContrib || 0, 0);
  Gd.join(p, 'Thiên Địa Hội'); Gd.addContrib(p, Gd.RANK_STEPS[1].need); assert.equal(p.rank, 'Đường Chủ');
  assert.ok(G.Chat.get('tonghop').some(m => m.system && /Đường Chủ/.test(m.text)), 'promotion is announced'); Gd.addContrib(p, 10); assert.equal(p.rank, 'Đường Chủ');
  Gd.addContrib(p, 1e6); assert.equal(p.rank, 'Phó Bang'); Gd.addContrib(p, -5); assert.equal(p.rank, 'Phó Bang', 'negative amounts ignored');
});
test('guild: kills, boss help, dungeon clears and siege results all add contribution (bosses are not double counted)', () => {
  const p = mkp(); Gd.join(p, 'Thiên Địa Hội'); const c0 = () => p.guildContrib, ev = G.Events;
  ev.emit('monsterKilled', { monster: new E.Monster(G.Data.Monsters.heo_trang, 1, 1), exp: 5 }); const k = c0(); assert.ok(k >= 1);
  ev.emit('monsterKilled', { monster: Object.assign(new E.Monster(G.Data.Monsters.heo_trang, 1, 1), { isBoss: true }), exp: 0 }); assert.equal(c0(), k, 'boss kill event itself adds nothing');
  ev.emit('bossKilled', { contributions: { [p.name]: 500 }, boss: {} }); const b = c0(); assert.ok(b - k >= 20); ev.emit('bossKilled', { contributions: { Khac: 500 }, boss: {} }); assert.equal(c0(), b, 'no help, no credit');
  ev.emit('dungeonCleared', { time: 100 }); const d = c0(); assert.ok(d > b);
  ev.emit('siegeEnded', { winner: 'Tong', reward: {}, score: {} }); const w = c0() - d; p.faction = 'Tong'; ev.emit('siegeEnded', { winner: 'Kim', reward: {}, score: {} }); assert.ok(c0() >= d + w, 'losing still earns something');
});
test('guild: members get an EXP bonus that grows with rank', () => {
  const a = mkp({ level: 20 }); const base = (() => { const x = mkp({ level: 20 }); x.gainExp(1000); return x.exp; })();
  Gd.join(a, 'Thiên Địa Hội'); a.exp = 0; a.gainExp(1000); assert.ok(a.exp > base, `member ${a.exp} > ${base}`);
  const b = mkp({ level: 20 }); Gd.join(b, 'Thiên Địa Hội'); b.guildContrib = 1e6; b.rank = 'Phó Bang'; b.exp = 0; b.gainExp(1000); assert.ok(b.exp > a.exp, 'higher rank, bigger bonus');
  assert.equal(Gd.expMult({ guild: null }), 1);
});
test('guild: daily stipend by rank, once per day', () => {
  const p = mkp(); assert.equal(Gd.claimStipend(p).ok, false); Gd.join(p, 'Thiên Địa Hội'); const lu = p.wallet.luong; const r = Gd.claimStipend(p);
  assert.equal(r.ok, true); assert.equal(p.wallet.luong, lu + Gd.RANK_STEPS[0].stipend); assert.equal(Gd.claimStipend(p).ok, false); assert.equal(Gd.stipendReady(p), false);
  const real = Q.today; Q.today = () => '2999-01-01'; assert.equal(Gd.stipendReady(p), true); p.rank = 'Phó Bang'; const lu2 = p.wallet.luong; Gd.claimStipend(p); assert.equal(p.wallet.luong, lu2 + Gd.RANK_STEPS[3].stipend); Q.today = real;
});
test('guild: contribution and stipend date survive save and load; bad values are cleaned', () => {
  const p = mkp(); Gd.join(p, 'Hắc Long Bang'); p.guildContrib = 777; p.guildPaid = '2026-12-01';
  const q = G.Save.fromJSON(G.Save.serialize(p)); assert.equal(q.guildContrib, 777); assert.equal(q.guildPaid, '2026-12-01'); assert.equal(q.guild, 'Hắc Long Bang');
  const o = JSON.parse(G.Save.serialize(p)); o.guildContrib = -5; o.guildPaid = 12; const z = G.Save.fromJSON(JSON.stringify(o)); assert.equal(z.guildContrib, 0); assert.equal(z.guildPaid, '');
  o.guild = 'Bang Ma'; const y = G.Save.fromJSON(JSON.stringify(o)); assert.equal(y.guild, null, 'unknown guild is dropped'); assert.equal(y.guildContrib, 0);
});
test('spawnBots keeps the crowd at n and leaves out the names it is told to avoid', () => {
  G.Map.load('duongchau'); const avoid = ['TieuPham', 'LaoMap', 'StoneCold', 'BumVyy']; const bots = Gd.spawnBots(22, 'duongchau', avoid);
  assert.equal(bots.length, 22); for (const n of avoid) assert.ok(!bots.some(b => b.name === n), n); assert.equal(new Set(bots.map(b => b.name)).size, 22);
});
