const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const S = G.Skills, E = G.Entities;
function mk(level = 10, points = 5) { S.reset(); const p = new E.Player({ level, skillPoints: points, tile: { x: 10, y: 20 } }); p.sect = 'thieulam'; p.mp = p.maxMp(); return p; }
const SK = 'thieulam_quyen_10';
const dummy = () => { const m = new E.Monster(G.Data.Monsters.heo_trang, 11, 20); m.maxHp = m.hp = 1e9; return m; };
test('learn blocked with zero points and leaves state untouched', () => {
  const p = mk(10, 0);
  assert.deepEqual(S.canLearn(p, SK), { ok: false, reason: 'noPoints' });
  assert.equal(S.learn(p, SK), false); assert.equal(p.skillPoints, 0); assert.equal(p.learnedSkills[SK], undefined);
});
test('learn blocked by level tier', () => { const p = mk(10, 5); assert.equal(S.canLearn(p, 'thieulam_quyen_20').reason, 'level'); assert.equal(S.canLearn(p, 'nope').reason, 'unknown'); });
test('learn consumes a point, raises rank, auto-assigns first free slot once', () => {
  const p = mk(10, 5); assert.equal(S.learn(p, SK), true);
  assert.equal(p.skillPoints, 4); assert.equal(p.learnedSkills[SK], 1); assert.equal(p.skillBar[4], SK, 'first free slot after the four basics');
  S.learn(p, SK); assert.equal(p.learnedSkills[SK], 2); assert.equal(p.skillBar.filter(x => x === SK).length, 1);
});
test('max rank enforced', () => {
  const p = mk(10, 99); const max = G.Data.Skills[SK].maxRank;
  for (let i = 0; i < max; i++) assert.equal(S.learn(p, SK), true);
  assert.equal(S.canLearn(p, SK).reason, 'maxRank'); assert.equal(S.learn(p, SK), false);
});
test('cooldown blocks reuse without charging mp, tick releases it', () => {
  const p = mk(); const t = dummy();
  const r1 = S.use(p, 0, t); assert.equal(r1.ok, true); const mp = p.mp;
  assert.equal(S.use(p, 0, t).reason, 'cooldown'); assert.equal(p.mp, mp);
  assert.ok(S.cooldownLeft(0) > 0); S.tick(G.Data.Skills.quyen_0.cooldown + 0.1, p);
  assert.equal(S.cooldownLeft(0), 0); assert.equal(S.use(p, 0, t).ok, true);
});
test('mp cost deducted and mp shortage rejected', () => {
  const p = mk(); const t = dummy(); const before = p.mp;
  S.use(p, 0, t); assert.equal(p.mp, before - G.Data.Skills.quyen_0.mpCost);
  S.reset(); p.mp = 0; assert.equal(S.use(p, 0, t).reason, 'mp');
});
test('empty slot rejected', () => { const p = mk(); assert.equal(S.use(p, 8, dummy()).reason, 'empty'); });
test('out of range rejected without cost', () => {
  const p = mk(); const t = dummy(); t.tile = { x: 30, y: 20 }; const mp = p.mp;
  assert.equal(S.use(p, 0, t).reason, 'range'); assert.equal(p.mp, mp); assert.equal(S.cooldownLeft(0), 0);
});
test('spamming use never makes mp negative', () => {
  const p = mk(); const t = dummy();
  for (let i = 0; i < 100; i++) { S.use(p, 0, t); S.tick(0.5, p); assert.ok(p.mp >= 0); }
});
test('support skill adds a buff and expires', () => {
  const p = mk(40, 5); assert.equal(S.use(p, 3, null).ok, true);
  assert.equal(p.buffs.length, 1); S.tick(999, p); assert.equal(p.buffs.length, 0);
});
test('autoUse picks first usable damage skill, reports range', () => {
  const p = mk(); const t = dummy(); p.skillBar = ['quyen_0', null, null, null, null, null, null, null, null];
  assert.equal(S.autoUse(p, t).ok, true); assert.equal(S.autoUse(p, t).ok, false);
  S.reset(); t.tile = { x: 30, y: 20 }; assert.equal(S.autoUse(p, t).reason, 'range');
});
test('assign rejects unlearned skills', () => { const p = mk(); assert.equal(S.assign(p, 6, SK), false); S.learn(p, SK); assert.equal(S.assign(p, 6, SK), true); assert.equal(p.skillBar[6], SK); });
