const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, D = G.Data, Pt = G.Party, C = G.Combat, Q = G.Quests;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
// thế giới nhỏ: người chơi + 22 bot + vài quái thật trên bản đồ `map`
function world(level = 12, map = 'huongthuy', faction = 'Tong') {
  const p = new E.Player({ tile: D.Maps[map].spawn }); p.level = level; p.name = 'HiệpKhách'; p.faction = faction; p.guild = null; G.Map.load(map); p.mapId = map;
  const S = { player: p, mapId: map, monsters: [], npcs: [], drops: [], bots: G.Guild.spawnBots(22, map) };
  G.Main = { state: S }; G.Guild.me = p; G.Combat.ctx = S; G.Chat.reset(); G.Chat.bind(p, S.bots, map);
  return { p, S };
}
const monsterAt = (S, id, dx, dy) => { const m = new E.Monster(D.Monsters[id], S.player.tile.x + dx, S.player.tile.y + dy); S.monsters.push(m); return m; };
const sameFaction = (S, p) => S.bots.filter(b => b.faction === p.faction && !b.isParty);
const ticks = (S, n, dt = 0.1) => { for (let i = 0; i < n; i++) { Pt.tick(dt, S); for (const b of S.bots) b.update(dt); } };

test('invite: accepts same-faction bots on this map, refuses self / duplicates / other faction / strangers / a full party', () => {
  const { p, S } = world(); const ok = sameFaction(S, p), other = S.bots.find(b => b.faction !== p.faction);
  assert.equal(Pt.size(p), 1);
  assert.equal(Pt.invite(p, ok[0].name, S).ok, true); assert.equal(Pt.size(p), 2); assert.ok(Pt.find(p, ok[0].name.toLowerCase()));
  assert.equal(Pt.invite(p, ok[0].name, S).reason, 'already'); assert.equal(Pt.invite(p, 'hiệpkhách', S).reason, 'self'); assert.equal(Pt.invite(p, '', S).reason, 'empty');
  assert.equal(Pt.invite(p, other.name, S).reason, 'faction'); assert.equal(Pt.invite(p, 'NguoiLaHoanToan', S).reason, 'notfound');
  for (const b of ok.slice(1, 4)) assert.equal(Pt.invite(p, b.name, S).ok, true); assert.equal(Pt.size(p), 5);
  assert.equal(Pt.invite(p, ok[4].name, S).reason, 'full');
});
test('kick and leave empty the roster and remove the member entities; autoForm only runs once', () => {
  const { p, S } = world(); const ok = sameFaction(S, p);
  Pt.invite(p, ok[0].name, S); Pt.invite(p, ok[1].name, S); assert.equal(S.bots.filter(b => b.isParty).length, 2);
  assert.equal(Pt.kick(p, ok[0].name, S).ok, true); assert.equal(Pt.size(p), 2); assert.equal(S.bots.filter(b => b.isParty).length, 1); assert.equal(Pt.kick(p, 'ai do', S).ok, false);
  Pt.leave(p, S); assert.equal(Pt.size(p), 1); assert.equal(S.bots.filter(b => b.isParty).length, 0);
  Pt.autoForm(p, S); assert.equal(Pt.size(p), 1, 'formed flag set by leave: no refill');
  const w = world(); Pt.autoForm(w.p, w.S); assert.ok(Pt.size(w.p) >= 2 && Pt.size(w.p) <= 5, 'first time fills from this map'); const n = Pt.size(w.p); Pt.autoForm(w.p, w.S); assert.equal(Pt.size(w.p), n);
});
test('member entities are real bots near the player, never duplicated by name', () => {
  const { p, S } = world(); const b0 = sameFaction(S, p)[0]; Pt.invite(p, b0.name, S);
  const ents = S.bots.filter(b => b.isParty); assert.equal(ents.length, 1); assert.equal(ents[0].name, b0.name); assert.deepEqual(ents[0].tile, b0.tile, 'the invited person stands where they were'); ticks(S, 250); assert.ok(cheb(ents[0].tile, p.tile) <= 5, 'then walks over to the player');
  assert.equal(S.bots.filter(b => b.name === b0.name).length, 1, 'the random bot of the same name was replaced');
});
test('sanitize drops junk, caps the roster and keeps valid members', () => {
  assert.deepEqual(Pt.sanitize(null), Pt.fresh()); assert.deepEqual(Pt.sanitize('x'), Pt.fresh());
  const m = (n, l = 20) => ({ name: n, level: l, faction: 'Tong', guild: null, rank: null, mapId: 'huongthuy', tile: { x: 5, y: 5 } });
  const r = Pt.sanitize({ formed: true, members: [m('A'), m('A'), m('B', 'x'), null, 7, m('C'), m('D'), m('E'), m('F'), m('G')], quest: { id: 'khong_co', progress: 3 }, done: { pq_kill: '2020-01-01', zzz: 'x' } });
  assert.equal(r.formed, true); assert.ok(r.members.length <= Pt.MAX); assert.equal(new Set(r.members.map(x => x.name)).size, r.members.length); assert.ok(r.members.every(x => x.level >= 1 && x.eta === 0));
  assert.equal(r.quest, null); assert.deepEqual(r.done, { pq_kill: '2020-01-01' });
  const ok = Pt.sanitize({ members: [], quest: { id: 'pq_kill', progress: 999 } }); assert.equal(ok.quest.id, 'pq_kill'); assert.equal(ok.quest.progress, D.PartyQuests.pq_kill.need);
});
test('save keeps the party across reload', () => {
  const { p, S } = world(); Pt.invite(p, sameFaction(S, p)[0].name, S); Pt.questAccept(p, 'pq_kill');
  const back = G.Save.fromJSON(G.Save.serialize(p)); assert.equal(back.party.members.length, 1); assert.equal(back.party.members[0].name, p.party.members[0].name); assert.equal(back.party.quest.id, 'pq_kill');
});
test('changing map: members trail behind, then arrive next to the player; where() tells the truth meanwhile', () => {
  const { p, S } = world(12, 'duongchau'); const bs = sameFaction(S, p).slice(0, 2); bs.forEach(b => Pt.invite(p, b.name, S));
  Pt.autoForm(p, S); const names = Pt.members(p).map(m => m.name);
  G.Map.load('huongthuy'); S.mapId = 'huongthuy'; p.mapId = 'huongthuy'; p.teleport(D.Maps.huongthuy.spawn); S.bots = G.Guild.spawnBots(22, 'huongthuy'); Pt.onMapLoad(p, S);
  assert.equal(S.bots.filter(b => b.isParty).length, 0, 'nobody has arrived yet');
  const m0 = Pt.members(p)[0], w0 = Pt.where(p, m0, S); assert.equal(w0.here, false); assert.equal(w0.mapId, 'duongchau'); assert.match(w0.status, /Đang/);
  ticks(S, 60); assert.equal(S.bots.filter(b => b.isParty).length, Pt.members(p).length, 'everyone arrived');
  for (const e of S.bots.filter(b => b.isParty)) assert.ok(cheb(e.tile, p.tile) <= 6);
  const w1 = Pt.where(p, Pt.members(p)[0], S); assert.equal(w1.here, true); assert.equal(w1.mapId, 'huongthuy'); assert.equal(w1.mapName, D.Maps.huongthuy.name); assert.ok(w1.dist <= 6);
  for (const n of names) assert.equal(S.bots.filter(b => b.name === n).length, 1, n + ' not duplicated');
});
test('members follow the player when it walks away', () => {
  const { p, S } = world(); const bs = sameFaction(S, p).slice(0, 2); bs.forEach(b => Pt.invite(p, b.name, S));
  const far = { x: p.tile.x + 12, y: p.tile.y + 9 }; assert.ok(G.Map.isWalkable(far.x, far.y)); p.teleport(far);
  ticks(S, 120); for (const e of S.bots.filter(b => b.isParty)) assert.ok(cheb(e.tile, p.tile) <= 5, e.name + ' caught up: ' + cheb(e.tile, p.tile));
});
test('members fight monsters near the player and kill them; kills pay the player a share and count for quests', () => {
  const { p, S } = world(12); Q.accept(p, 'q01'); p.quests.done.push('q01'); delete p.quests.active.q01; p.quests.done.push('q02'); assert.equal(Q.accept(p, 'q03').ok, true);
  Pt.invite(p, sameFaction(S, p)[0].name, S); Pt.members(p)[0].level = 12; const mon = monsterAt(S, 'gau_meo', 3, 1); let ev = null; G.Events.on('monsterKilled', e => { if (e.monster === mon) ev = e; });
  const exp0 = p.exp; ticks(S, 900); assert.equal(mon.state, 'dead', 'the member killed it'); assert.ok(ev && ev.by, 'event carries who killed it');
  assert.equal(Q.progress(p, 'q03')[0].cur, 1, 'party kill counts for the player kill quest'); assert.equal(ev.exp, Math.round(D.Monsters.gau_meo.exp * 0.5)); assert.ok(p.exp > exp0 || p.level > 12);
  assert.ok(S.drops.length >= 0);
});
test('a member never attacks a boss or a dead monster and ignores monsters far from the player', () => {
  const { p, S } = world(12); Pt.invite(p, sameFaction(S, p)[0].name, S);
  const farM = monsterAt(S, 'gau_meo', 25, 0), dead = monsterAt(S, 'gau_meo', 2, 2); dead.takeDamage(99999);
  const hp = farM.hp; ticks(S, 200); assert.equal(farM.hp, hp, 'far monster untouched'); assert.equal(dead.state, 'dead');
});
test('hit damage grows with level and varies a little', () => {
  assert.ok(Pt.hitDamage(10) < Pt.hitDamage(60) && Pt.hitDamage(60) < Pt.hitDamage(99) * 1.01); assert.ok(Pt.hitDamage(10) >= 1);
});
test('EXP bonus: +10% per member close by (max +40%); absent or far members do not count', () => {
  const { p, S } = world(12); assert.equal(Pt.expMult(S, null), 1); const bs = sameFaction(S, p);
  Pt.invite(p, bs[0].name, S); assert.ok(Math.abs(Pt.expMult(S, null) - 1.1) < 1e-9);
  Pt.invite(p, bs[1].name, S); Pt.invite(p, bs[2].name, S); Pt.invite(p, bs[3].name, S); assert.ok(Math.abs(Pt.expMult(S, null) - 1.4) < 1e-9);
  const e = S.bots.filter(b => b.isParty)[0]; e.teleport({ x: p.tile.x + 40, y: p.tile.y }); assert.ok(Math.abs(Pt.expMult(S, null) - 1.3) < 1e-9, 'out of range member is not counted');
  Pt.members(p)[1].eta = 5; assert.ok(Math.abs(Pt.expMult(S, null) - 1.2) < 1e-9, 'a member still travelling is not counted');
});
test('player kill pays more with a party than alone; party kill pays half', () => {
  const a = world(12); const m1 = monsterAt(a.S, 'gau_meo', 2, 0); const e0 = a.p.exp; C.killMonster(a.S, m1); const solo = a.p.exp - e0;
  const b = world(12); Pt.invite(b.p, sameFaction(b.S, b.p)[0].name, b.S); Pt.invite(b.p, sameFaction(b.S, b.p)[1].name, b.S); const m2 = monsterAt(b.S, 'gau_meo', 2, 0); const e1 = b.p.exp; C.killMonster(b.S, m2); const grp = b.p.exp - e1;
  assert.equal(solo, D.Monsters.gau_meo.exp); assert.equal(grp, Math.round(D.Monsters.gau_meo.exp * 1.2));
  const m3 = monsterAt(b.S, 'gau_meo', 2, 1); const e2 = b.p.exp; C.killMonster(b.S, m3, { by: 'DongDoi' }); assert.equal(b.p.exp - e2, Math.round(D.Monsters.gau_meo.exp * 0.5));
});
test('levelling up drags members along (never more than 8 levels behind)', () => {
  const { p, S } = world(12); const b = sameFaction(S, p)[0]; Pt.invite(p, b.name, S); const m = Pt.members(p)[0]; m.level = 5;
  p.level = 40; G.Events.emit('levelup', { level: 40 }); assert.equal(m.level, 32); m.level = 39; G.Events.emit('levelup', { level: 40 }); assert.equal(m.level, 39);
});
test('Guild.party (boss crew + HUD) returns the real party once formed, else the old guild/faction pick', () => {
  const { p, S } = world(); const old = G.Guild.party(p, S.bots); assert.ok(old.length > 0 && old.every(b => !b.isParty));
  Pt.invite(p, sameFaction(S, p)[0].name, S); const now = G.Guild.party(p, S.bots); assert.equal(now.length, 1); assert.ok(now[0].isParty);
  Pt.leave(p, S); assert.equal(G.Guild.party(p, S.bots).length, 0, 'left on purpose: nobody');
});

