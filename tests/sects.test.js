const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, Sc = G.Sects, D = G.Data;
const lv = (n, o) => Object.assign(new E.Player({ tile: { x: 10, y: 20 } }), { level: n, skillPoints: 20 }, o || {});
const mk = (p, defs) => { const monsters = defs.map(([id, x, y]) => new E.Monster(D.Monsters[id], x, y)); const ctx = { player: p, monsters, drops: [] }; G.Combat.ctx = ctx; return ctx; };

test('ten sects, each with route + support skills that exist in Data.Skills', () => {
  const ids = Object.keys(D.Sects); assert.equal(ids.length, 10);
  for (const id of ids) {
    const s = D.Sects[id]; assert.ok(s.name && s.desc && s.color && s.element, id); assert.ok(s.skills.length >= 17, id);
    for (const k of s.skills) { const sk = D.Skills[k]; assert.equal(sk.sect, id); assert.ok(D.WeaponTypes[sk.weapon] || ['chung', 'phap'].includes(sk.weapon), k); assert.ok(sk.mpCost > 0 && sk.cooldown > 0); }
  }
  assert.equal(new Set(ids.map(i => D.Sects[i].name)).size, 10);
});
test('join: needs level 10, sets the sect, free the first time', () => {
  const p = lv(9); assert.deepEqual(Sc.join(p, 'thieulam'), { ok: false, reason: 'level' }); assert.equal(p.sect, null);
  p.level = 10; const gold = p.wallet.luong; assert.equal(Sc.join(p, 'thieulam').ok, true); assert.equal(p.sect, 'thieulam'); assert.equal(p.wallet.luong, gold);
  assert.equal(Sc.join(p, 'thieulam').reason, 'already'); assert.equal(Sc.join(p, 'khong-co').reason, 'unknown');
});
test('changing sect costs money, wipes old sect skills and their bar slots, keeps common skills', () => {
  const p = lv(30); Sc.join(p, 'thieulam'); const sk = D.Sects.thieulam.skills[0]; assert.ok(G.Skills.learn(p, sk)); assert.ok(p.learnedSkills.dao_0, 'basic skill is free');
  assert.ok(p.skillBar.includes(sk)); const points = p.skillPoints;
  p.wallet.luong = 100; assert.equal(Sc.join(p, 'caibang').reason, 'money'); assert.equal(p.sect, 'thieulam');
  p.wallet.luong = 20000; const r = Sc.join(p, 'caibang'); assert.equal(r.ok, true); assert.equal(p.sect, 'caibang'); assert.equal(p.wallet.luong, 20000 - Sc.CHANGE_COST);
  assert.equal(p.learnedSkills[sk], undefined); assert.ok(!p.skillBar.includes(sk)); assert.ok(p.learnedSkills.dao_0, 'basic skills kept'); assert.ok(p.skillPoints > points, 'skill points refunded');
});
test('only the own sect may learn sect skills, and tier level still applies', () => {
  const p = lv(40); const tl = D.Sects.thieulam.skills; assert.equal(G.Skills.canLearn(p, tl[0]).reason, 'sect');
  Sc.join(p, 'thieulam'); assert.equal(G.Skills.canLearn(p, tl[0]).ok, true); assert.equal(G.Skills.canLearn(p, D.Sects.caibang.skills[0]).reason, 'sect');
  const hi = tl.map(k => D.Skills[k]).sort((a, b) => b.tier - a.tier)[0]; p.level = hi.tier - 1; assert.equal(G.Skills.canLearn(p, hi.id).reason, 'level');
});
test('passive bonus: Thiếu Lâm has more HP, other sects are unchanged at the same level', () => {
  const a = lv(20), b = lv(20); Sc.join(a, 'thieulam'); assert.ok(a.maxHp() > b.maxHp()); const c = lv(20); Sc.join(c, 'nga_mi'); assert.ok(c.maxMp() > b.maxMp());
});
test('skill effects: aoe hits neighbours of the target', () => {
  const p = lv(50); Sc.join(p, 'thieulam'); const aoe = Object.values(D.Skills).find(s => s.sect === 'thieulam' && s.aoe); assert.ok(aoe, 'thieulam has an aoe skill');
  G.Skills.reset(); G.Skills.learn(p, aoe.id); p.mp = 999; const oldRand = G.Util.rand; G.Util.rand = () => 0.0; // luôn trúng
  const ctx = mk(p, [['heo_trang', 11, 20], ['heo_trang', 12, 20], ['heo_trang', 25, 25]]); const [a, b, far] = ctx.monsters; const hp = [a.hp, b.hp, far.hp];
  const slot = p.skillBar.indexOf(aoe.id); const r = G.Skills.use(p, slot, a, ctx); assert.equal(r.ok, true); assert.ok(a.hp < hp[0]); assert.ok(b.hp < hp[1], 'neighbour hit'); assert.equal(far.hp, hp[2], 'far monster untouched'); G.Util.rand = oldRand;
});
test('skill effects: stun freezes a monster, poison ticks and can kill, heal restores HP, buff raises damage', () => {
  G.Map.load('huongthuy'); G.Skills.reset(); const p = lv(40); p.mp = 9999; const ctx = mk(p, [['soi_xam', 11, 20]]); const m = ctx.monsters[0];
  m.provoked = true; m.stunned = 2; m.atkCd = 0; let hits = 0; for (let i = 0; i < 10; i++) if (m.update(0.1, { x: 10, y: 20 })) hits++; assert.equal(hits, 0, 'stunned monster does nothing'); for (let i = 0; i < 20; i++) m.update(0.1, { x: 10, y: 20 }); assert.ok(m.stunned <= 0);
  m.hp = m.maxHp = 100; m.stunned = 0; m.poison = { dps: 40, t: 3 }; const killed = []; G.Events.on('monsterKilled', e => killed.push(e)); for (let i = 0; i < 40; i++) G.Combat.updateMonsters(0.1, ctx); assert.equal(m.state, 'dead', 'poison killed it'); assert.equal(killed.length, 1);
  p.hp = 10; Sc.applyHeal(p, 0.5); assert.ok(p.hp >= 10 + p.maxHp() * 0.5 - 1);
  const before = G.Combat.playerStats(p).dmgMax; p.buffs.push({ id: 'x', remaining: 10, atk: 0.5 }); assert.equal(G.Combat.playerStats(p).dmgMax, Math.round(before * 1.5)); p.buffs.length = 0;
});
test('using a sect heal skill heals and a sect buff skill adds a buff with its effects', () => {
  G.Skills.reset(); const p = lv(40); Sc.join(p, 'nga_mi'); const heal = Object.values(D.Skills).find(s => s.sect === 'nga_mi' && s.heal), buff = Object.values(D.Skills).find(s => s.sect === 'nga_mi' && s.buffFx);
  assert.ok(heal && buff); G.Skills.learn(p, heal.id); G.Skills.learn(p, buff.id); p.mp = 9999; p.hp = 5; const ctx = mk(p, []);
  let r = G.Skills.use(p, p.skillBar.indexOf(heal.id), null, ctx); assert.equal(r.ok, true); assert.ok(p.hp > 5);
  r = G.Skills.use(p, p.skillBar.indexOf(buff.id), null, ctx); assert.equal(r.ok, true); assert.ok(p.buffs.some(b => b.id === buff.id));
});
test('sect survives save and load; corrupt sect value is dropped', () => {
  const p = lv(20); Sc.join(p, 'duongmon'); const store = {}; const st = { setItem: (k, v) => { store[k] = v; }, getItem: k => store[k] || null, removeItem: k => delete store[k] };
  G.Save.save(p, st); assert.equal(G.Save.load(st).sect, 'duongmon');
  const o = JSON.parse(store[G.Save.KEY]); o.sect = 'ma-giao'; store[G.Save.KEY] = JSON.stringify(o); assert.equal(G.Save.load(st).sect, null);
});
test('sect master NPC: dialogue lets the player join and reports why not', () => {
  const t = G.Dialogue.open('chuong_mon'); assert.ok(t); assert.ok(t.options.length >= 6);
  const p = lv(5); let r = G.Dialogue.choose('chuong_mon', 'n0', 0, p); assert.ok(/chưa đủ|cấp/i.test(r.text)); assert.equal(p.sect, null);
  p.level = 12; r = G.Dialogue.choose('chuong_mon', 'n0', 0, p); assert.ok(p.sect); assert.ok(r.text.includes(D.Sects[p.sect].name));
  assert.ok(D.Maps.duongchau.npcs.some(n => n.id === 'chuong_mon'));
});
test('animation look: sect colours the player trim', () => {
  const p = lv(20); const base = G.Anim.look(p).trim; Sc.join(p, 'vodang'); assert.equal(G.Anim.look(p).trim, D.Sects.vodang.color); assert.notEqual(base, D.Sects.vodang.color);
});

