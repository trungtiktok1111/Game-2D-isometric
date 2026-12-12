const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, D = G.Data, Q = G.Quests, Dy = G.Daily;
const lv = (n, sect) => { const p = new E.Player({ tile: { x: 10, y: 20 } }); p.level = n; p.sect = sect || null; p.quests = Q.fresh(); return p; };
const onDay = (iso, fn) => { const old = Q.today; Q.today = () => iso; try { return fn(); } finally { Q.today = old; } };
const KINDS = p => Dy.SLOTS.map(id => (Q.status(p, id), D.Quests[id].kind));

test('three daily slots (d_1 local chore, d_2 hard job, d_3 sect duty) exist and carry a kind each day', () => {
  assert.deepEqual(Dy.SLOTS, ['d_1', 'd_2', 'd_3']); const p = lv(30, 'thieulam');
  for (const id of Dy.SLOTS) { Q.status(p, id); const q = D.Quests[id]; assert.ok(q.daily && q.kind && q.name && q.desc && q.objectives.length && q.reward.exp > 0, id); }
  assert.ok(D.Quests.d_3.needSect && D.Quests.d_3.alt.includes('chuong_mon'));
  assert.equal(D.Quests.d_kill, undefined, 'the old "kill 30 anything" dailies are gone');
});
test('the kind changes from day to day: over two weeks every slot sees several different kinds', () => {
  const seen = { d_1: new Set(), d_2: new Set(), d_3: new Set() };
  for (let d = 1; d <= 14; d++) onDay('2027-03-' + String(d).padStart(2, '0'), () => { const p = lv(40, 'vodang'); KINDS(p); for (const id of Dy.SLOTS) seen[id].add(D.Quests[id].kind); });
  for (const id of Dy.SLOTS) assert.ok(seen[id].size >= 3, id + ' kinds: ' + [...seen[id]]);
  const all = new Set([...seen.d_1, ...seen.d_2, ...seen.d_3]); for (const k of ['hunt', 'gather', 'travel', 'duo', 'boss', 'sect']) assert.ok(all.has(k), 'kind ' + k + ' appears: ' + [...all]);
});
test('same day, same level: same quests for everybody; a new day or a new level can change them', () => {
  const a = onDay('2027-03-05', () => { const p = lv(40, 'vodang'); KINDS(p); return Dy.SLOTS.map(id => D.Quests[id].name + JSON.stringify(D.Quests[id].objectives)); });
  const b = onDay('2027-03-05', () => { const p = lv(40, 'vodang'); KINDS(p); return Dy.SLOTS.map(id => D.Quests[id].name + JSON.stringify(D.Quests[id].objectives)); });
  assert.deepEqual(a, b);
  const c = onDay('2027-03-06', () => { const p = lv(40, 'vodang'); KINDS(p); return Dy.SLOTS.map(id => D.Quests[id].name + JSON.stringify(D.Quests[id].objectives)); }); assert.notDeepEqual(a, c);
});
test('targets fit the player: monsters near the level, thôn and huyện for beginners, real places only', () => {
  for (const L of [3, 12, 25, 47, 66, 88]) for (let d = 1; d <= 10; d++) onDay('2027-04-' + String(d).padStart(2, '0'), () => {
    const p = lv(L, L >= 10 ? 'hoason' : null); KINDS(p);
    for (const id of Dy.SLOTS) { const q = D.Quests[id]; if (id === 'd_3' && !p.sect) continue;
      for (const o of q.objectives) {
        if (o.type === 'kill' && o.monster) { const m = D.Monsters[o.monster]; assert.ok(m && !m.isBoss, id + ' ' + o.monster); assert.ok(m.level <= L + 6 && m.level >= Math.min(L, 10) - 14, `${q.kind} Lv${m.level} for a Lv${L} player`); }
        if (o.type === 'collect') assert.ok(D.Items[o.item], o.item);
        if (o.type === 'visit') assert.ok(D.Maps[o.map] && !D.Maps[o.map].battleground, o.map);
        if (o.type === 'boss') { const b = D.Bosses[o.boss]; assert.ok(b && b.level <= L + 8, 'boss ' + o.boss + ' for Lv' + L); }
      }
      assert.ok(q.minLevel <= L, id + ' min level');
    }
  });
});
test('sect duty hunts the sect hunting area band that matches the level, in the own sect map', () => {
  const p = lv(45, 'conlon'); for (let d = 1; d <= 20; d++) onDay('2027-05-' + String(d).padStart(2, '0'), () => { Q.status(p, 'd_3'); const q = D.Quests.d_3;
    if (q.kind === 'sect') for (const o of q.objectives) { const m = D.Monsters[o.monster]; assert.equal(m.field, 'sect'); assert.equal(m.band, 4, 'Lv45 = Thạch Lâm'); assert.ok(D.Maps.son_mon_con_lon.monsterSpawns.some(s => s.monster === o.monster), 'lives in the own sect map'); assert.ok(q.desc.includes('Thạch Lâm')); } });
});
test('accepting snapshots the quest: it survives a new day, a level-up and a save/load, then pays out', () => {
  const p = lv(30, 'vodang'); p.mp = 1; let id;
  onDay('2027-06-01', () => { id = 'd_1'; Q.status(p, id); assert.equal(Q.accept(p, id).ok, true); });
  const name = D.Quests[id].name, objs = JSON.stringify(D.Quests[id].objectives);
  onDay('2027-06-02', () => { p.level = 35; Q.status(p, 'd_2'); assert.equal(D.Quests[id].name, name, 'active quest keeps its definition'); assert.equal(JSON.stringify(D.Quests[id].objectives), objs); });
  const store = {}, st = { setItem: (k, v) => { store[k] = v; }, getItem: k => store[k] || null }; G.Save.save(p, st); D.Quests.d_1.name = 'x'; const q = G.Save.load(st);
  onDay('2027-06-02', () => { Q.status(q, 'd_1'); assert.equal(D.Quests.d_1.name, name, 'restored from the save'); assert.equal(Q.status(q, 'd_1'), 'active'); });
});
test('finishing a daily pays level-scaled rewards and locks that slot until tomorrow', () => {
  const p = lv(30, 'vodang'); onDay('2027-07-01', () => {
    Q.status(p, 'd_1'); const q = D.Quests.d_1; Q.accept(p, 'd_1'); for (const o of q.objectives) { if (o.type === 'collect') G.Inventory.add(p, o.item, o.n); if (o.type === 'kill') p.quests.active.d_1.progress[q.objectives.indexOf(o)] = o.n; if (o.type === 'visit') p.quests.active.d_1.progress[q.objectives.indexOf(o)] = 1; if (o.type === 'boss') p.quests.active.d_1.progress[q.objectives.indexOf(o)] = 1; }
    assert.equal(Q.status(p, 'd_1'), 'ready'); const lu = p.wallet.luong; assert.equal(Q.turnIn(p, 'd_1').ok, true); assert.ok(p.wallet.luong > lu); assert.equal(Q.status(p, 'd_1'), 'done'); assert.equal(Q.accept(p, 'd_1').reason, 'doneToday'); });
  onDay('2027-07-02', () => { assert.equal(Q.status(p, 'd_1'), 'available'); });
});
test('old saves with the retired dailies load cleanly, and tampered snapshots are rejected', () => {
  const o = Q.sanitize({ done: [], active: { d_kill: { progress: [3] } }, daily: { d_sect: '2027-01-01' } }); assert.deepEqual(o.active, {}); assert.deepEqual(o.daily, {});
  const bad = Q.sanitize({ done: [], active: { d_1: { progress: [0], def: { name: 'Hack', objectives: [{ type: 'kill', monster: 'khong_co', n: 1 }], reward: { exp: 1e12, luong: 1e12 } } } }, daily: {} }); assert.deepEqual(bad.active, {}, 'unknown monster / absurd reward dropped');
});
test('auto can work a collect objective for any item (not just the old hard-coded one)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'auto.js'), 'utf8'); assert.ok(!/'gau_meo'/.test(src), 'no hard-coded gau_meo in auto.js');
});
