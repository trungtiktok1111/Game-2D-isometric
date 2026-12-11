const { test, assert, tests } = require('../harness');
const { createSim } = require('./sim');

// Thế giới mô phỏng tối giản; G.Auto là bộ não duy nhất (sim không còn tự quyết định gì).
const world = (o) => { const sim = createSim(Object.assign({ seed: 3 }, o)); const A = sim.G.Auto; A.cfg = A.sanitize(Object.assign({ on: true }, o && o.cfg)); A.cfg.on = true; A.reset(); return Object.assign(sim, { A }); };
const run = (w, sec) => { const n = Math.round(sec / 0.2); for (let i = 0; i < n; i++) w.tick(0.2); };

test('auto: sanitize fixes garbage and always starts switched off', () => {
  const { G } = world(); const A = G.Auto;
  const c = A.sanitize({ on: true, goal: 'nope', farmMap: 'duongchau', bossId: 'x', sect: 'zzz', hpPct: 999, mpPct: -4, stopLevel: 'a', jobs: { quests: 'yes', dungeon: false } });
  assert.equal(c.on, false); assert.equal(c.goal, 'free'); assert.equal(c.farmMap, 'huongthuy', 'safe map is not a farm map');
  assert.equal(c.hpPct, 90); assert.equal(c.mpPct, 0); assert.equal(c.stopLevel, 0); assert.equal(c.jobs.quests, true, 'non-boolean ignored'); assert.equal(c.jobs.dungeon, false);
  assert.deepEqual(A.sanitize(undefined), A.fresh());
});
test('auto: route finder follows portals and never routes through the dungeon', () => {
  const { G } = world(); const A = G.Auto;
  assert.equal(A.nextHop('duongchau', 'bacthaonguyen'), 'huongthuy'); assert.equal(A.nextHop('hoa_dia', 'duongchau'), 'sa_mac'); assert.equal(A.nextHop('huongthuy', 'huongthuy'), null);
  assert.equal(A.nextHop('duongchau', 'phoban_hang'), null);
});
test('auto: with the free goal a fresh level-1 character takes the first quest, hunts and levels up with nobody touching it', () => {
  const w = world(); run(w, 25 * 60);
  assert.ok(w.p.level >= 8, 'level ' + w.p.level); assert.ok(w.p.quests.done.length >= 2, 'quests ' + w.p.quests.done);
  assert.ok(w.stat.kills > 40);
});
test('auto: it restocks potions, equips what it buys and joins a sect on its own', () => {
  const w = world(); w.p.level = 12; w.p.exp = 0; w.p.wallet.luong = 60000; w.G.Inventory.add(w.p, 'hp_potion', 1);
  run(w, 3 * 60);
  assert.ok(w.G.Inventory.count(w.p, 'hp_potion') >= 40, 'potions ' + w.G.Inventory.count(w.p, 'hp_potion'));
  assert.equal(w.p.sect, 'vodang', 'joined the chosen sect'); assert.ok(w.p.equipment.weapon, 'wields something'); assert.ok(w.p.equipment.armor, 'wears armour');
});
test('auto: jobs can be switched off individually', () => {
  const w = world({ cfg: { jobs: { sect: false, gear: false, supplies: false } } }); w.p.level = 12; w.p.wallet.luong = 60000; run(w, 3 * 60);
  assert.ok(!w.p.sect, 'no sect'); assert.ok(!w.p.equipment.armor, 'no shopping');
});
test('auto: the farm goal travels to the chosen map and stays there', () => {
  const w = world({ cfg: { goal: 'farm', farmMap: 'bacthaonguyen', jobs: { quests: false } } }); w.p.level = 30; w.p.wallet.luong = 90000; run(w, 4 * 60);
  assert.equal(w.S.mapId, 'bacthaonguyen'); assert.ok(w.stat.kills > 5, 'kills ' + w.stat.kills);
});
test('auto: the dungeon goal clears the dungeon and returns to town', () => {
  const w = world({ cfg: { goal: 'dungeon' } }); w.p.level = 24; w.p.wallet.luong = 90000; w.G.Inventory.add(w.p, 'hp_potion', 60);
  for (let i = 0; i < 40 * 60 * 5 && w.G.Dungeon.remaining(w.p) > 0 || w.G.Dungeon.state; i++) w.tick(0.2);
  assert.equal(w.G.Dungeon.remaining(w.p), 0, 'used every daily run'); assert.ok(w.stat.dungeons >= 2, 'ran ' + w.stat.dungeons);
  run(w, 30); assert.ok(!w.G.Dungeon.state, 'dungeon over'); assert.notEqual(w.S.mapId, w.G.Dungeon.MAP);
});
test('auto: the boss goal walks to the boss and fights it; dying twice makes it give up and fall back to free', () => {
  const w = world({ cfg: { goal: 'boss', bossId: 'hac_phong' } }); w.p.level = 40; w.p.wallet.luong = 90000; w.G.Inventory.add(w.p, 'hp_potion', 90);
  run(w, 120); assert.equal(w.S.mapId, 'bacthaonguyen', 'travelled to the boss map'); assert.ok(w.G.Combat.state.target && w.G.Combat.state.target.isBoss, 'targets the boss');
  const A = w.A; A.st.cur = { kind: 'boss', map: 'bacthaonguyen', boss: 'hac_phong', goal: true };
  w.G.Events.emit('playerDied', {}); w.G.Events.emit('playerDied', {});
  assert.equal(A.cfg.goal, 'free'); assert.ok(A.st.bossCd.hac_phong > A.st.clock, 'boss on cooldown');
});
test('auto: stop level switches it off', () => {
  const w = world({ cfg: { stopLevel: 5 } }); run(w, 15 * 60);
  assert.equal(w.A.cfg.on, false); assert.ok(w.p.level >= 5);
});
test('auto: user input pauses it, then it carries on', () => {
  const w = world(); run(w, 20); w.A.interrupt(5); const t0 = w.A.st.clock; w.A.st.think = 0; const before = w.A.st.status;
  run(w, 4); assert.ok(/nhường/.test(w.A.st.status)); run(w, 8); assert.ok(!/nhường/.test(w.A.st.status));
});
test('auto: forging raises equipped gear to the chosen level but never past the safe level without protection', () => {
  const w = world(); const { p, G } = w; G.Inventory.add(p, 'kiem_go', 1); G.Inventory.equip(p, G.Inventory.findItem(p, 'kiem_go'));
  p.wallet.luong = 1e7; G.Inventory.add(p, 'huyen_tinh', 200); w.A.cfg.enhanceTo = 8;
  w.A.forgeAll(p); const plus = p.equipment.weapon.plus || 0;
  assert.ok(plus >= 1 && plus <= G.Forge.SAFE, 'plus ' + plus);
});
test('auto: unspent skill points are learned and put on the skill bar', () => {
  const w = world(); w.p.level = 20; w.p.skillPoints = 4; w.p.sect = 'thieulam'; const n = w.A.learnSkills(w.p);
  assert.ok(n >= 1 && w.p.skillPoints < 4); assert.ok(w.p.skillBar.some(id => id && id.startsWith('thieulam_'))); assert.equal(w.p.potential, 0, 'potential points were spent too'); assert.ok(w.G.Stats.spent(w.p) > 0);
  const n2 = world(); n2.p.level = 20; n2.p.skillPoints = 4; assert.equal(n2.A.learnSkills(n2.p), 0, 'no sect, no skill points spent'); assert.equal(n2.p.skillPoints, 4);
});
test('auto: daily extras (milestone rewards) are claimed without opening any panel', () => {
  const w = world(); w.p.level = 12; let claimed = 0; w.A.host.claimDaily = () => { claimed++; return true; };
  w.A.st.claimT = -100; run(w, 3);
  assert.ok(claimed >= 1); assert.ok(w.p.milestonesClaimed.length >= 1, 'milestone ' + JSON.stringify(w.p.milestonesClaimed));
});

