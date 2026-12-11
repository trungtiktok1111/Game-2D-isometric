const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const D = G.Data, F = G.Figure, R = G.Render, A = G.Anim, Q = G.Quests, E = G.Entities;
const NEWMON = ['bo_cap', 'xac_uop', 'sa_tac', 'sa_xa', 'hoa_xa', 'hoa_lang', 'dung_nham', 'ma_tuong'];

test('endgame: 8 new monsters between Lv70 and Lv90, each drawable and animated', () => {
  for (const id of NEWMON) {
    const m = D.Monsters[id]; assert.ok(m, id); assert.ok(m.level >= 70 && m.level <= 90, id + ' level ' + m.level);
    assert.ok(F.SPECIES[id] || R.HUMAN_MONSTERS[id] || G.AnimalSprites.has(id), id + ' has art');
    if (F.SPECIES[id]) assert.ok(A.BEAST[id], id + ' has a beast attack move');
    for (const d of m.drops) assert.ok(D.Items[d.item], id + ' drop ' + d.item);
  }
  assert.equal(new Set(Object.values(D.Monsters).map(m => m.name)).size, Object.keys(D.Monsters).length, 'unique names');
});
test('endgame: two new maps chained after Hàn Ngọc, reachable and themed', () => {
  const chain = ['tuyetson', 'sa_mac', 'hoa_dia'];
  for (let i = 0; i < chain.length - 1; i++) {
    const a = D.Maps[chain[i]], b = D.Maps[chain[i + 1]]; assert.ok(a && b, chain[i + 1]);
    const fwd = a.portals.find(p => p.to === b.id), back = b.portals.find(p => p.to === a.id); assert.ok(fwd, a.id + ' -> ' + b.id); assert.ok(back, b.id + ' -> ' + a.id);
    G.Map.load(a.id); assert.ok(G.Map.findPath(a.spawn, { x: fwd.x, y: fwd.y }).length > 1, a.id + ' portal reachable');
    G.Map.load(b.id); assert.ok(G.Map.findPath({ x: fwd.toX, y: fwd.toY }, { x: back.x, y: back.y }).length > 1, b.id + ' back portal reachable');
    for (const s of b.monsterSpawns) assert.ok(G.Map.findPath({ x: fwd.toX, y: fwd.toY }, { x: s.x, y: s.y }).length > 1, b.id + ' spawn ' + s.monster);
    assert.ok(G.Map.findPath({ x: fwd.toX, y: fwd.toY }, b.bossSpawn).length > 1, b.id + ' boss reachable');
  }
  assert.equal(D.Maps.sa_mac.theme, 'sand'); assert.equal(D.Maps.hoa_dia.theme, 'lava');
  const lv = id => D.Maps[id].monsterSpawns.map(s => D.Monsters[s.monster].level);
  assert.ok(Math.min(...lv('sa_mac')) >= 70 && Math.max(...lv('sa_mac')) <= 80);
  assert.ok(Math.min(...lv('hoa_dia')) >= 80 && Math.max(...lv('hoa_dia')) <= 90);
});
test('endgame: two new bosses each in their own map, stronger than the last, with art', () => {
  const b1 = D.Bosses.sa_vuong, b2 = D.Bosses.long_de, b0 = D.Bosses.tuyet_son; assert.ok(b1 && b2);
  assert.ok(b1.level > b0.level && b2.level > b1.level && b1.hp > b0.hp && b2.hp > b1.hp && b2.dmg > b1.dmg);
  for (const id of ['sa_vuong', 'long_de']) { assert.ok(R.BOSSLOOKS[id], id + ' look'); for (const d of D.Bosses[id].drops) assert.ok(D.Items[d.item], id + ' drop ' + d.item); }
  G.Boss.spawn('sa_mac'); assert.equal(G.Boss.entity.name, b1.name); G.Boss.spawn('hoa_dia'); assert.equal(G.Boss.entity.name, b2.name);
});
test('endgame: six sets now, one per tier 20-90 step; each boss from Lv70 drops the set of its tier', () => {
  assert.deepEqual(Object.values(D.Sets).map(s => s.tier).sort((a, b) => a - b), [20, 40, 60, 70, 80, 90]);
  const own = (boss, sid) => { const ids = D.Sets[sid].pieces; for (const id of ids) assert.ok(D.Bosses[boss].drops.some(d => d.item === id && d.rate >= 0.1), boss + ' drops ' + id); };
  own('tuyet_son', 'hac_long'); own('sa_vuong', 'cuu_thien'); own('long_de', 'thien_menh');
  assert.ok(D.Bosses.long_de.drops.some(d => d.item === 'kiem_do_long'));
});
test('endgame: quest chain extends to 19 steps in order and every objective points at something real', () => {
  const ids = Object.keys(D.Quests).filter(i => /^q\d+$/.test(i)); assert.equal(ids.length, 19);
  for (let i = 14; i <= 19; i++) {
    const q = D.Quests['q' + i]; assert.ok(q, 'q' + i); assert.equal(q.after, 'q' + String(i - 1).padStart(2, '0'));
    assert.ok(q.minLevel >= D.Quests['q' + String(i - 1).padStart(2, '0')].minLevel);
    for (const o of q.objectives) { if (o.monster) assert.ok(D.Monsters[o.monster], o.monster); if (o.boss) assert.ok(D.Bosses[o.boss], o.boss); if (o.map) assert.ok(D.Maps[o.map], o.map); }
  }
  const kinds = D.Quests.q16.objectives.concat(D.Quests.q19.objectives).map(o => o.boss); assert.deepEqual(kinds, ['sa_vuong', 'long_de']);
  const p = new E.Player({ level: 99 }); p.quests = Q.fresh(); p.quests.done = ['q13'];
  assert.ok(Q.offered(p, 'quan_su').includes('q14'), 'q14 offered once q13 is done');
});
test('endgame: level guide, milestone reward and achievements cover Lv70-99', () => {
  assert.ok(D.LevelGuide.some(g => g.from === 70) && D.LevelGuide.some(g => g.from === 80) && D.LevelGuide.some(g => g.from === 90));
  assert.ok(G.Dialogue.MILESTONES[99]); assert.ok(G.Achievements.LIST.some(a => a.stat === 'level' && a.need === 99));
  assert.ok(G.Achievements.LIST.some(a => a.stat === 'quests' && a.need === 19));
  assert.ok(G.Achievements.LIST.some(a => a.stat === 'maps' && a.need === 7));
});
test('endgame: pets can be levelled to 90', () => { assert.equal(G.Pets.MAXLV, 90); });
test('boss approach is clear: no monster pack near the boss or on the walk from the arrival point to it (bot sim: packs there killed the run ~90 times per playthrough)', () => {
  for (const m of Object.values(D.Maps)) {
    if (!m.bossSpawn) continue; const a = m.spawn, b = m.bossSpawn, L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    for (const s of m.monsterSpawns) {
      const t = Math.max(0, Math.min(1, ((s.x - a.x) * (b.x - a.x) + (s.y - a.y) * (b.y - a.y)) / L2)), d = Math.hypot(s.x - (a.x + t * (b.x - a.x)), s.y - (a.y + t * (b.y - a.y)));
      assert.ok(d >= 10, `${m.id}: ${s.monster} pack at (${s.x},${s.y}) is ${d.toFixed(1)} tiles from the path to the boss`);
      assert.ok(Math.hypot(s.x - b.x, s.y - b.y) >= 12, `${m.id}: ${s.monster} pack too close to the boss`);
    }
  }
});