test('every sect has its own skill effects, a character look to match, and a mountain only its disciples enter', () => {
  const fams = G.Sprites.FAMILIES.map(f => f.id).filter(f => f !== 'ngamy').concat('nga_mi');
  for (const id of Object.keys(D.Sects)) {
    assert.ok(G.FX.SECT_FX[id], id + ' has skill effects'); assert.ok(fams.includes(id), id + ' has a character family');
    const mt = Object.values(D.Maps).filter(m => m.req && m.req.sect === id); assert.equal(mt.length, 1, id + ' has exactly one mountain');
    assert.deepEqual(G.Travel.entryCheck(lv(20, { sect: id === 'thieulam' ? 'vodang' : 'thieulam' }), mt[0].id), { ok: false, reason: 'sect', need: id });
    assert.equal(G.Travel.entryCheck(lv(20, { sect: id }), mt[0].id).ok, true);
  }
});
test('the five newer sects play differently: distinct elements spread, poison for Ngũ Độc, heals for Cổ Mộ, freezes for Côn Lôn', () => {
  const has = (id, f) => D.Sects[id].skills.some(k => D.Skills[k][f]);
  assert.ok(has('ngudoc', 'poison')); assert.ok(has('como', 'heal')); assert.ok(D.Sects.conlon.skills.some(k => D.Skills[k].fx && D.Skills[k].fx.freeze)); assert.ok(has('minhgiao', 'aoe')); assert.ok(has('hoason', 'buffFx'));
  assert.equal(new Set(Object.values(D.Sects).map(s => s.element)).size, 5, 'all five elements are used');
});
test('every skill of every sect can be learned and cast in a fight, and does what its description says', () => {
  const oldRand = G.Util.rand; G.Util.rand = () => 0.0;
  for (const id of Object.keys(D.Sects)) for (const sid of D.Sects[id].skills) {
    const sk = D.Skills[sid], p = lv(80); Sc.join(p, id); G.Skills.reset(); const wi = D.WeaponTypes[sk.weapon] && Object.values(D.Items).find(i => i.wtype === sk.weapon); if (wi) p.equipment.weapon = { id: wi.id, dur: 99 }; assert.ok(G.Skills.learn(p, sid), sid + ' learnable'); p.mp = 9999; p.hp = Math.floor(p.maxHp() / 3);
    const ctx = mk(p, [['heo_trang', 11, 20]]), m = ctx.monsters[0], hp = m.hp, php = p.hp, r = G.Skills.use(p, p.skillBar.indexOf(sid), m, ctx);
    assert.equal(r.ok, true, sid + ' cast');
    if (sk.heal) assert.ok(p.hp > php, sid + ' heals'); else if (sk.buffFx) assert.ok(p.buffs.some(b => b.id === sid), sid + ' buffs'); else if (sk.shield) assert.ok(p.shield > 0, sid + ' shields'); else if (sk.mpGain) assert.ok(p.mp > 0, sid + ' refills'); else assert.ok(m.hp < hp, sid + ' hurts');
  }
  G.Util.rand = oldRand;
});
