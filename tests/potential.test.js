const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, D = G.Data, St = G.Stats, Sc = G.Sects;
const lv = (n, sect, o) => { const p = Object.assign(new E.Player({ tile: { x: 10, y: 20 } }), { level: n, skillPoints: 40 }, o || {}); if (sect) { p.sect = sect; } return p; };
const mk = (p, defs) => { const monsters = defs.map(([id, x, y]) => new E.Monster(D.Monsters[id], x, y)); const ctx = { player: p, monsters, drops: [] }; G.Combat.ctx = ctx; return ctx; };

test('potential points: five per level-up, four stats (sức mạnh, thân pháp, sinh lực, nội lực), spent one at a time', () => {
  const p = new E.Player(); const had = p.potential; p.gainExp(E.expToNext(1)); assert.equal(p.level, 2); assert.equal(p.potential, had + St.PER_LEVEL);
  assert.deepEqual(St.KEYS, ['str', 'agi', 'vit', 'spi']); assert.deepEqual(St.KEYS.map(k => St.NAMES[k]), ['Sức mạnh', 'Thân pháp', 'Sinh lực', 'Nội lực']);
  const q = lv(10, null, { potential: 2 }); assert.equal(St.add(q, 'vit', 1).ok, true); assert.equal(q.potential, 1); assert.equal(q.pstats.vit, 1);
  assert.equal(St.add(q, 'vit', 5).reason, 'noPoints'); assert.equal(St.add(q, 'zzz', 1).reason, 'unknown'); assert.equal(q.potential, 1, 'failed adds cost nothing');
});
test('what a point does: strength = damage, agility = crit & accuracy, vitality = HP, spirit = MP and skill damage', () => {
  const a = lv(30), base = { hp: a.maxHp(), mp: a.maxMp(), dmg: G.Combat.playerStats(a).dmgMax };
  a.pstats = { str: 10, agi: 0, vit: 0, spi: 0 }; assert.ok(G.Combat.playerStats(a).dmgMax > base.dmg);
  a.pstats = { str: 0, agi: 10, vit: 0, spi: 0 }; assert.ok(St.bonus(a).crit > 0 && St.bonus(a).acc > 0 && G.Combat.playerStats(a).accuracy > 0);
  a.pstats = { str: 0, agi: 0, vit: 10, spi: 0 }; assert.ok(a.maxHp() > base.hp && a.maxMp() === base.mp);
  a.pstats = { str: 0, agi: 0, vit: 0, spi: 10 }; assert.ok(a.maxMp() > base.mp && a.maxHp() === base.hp && St.bonus(a).skillPct > 0);
});
test('the same points give different gains in different sects, matched to the sect martial arts', () => {
  const gain = (sect, k) => { const p = lv(30, sect); const b0 = St.bonus(p); p.pstats = { str: 0, agi: 0, vit: 0, spi: 0 }; p.pstats[k] = 10; const b = St.bonus(p); return { hp: b.hp - b0.hp, mp: b.mp - b0.mp, dmgPct: b.dmgPct - b0.dmgPct, crit: b.crit - b0.crit }; };
  assert.ok(gain('thieulam', 'vit').hp > gain('nga_mi', 'vit').hp, 'Thiếu Lâm turns vitality into more HP than Nga Mi');
  assert.ok(gain('nga_mi', 'spi').mp > gain('thieulam', 'spi').mp, 'Nga Mi turns spirit into more MP');
  assert.ok(gain('duongmon', 'agi').crit > gain('thieulam', 'agi').crit, 'Đường Môn gets more crit from agility');
  assert.ok(gain('hoason', 'str').dmgPct > gain('nga_mi', 'str').dmgPct, 'Hoa Sơn gets more damage from strength');
  for (const [id, s] of Object.entries(D.Sects)) { assert.ok(s.affinity && St.KEYS.every(k => s.affinity[k] > 0), id + ' has an affinity'); }
  assert.equal(new Set(Object.values(D.Sects).map(s => St.KEYS.map(k => s.affinity[k]).join())).size, 10, 'ten different growth profiles');
});
test('suggestion spends points by the sect profile; each sect leans toward its own best stat', () => {
  const best = id => { const p = lv(30, id, { potential: 100 }); St.suggest(p); assert.equal(p.potential, 0, id); return St.KEYS.slice().sort((x, y) => p.pstats[y] - p.pstats[x])[0]; };
  assert.equal(best('nga_mi'), 'spi'); assert.equal(best('thieulam'), 'vit'); assert.equal(best('duongmon'), 'agi'); assert.equal(best('hoason'), 'str');
  const free = lv(30, null, { potential: 40 }); St.suggest(free); assert.deepEqual(St.KEYS.map(k => free.pstats[k]), [10, 10, 10, 10], 'no sect: even');
});
test('resetting points refunds them for a fee; stats survive the save', () => {
  const p = lv(20, 'vodang', { potential: 6 }); St.add(p, 'str', 6); p.wallet.luong = 100000; assert.equal(St.reset(p).ok, true); assert.equal(p.potential, 6); assert.equal(p.pstats.str, 0); assert.ok(p.wallet.luong < 100000);
  const poor = lv(20, null, { potential: 0, pstats: { str: 3, agi: 0, vit: 0, spi: 0 } }); poor.wallet.luong = 0; assert.equal(St.reset(poor).reason, 'money'); assert.equal(poor.pstats.str, 3);
  const store = {}, st = { setItem: (k, v) => { store[k] = v; }, getItem: k => store[k] || null }, r = lv(20, 'vodang', { potential: 3, pstats: { str: 40, agi: 20, vit: 20, spi: 17 } }); G.Save.save(r, st);
  const q = G.Save.load(st); assert.equal(q.potential, 3); assert.deepEqual(q.pstats, { str: 40, agi: 20, vit: 20, spi: 17 });
  r.pstats = { str: 999, agi: 0, vit: 0, spi: 0 }; r.potential = 999; G.Save.save(r, st); const c = G.Save.load(st); assert.ok(c.potential + St.spent(c) <= St.PER_LEVEL * c.level, 'cannot save more points than the level earned');
  const old = JSON.parse(JSON.stringify({ v: 3, level: 12, learnedSkills: { dao_10: 2 } })); assert.equal(G.Save.migrate(old).potential, 60, 'older characters get the points they earned'); assert.ok(old.learnedSkills.quyen_0 && old.learnedSkills.dao_10 === 2);
});
test('skill points only go into the sect skills; the four basic skills are free from the start', () => {
  const p = new E.Player(); for (const w of ['quyen', 'con', 'dao', 'chung']) assert.ok(p.learnedSkills[w + '_0'] >= 1, w + '_0 known'); assert.ok(p.skillBar.filter(Boolean).length >= 1);
  const q = lv(40, 'thieulam'); assert.equal(G.Skills.canLearn(q, 'dao_20').reason, 'sectOnly'); assert.equal(G.Skills.canLearn(q, 'quyen_0').reason, 'sectOnly');
  assert.equal(G.Skills.canLearn(q, D.Sects.thieulam.skills[0]).ok, true); const pts = q.skillPoints; assert.ok(G.Skills.learn(q, D.Sects.thieulam.skills[0])); assert.equal(q.skillPoints, pts - 1);
});
test('each sect has 2-3 weapon routes plus a support row (17-22 skills) with a mechanic mix of its own', () => {
  const MECH = ['stun', 'aoe', 'poison', 'heal', 'shield', 'lifesteal', 'multi', 'crit', 'execute', 'mpGain'], sig = {};
  for (const [id, s] of Object.entries(D.Sects)) {
    assert.ok(s.skills.length >= 17 && s.skills.length <= 22, id + ' ' + s.skills.length); for (const r of s.routes) assert.deepEqual(r.skills.map(k => D.Skills[k].tier), r.kind === 'weapon' ? [10, 20, 35, 50, 70] : [15, 30, 30, 45, 60, 60, 80], id + '/' + r.id);
    const m = new Set(); for (const k of s.skills) for (const f of MECH) if (D.Skills[k][f]) m.add(f); assert.ok(m.size >= 3, id + ' uses ' + m.size + ' mechanics'); sig[id] = [...m].sort().join('+') + '|' + s.routes.map(r => r.weapon).join(',');
  }
  assert.equal(new Set(Object.values(sig)).size, 10, 'no two sects share the same mechanic set and routes: ' + JSON.stringify(sig));
});
test('new mechanics: shield absorbs damage, lifesteal heals, multi hits several times, execute bites wounded foes, mpGain refills MP', () => {
  G.Map.load('huongthuy'); const find = f => Object.values(D.Skills).find(s => s.sect && s[f]), arm = (p, sk) => { const it = Object.values(D.Items).find(i => i.wtype === sk.weapon); p.equipment.weapon = it ? { id: it.id, dur: 99 } : null; return p; }; const old = G.Util.rand; G.Util.rand = () => 0;
  { const sk = find('shield'), p = arm(lv(80, sk.sect), sk); G.Skills.reset(); p.learnedSkills[sk.id] = 1; p.skillBar[0] = sk.id; p.mp = 9999; p.hp = p.maxHp(); const ctx = mk(p, [['heo_trang', 11, 20]]);
    assert.equal(G.Skills.use(p, 0, null, ctx).ok, true); assert.ok(p.shield > 0, 'shield up'); const hp = p.hp, sh = p.shield; G.Combat.damagePlayer(ctx, 20, null); assert.equal(p.hp, hp, 'shield soaked it'); assert.ok(p.shield < sh); }
  { const sk = find('lifesteal'), p = arm(lv(80, sk.sect), sk); G.Skills.reset(); p.learnedSkills[sk.id] = 1; p.skillBar[0] = sk.id; p.mp = 9999; p.hp = 5; const ctx = mk(p, [['heo_trang', 11, 20]]); ctx.monsters[0].hp = ctx.monsters[0].maxHp = 99999;
    assert.equal(G.Skills.use(p, 0, ctx.monsters[0], ctx).ok, true); assert.ok(p.hp > 5, 'healed by damage dealt'); }
  { const sk = find('multi'), p = arm(lv(80, sk.sect), sk), hits = []; G.Skills.reset(); p.learnedSkills[sk.id] = 1; p.skillBar[0] = sk.id; p.mp = 9999; const ctx = mk(p, [['heo_trang', 11, 20]]); ctx.monsters[0].hp = ctx.monsters[0].maxHp = 99999; const f = G.Events.on('damage', e => hits.push(e));
    G.Skills.use(p, 0, ctx.monsters[0], ctx); assert.ok(hits.length >= sk.multi, 'hits ' + hits.length + ' of ' + sk.multi); }
  { const sk = find('execute'), p = arm(lv(80, sk.sect), sk); G.Skills.reset(); p.learnedSkills[sk.id] = 1; p.skillBar[0] = sk.id; p.mp = 9999;
    const run = frac => { G.Skills.reset(); p.mp = 9999; const ctx = mk(p, [['heo_trang', 11, 20]]), m = ctx.monsters[0]; m.maxHp = 99999; m.hp = m.maxHp * frac; const h0 = m.hp; G.Skills.use(p, 0, m, ctx); return h0 - m.hp; };
    const avg = f => { let t = 0; for (let i = 0; i < 16; i++) t += run(f); return t / 16; };   // trung bình nhiều lần: một đòn đơn lẻ có thể trượt hoặc chí mạng
    assert.ok(avg(0.2) > avg(0.9) * (1 + sk.execute * 0.5), 'more damage on a wounded target'); }
  { const sk = find('mpGain'), p = arm(lv(80, sk.sect), sk); G.Skills.reset(); p.learnedSkills[sk.id] = 1; p.skillBar[0] = sk.id; p.mp = sk.mpCost; const ctx = mk(p, [['heo_trang', 11, 20]]); G.Skills.use(p, 0, null, ctx); assert.ok(p.mp > p.maxMp() * sk.mpGain * 0.5, 'mp refilled'); }
  G.Util.rand = old;
});