test('auto: on foot (no teleporting) it walks through the portals to the farm map and fights there', () => {
  const w = world({ walk: true, cfg: { goal: 'farm', farmMap: 'bacthaonguyen', jobs: { quests: false } } }); w.p.level = 30; w.p.wallet.luong = 90000; w.G.Inventory.add(w.p, 'hp_potion', 80);
  run(w, 8 * 60); assert.equal(w.S.mapId, 'bacthaonguyen'); assert.ok(w.stat.travel >= 2, 'portal hops ' + w.stat.travel); assert.ok(w.stat.kills > 3);
});
// nhân vật cấp cao có trang bị tương xứng (đồ cao nhất đủ cấp cho mỗi ô), để không chết ngay ở bãi quái hợp cấp
const geared = w => { const D = w.G.Data, best = {}; for (const [id, it] of Object.entries(D.Items)) if (['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'].includes(it.type) && (it.reqLevel || 1) <= w.p.level && (!best[it.type] || (it.reqLevel || 1) > (D.Items[best[it.type]].reqLevel || 1))) best[it.type] = id; for (const id of Object.values(best)) w.G.Inventory.add(w.p, id, 1); w.A.equipBest(w.p); w.p.hp = w.p.maxHp(); };
// học đủ kỹ năng của phái (quái cùng dải cấp giờ đủ trâu để không thể hạ chỉ bằng đòn cơ bản)
const skilled = w => { w.p.sect = 'vodang'; for (const s of Object.values(w.G.Data.Skills)) if (s.sect === 'vodang' && w.p.level >= s.tier) { w.p.learnedSkills[s.id] = s.maxRank; const i = w.p.skillBar.indexOf(null); if (i >= 0) w.p.skillBar[i] = s.id; } w.p.mp = w.p.maxMp(); };
const quiet = { quests: false, dungeon: false, boss: false, sect: false, gear: false, forge: false, supplies: false };
test('auto: when the best map is being avoided and the fallback map only has monsters far below its level, it still fights there instead of idling with "Luyện cấp"', () => {
  const w = world({ cfg: { goal: 'free', jobs: quiet } }); w.p.level = 93; w.p.wallet.luong = 90000; w.G.Inventory.add(w.p, 'hp_potion', 80); geared(w); skilled(w); w.A.st.avoid.hoa_dia = 1e9; w.S.changeMap('sa_mac');
  run(w, 3 * 60); assert.equal(w.S.mapId, 'sa_mac'); assert.ok(w.stat.kills > 3, 'kills ' + w.stat.kills);
});
test('auto: on a chosen farm map where every monster is too weak it still fights them instead of standing still', () => {
  const w = world({ cfg: { goal: 'farm', farmMap: 'sa_mac', jobs: quiet } }); w.p.level = 93; w.p.wallet.luong = 90000; w.G.Inventory.add(w.p, 'hp_potion', 80); geared(w); skilled(w); w.S.changeMap('sa_mac');
  run(w, 3 * 60); assert.equal(w.S.mapId, 'sa_mac'); assert.ok(w.stat.kills > 3, 'kills ' + w.stat.kills);
});
test('auto: the siege goal enters the battleground, fights and captures, then carries on afterwards', () => {
  const w = world({ cfg: { goal: 'siege' } }); w.p.level = 30; w.p.sect = 'vodang'; w.p.wallet.luong = 0; w.G.Inventory.add(w.p, 'hp_potion', 60);
  let seen = false, moved = false; const t0 = { x: -1, y: -1 };
  for (let i = 0; i < 5 * 60 * 5 && !(seen && !w.G.PvP.state.active); i++) { w.tick(0.2); if (w.G.PvP.state.active) { seen = true; if (t0.x < 0) Object.assign(t0, w.p.tile); else if (Math.abs(w.p.tile.x - t0.x) + Math.abs(w.p.tile.y - t0.y) > 6) moved = true; } }
  assert.ok(seen, 'siege started'); assert.ok(moved, 'the player walked towards the fight'); assert.ok(!w.G.PvP.state.active, 'siege ended'); assert.ok(w.G.PvP.lastResult, 'result recorded');
  assert.ok(w.A.st.siegeCd > 0, 'will not re-enter immediately');
});

const out = []; for (const t of tests) { try { t.fn(); out.push({ name: t.name, ok: true }); } catch (e) { out.push({ name: t.name, ok: false, msg: String(e.message).split('\n').slice(0, 3).join(' | ') }); } }
console.log(JSON.stringify(out));