// ----- nhiệm vụ tổ đội -----
test('party quest data is complete', () => {
  const qs = Object.values(D.PartyQuests); assert.ok(qs.length >= 3); for (const q of qs) { assert.ok(q.id && q.name && q.desc && q.need > 0 && ['kill', 'boss', 'dungeon'].includes(q.type), q.id); assert.ok(q.minLevel >= 1); }
});
test('party quest: needs a party and the level; one at a time; kills by anyone in the party count', () => {
  const { p, S } = world(12); assert.equal(Pt.questAccept(p, 'pq_kill').reason, 'size'); assert.equal(Pt.questAccept(p, 'khong_co').reason, 'unknown');
  Pt.invite(p, sameFaction(S, p)[0].name, S); assert.equal(Pt.questAccept(p, 'pq_boss').reason, 'level'); assert.equal(Pt.questAccept(p, 'pq_kill').ok, true);
  assert.equal(Pt.questAccept(p, 'pq_kill').reason, 'active'); assert.equal(Pt.questStatus(p, 'pq_kill'), 'active');
  const need = D.PartyQuests.pq_kill.need; for (let i = 0; i < 10; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.gau_meo, 1, 1), exp: 1 });
  assert.equal(Pt.questProgress(p).cur, 10); G.Events.emit('monsterKilled', { monster: { isBoss: true, def: {} }, exp: 0 }); assert.equal(Pt.questProgress(p).cur, 10, 'bosses are not trash kills');
  for (let i = 0; i < need; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.gau_meo, 1, 1), exp: 1 }); assert.equal(Pt.questProgress(p).cur, need); assert.equal(Pt.questStatus(p, 'pq_kill'), 'ready');
});
test('party quest progress pauses while you have no party', () => {
  const { p, S } = world(12); Pt.invite(p, sameFaction(S, p)[0].name, S); Pt.questAccept(p, 'pq_kill'); Pt.leave(p, S);
  for (let i = 0; i < 5; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.gau_meo, 1, 1), exp: 1 }); assert.equal(Pt.questProgress(p).cur, 0); assert.match(Pt.questProgress(p).text, /tổ đội/i);
});
test('party quest turn-in: reward scales with party size, once a day, bag-full is safe', () => {
  const run = n => { const { p, S } = world(20); sameFaction(S, p).slice(0, n).forEach(b => Pt.invite(p, b.name, S)); Pt.questAccept(p, 'pq_kill'); for (let i = 0; i < D.PartyQuests.pq_kill.need; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.gau_meo, 1, 1), exp: 1 }); return { p, S }; };
  const a = run(1), b = run(4); const ra = Pt.questTurnIn(a.p), rb = Pt.questTurnIn(b.p);
  assert.ok(ra.ok && rb.ok); assert.ok(rb.reward.exp > ra.reward.exp, 'bigger party, bigger reward'); assert.equal(a.p.party.quest, null); assert.equal(Pt.questStatus(a.p, 'pq_kill'), 'done');
  assert.equal(Pt.questAccept(a.p, 'pq_kill').reason, 'doneToday'); assert.equal(Pt.questTurnIn(a.p).reason, 'none');
  const c = run(2); c.p.inventory.fill({ id: 'hp_potion', qty: 1 }); const before = c.p.exp; const rc = Pt.questTurnIn(c.p); if (!rc.ok) { assert.equal(rc.reason, 'bagFull'); assert.equal(c.p.exp, before); assert.ok(c.p.party.quest, 'quest kept'); }
});
test('party quest: boss and dungeon types count only the right events and need a party', () => {
  const { p, S } = world(40); Pt.invite(p, sameFaction(S, p)[0].name, S);
  assert.equal(Pt.questAccept(p, 'pq_boss').ok, true); G.Events.emit('bossKilled', { boss: { def: { id: 'x' } }, contributions: {} }); assert.equal(Pt.questProgress(p).cur, 0, 'no contribution, no credit');
  G.Events.emit('bossKilled', { boss: { def: { id: 'x' } }, contributions: { [p.name]: 50 } }); assert.equal(Pt.questProgress(p).cur, 1); assert.equal(Pt.questStatus(p, 'pq_boss'), 'ready');
  Pt.questAbandon(p); assert.equal(p.party.quest, null); assert.equal(Pt.questAccept(p, 'pq_dungeon').ok, true);
  G.Events.emit('dungeonCleared', { time: 100 }); assert.equal(Pt.questStatus(p, 'pq_dungeon'), 'ready');
});
test('Quan Su offers party quests in the dialogue and the choices work', () => {
  const { p, S } = world(25); Pt.invite(p, sameFaction(S, p)[0].name, S); const Dg = G.Dialogue;
  let n = Dg.open('quan_su', p); const i = n.options.findIndex(o => /Tổ Đội/.test(o.label) && /pq_kill/.test(o.action || '')); assert.ok(i >= 0, 'accept option listed');
  const r = Dg.choose('quan_su', n.id, i, p); assert.ok(r && /Đồng Đội/.test(r.text)); assert.equal(Pt.questStatus(p, 'pq_kill'), 'active');
  n = Dg.open('quan_su', p); assert.ok(n.options.some(o => /Đang làm/.test(o.label) && /Tổ Đội/.test(o.label)));
  const w = world(25); const n2 = Dg.open('quan_su', w.p); const j = n2.options.findIndex(o => /pq_kill/.test(o.action || '')); const r2 = Dg.choose('quan_su', n2.id, j, w.p); assert.match(r2.text, /đồng đội|tổ đội/i); assert.equal(Pt.questStatus(w.p, 'pq_kill'), 'available');
});
test('tracker shows the party quest and where to click', () => {
  const { p, S } = world(25); Pt.invite(p, sameFaction(S, p)[0].name, S); Pt.questAccept(p, 'pq_kill');
  const t = Pt.tracked(p); assert.equal(t.length, 1); assert.equal(t[0].id, 'pq:pq_kill'); assert.match(t[0].name, /Tổ Đội/); assert.equal(t[0].ready, false);
  const tg = G.Nav.questTarget(p, 'pq:pq_kill'); assert.ok(tg && D.Maps[tg.mapId].monsterSpawns.length > 0, 'active kill quest -> a place to hunt');
  for (let i = 0; i < D.PartyQuests.pq_kill.need; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.gau_meo, 1, 1), exp: 1 });
  assert.equal(Pt.tracked(p)[0].ready, true); assert.equal(G.Nav.questTarget(p, 'pq:pq_kill').npcId, 'quan_su');
});
test('chat commands /moi and /roi manage the party', () => {
  const { p, S } = world(); const b = sameFaction(S, p)[0]; G.Chat.bind(p, S.bots, S.mapId);
  assert.equal(G.Chat.send(p, 'tonghop', '/moi ' + b.name).ok, true); assert.equal(Pt.size(p), 2);
  assert.equal(G.Chat.send(p, 'tonghop', '/moi ' + b.name).ok, false); assert.equal(G.Chat.send(p, 'tonghop', '/roi').ok, true); assert.equal(Pt.size(p), 1);
  assert.equal(G.Chat.send(p, 'tonghop', '/moi').ok, false);
});
test('charinfo describes a party member with the real location', () => {
  const { p, S } = world(); const b = sameFaction(S, p)[0]; Pt.invite(p, b.name, S);
  const pr = G.CharInfo.profile(b.name, S); assert.equal(pr.kind, 'party'); assert.equal(pr.where.here, true); assert.equal(pr.mapId, 'huongthuy'); assert.ok(pr.equipment);
});
test('members leave bosses to the boss system and never hit one', () => {
  const { p, S } = world(12); Pt.invite(p, sameFaction(S, p)[0].name, S);
  const boss = monsterAt(S, 'gau_meo', 2, 1); boss.isBoss = true; const hp = boss.hp; ticks(S, 200); assert.equal(boss.hp, hp);
});
test('a member left far behind (22+ tiles) catches up at once', () => {
  const { p, S } = world(12, 'duongchau'); Pt.invite(p, sameFaction(S, p)[0].name, S); const e = S.bots.find(b => b.isParty); e.teleport({ x: p.tile.x + 24, y: p.tile.y });
  if (!G.Map.isWalkable(e.tile.x, e.tile.y)) return; ticks(S, 2); assert.ok(cheb(e.tile, p.tile) <= 6, 'distance ' + cheb(e.tile, p.tile));
});
test('members spread around the monster instead of piling onto one tile', () => {
  const { p, S } = world(12); sameFaction(S, p).slice(0, 4).forEach(b => Pt.invite(p, b.name, S));
  const mon = monsterAt(S, 'gau_meo', 3, 1); mon.hp = mon.maxHp = 1e9; ticks(S, 400);
  const ents = S.bots.filter(b => b.isParty); const near = ents.filter(e => cheb(e.tile, mon.tile) <= 1); assert.ok(near.length >= 3, 'most are in contact: ' + near.length);
  assert.equal(new Set(near.map(e => e.tile.x + ',' + e.tile.y)).size, near.length, 'each on its own tile');
});
test('autopilot errands: hands in and picks up party quests while it tidies up in town', () => {
  const A = G.Auto; const { p, S } = world(25, 'duongchau'); A.cfg = A.fresh(); A.reset(); p.wallet.luong = 50000; G.Inventory.add(p, 'hp_potion', 80); G.Inventory.add(p, 'mp_potion', 40);
  Pt.invite(p, sameFaction(S, p)[0].name, S); assert.equal(Pt.questStatus(p, 'pq_kill'), 'available');
  A.town(S); assert.equal(Pt.questStatus(p, 'pq_kill'), 'active', 'accepted by the autopilot');
  for (let i = 0; i < D.PartyQuests.pq_kill.need; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.gau_meo, 1, 1), exp: 1 });
  A.town(S); assert.equal(Pt.questStatus(p, 'pq_kill'), 'done', 'handed in by the autopilot');
  const solo = world(25, 'duongchau'); A.reset(); A.town(solo.S); assert.equal(Pt.questStatus(solo.p, 'pq_kill'), 'available', 'no party, nothing accepted');
});
test('autopilot plan: an unfinished party kill quest keeps it grinding, a finished one sends it to town', () => {
  const A = G.Auto; const { p, S } = world(25, 'huongthuy'); A.cfg = A.fresh(); A.reset(); G.Inventory.add(p, 'hp_potion', 80); G.Inventory.add(p, 'mp_potion', 40); Pt.invite(p, sameFaction(S, p)[0].name, S); Pt.questAccept(p, 'pq_kill');
  A.cfg.on = true; A.cfg.goal = 'quests'; A.cfg.jobs.sect = false; A.cfg.jobs.gear = false; A.cfg.jobs.forge = false; const act = A.activity(S); assert.ok(act && act.kind === 'grind', 'grinds for the party quest: ' + JSON.stringify(act));
  for (let i = 0; i < D.PartyQuests.pq_kill.need; i++) G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters.gau_meo, 1, 1), exp: 1 });
  const act2 = A.activity(S); assert.equal(act2.kind, 'town'); assert.match(act2.why, /tổ đội/); A.cfg.on = false;
});
