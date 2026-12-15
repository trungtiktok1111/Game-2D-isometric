const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, D = G.Data, Sk = G.Skills;
const lv = (n, o) => Object.assign(new E.Player({ tile: { x: 10, y: 20 } }), { level: n, skillPoints: 60 }, o || {});
const hold = (p, id) => { p.equipment.weapon = id ? { id, dur: 99 } : null; };
const ctxWith = (p, defs) => { const monsters = defs.map(([id, x, y]) => new E.Monster(D.Monsters[id], x, y)); const c = { player: p, monsters, drops: [] }; G.Combat.ctx = c; return c; };

test('every sect splits its skills into weapon routes plus one support row', () => {
  for (const [id, s] of Object.entries(D.Sects)) {
    assert.ok(Array.isArray(s.routes) && s.routes.length >= 3 && s.routes.length <= 4, id);
    const att = s.routes.filter(r => r.kind === 'weapon'), sup = s.routes.filter(r => r.kind === 'support');
    assert.ok(att.length >= 2 && att.length <= 3, id + ' has 2-3 weapon routes'); assert.equal(sup.length, 1, id + ' has one support row');
    for (const r of att) { assert.ok(D.WeaponTypes[r.weapon], `${id}/${r.id} weapon type ${r.weapon}`); assert.equal(r.skills.length, 5); for (const k of r.skills) { assert.equal(D.Skills[k].weapon, r.weapon); assert.equal(D.Skills[k].route, r.id); } }
    assert.deepEqual(s.skills.slice().sort(), s.routes.flatMap(r => r.skills).sort(), id + ' skills = union of routes');
    for (const k of s.skills) { const sk = D.Skills[k]; assert.equal(sk.sect, id); assert.ok(sk.name && sk.icon && sk.mpCost > 0 && sk.cooldown > 0, k); }
  }
});
test('skill names are unique across all sects', () => {
  const names = Object.values(D.Skills).filter(s => s.sect).map(s => s.name); assert.equal(new Set(names).size, names.length);
});
test('new weapon types exist and each has at least a starter item and a Lv80 item', () => {
  for (const w of ['kiem', 'dao', 'con', 'quyen', 'song', 'phidao', 'phitieu', 'no', 'lua']) {
    assert.ok(D.WeaponTypes[w] && D.WeaponTypes[w].name, w); const its = Object.values(D.Items).filter(i => i.type === 'weapon' && i.wtype === w);
    assert.ok(its.some(i => i.reqLevel <= 1), w + ' starter'); assert.ok(its.some(i => i.reqLevel >= 80), w + ' Lv80');
  }
  for (const i of Object.values(D.Items).filter(i => i.type === 'weapon')) assert.ok(D.WeaponTypes[i.wtype], i.id + ' has wtype');
});
test('ranged weapon types really reach further than melee ones', () => {
  const W = D.WeaponTypes; for (const r of ['phidao', 'phitieu', 'no']) for (const m of ['kiem', 'dao', 'con', 'quyen', 'song']) assert.ok(W[r].range >= W[m].range + 3, `${r} vs ${m}`);
  const dm = D.Sects.duongmon.routes.find(r => r.weapon === 'no'), sl = D.Sects.thieulam.routes.find(r => r.weapon === 'quyen');
  assert.ok(D.Skills[dm.skills[0]].range >= 7); assert.ok(D.Skills[sl.skills[0]].range <= 3);
});
test('a route skill is refused without the matching weapon and works once it is held', () => {
  const p = lv(40); G.Sects.join(p, 'duongmon'); const id = D.Sects.duongmon.routes.find(r => r.weapon === 'no').skills[0];
  assert.ok(Sk.learn(p, id)); const slot = p.skillBar.indexOf(id); Sk.reset(); p.mp = 999;
  const c = ctxWith(p, [['heo_trang', 17, 20]]), m = c.monsters[0];
  hold(p, 'kiem_go'); assert.equal(Sk.use(p, slot, m, c).reason, 'weapon');
  hold(p, null); assert.equal(Sk.use(p, slot, m, c).reason, 'weapon');
  hold(p, Object.values(D.Items).find(i => i.wtype === 'no').id); const r = Sk.use(p, slot, m, c); assert.equal(r.ok, true, 'crossbow shot from 7 tiles away');
});
test('support row needs no weapon; choice pairs allow only one of the two', () => {
  const p = lv(80); G.Sects.join(p, 'thieulam'); hold(p, null); const sup = D.Sects.thieulam.routes.find(r => r.kind === 'support');
  const buff = sup.skills.map(k => D.Skills[k]).find(s => s.weapon === 'chung'); assert.ok(Sk.learn(p, buff.id)); Sk.reset();
  assert.equal(Sk.use(p, p.skillBar.indexOf(buff.id), null).ok, true);
  const pair = sup.skills.map(k => D.Skills[k]).filter(s => s.choice); assert.ok(pair.length >= 2);
  const [a, b] = pair.filter(s => s.choice === pair[0].choice); assert.ok(a && b, 'a pair shares a choice key');
  assert.ok(Sk.learn(p, a.id)); assert.equal(Sk.canLearn(p, b.id).reason, 'choice');
});
test('joining a sect hands over a starter weapon for each route and equips one when empty-handed', () => {
  const p = lv(10); hold(p, null); G.Sects.join(p, 'duongmon');
  const types = D.Sects.duongmon.routes.filter(r => r.kind === 'weapon').map(r => r.weapon);
  const have = new Set(p.inventory.filter(Boolean).map(s => D.Items[s.id].wtype).concat(p.equipment.weapon ? [D.Items[p.equipment.weapon.id].wtype] : []));
  for (const t of types) assert.ok(have.has(t), 'got ' + t);
  assert.equal(D.Items[p.equipment.weapon.id].wtype, types[0]);
});
test('auto-combat: a ranged fighter shoots from afar instead of walking up', () => {
  const p = lv(20); G.Sects.join(p, 'duongmon'); hold(p, Object.values(D.Items).find(i => i.wtype === 'no').id);
  const c = ctxWith(p, [['heo_trang', 16, 20]]), m = c.monsters[0]; G.Combat.state.target = m; G.Combat.state.auto = true; G.Combat.state.atkCd = 0; p.skillBar = Array(9).fill(null);
  const hp = m.hp, oldRand = G.Util.rand; G.Util.rand = () => 0; try { G.Combat.tick(0.1, c); } finally { G.Util.rand = oldRand; G.Combat.state.auto = false; G.Combat.state.target = null; }
  assert.ok(m.hp < hp, 'hit from 6 tiles'); assert.equal(p.path.length, 0, 'did not walk in');
});
test('save v4 with old sect skill ids: refunds their points and clears them from the bar', () => {
  const raw = JSON.stringify({ v: 4, name: 'A', level: 30, exp: 0, hp: 100, mp: 50, skillPoints: 2, learnedSkills: { quyen_0: 1, thieulam_10: 3, thieulam_20: 2 }, skillBar: ['quyen_0', 'thieulam_10', 'thieulam_20', null, null, null, null, null, null], sect: 'thieulam', tile: { x: 5, y: 5 } });
  const o = G.Save.fromJSON(raw); assert.ok(o); assert.equal(o.skillPoints, 7); assert.deepEqual(Object.keys(o.learnedSkills), ['quyen_0']); assert.deepEqual(o.skillBar.slice(0, 3), ['quyen_0', null, null]);
});
test('each weapon route flies its own projectile (knife, dart, bolt, sword qi, palm qi, ribbon)', () => {
  const FX = G.FX, S = D.Skills, sub = id => { FX.clear(); FX.cast(FX.planForSkill(S[id]), { x: 5, y: 5 }, { x: 11, y: 5 }); const f = FX.list.find(f => f.kind === 'proj'); return f && f.sub; };
  assert.equal(sub('duongmon_phidao_10'), 'knife'); assert.equal(sub('duongmon_phitieu_10'), 'dart'); assert.equal(sub('duongmon_no_10'), 'bolt');
  assert.equal(sub('hoason_kiemkhi_10'), 'qi'); assert.equal(sub('vodang_chuong_10'), 'orb'); assert.equal(sub('como_lua_10'), 'ribbon'); assert.equal(sub('ngudoc_ht_30a'), 'talisman');
  assert.equal(sub('thieulam_quyen_10'), undefined, 'melee fist hits in place');
  const calls = []; const ctx = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (k in t ? t[k] : (...a) => calls.push(k)), set: (t, k, v) => { t[k] = v; return true; } });
  FX.clear(); for (const s of Object.values(S).filter(s => s.sect)) FX.cast(FX.planForSkill(s), { x: 5, y: 5 }, s.weapon === 'chung' ? null : { x: 9, y: 6 });
  for (let i = 0; i < 20; i++) { FX.step(0.05); FX.draw(ctx, { x: 0, y: 0, w: 800, h: 600 }, 0.05); } assert.ok(calls.length > 100);
});
test('auto-play keeps to one route: learns only that route + support, never swaps to another weapon type', () => {
  const A = G.Auto, p = lv(40); G.Sects.join(p, 'duongmon'); p.equipment.weapon = { id: 'no_tre', dur: 99 }; p.inventory = p.inventory.map(() => null); p.skillPoints = 12;
  A.learnSkills(p); const routes = new Set(Object.keys(p.learnedSkills).map(k => D.Skills[k]).filter(s => s.sect).map(s => s.route)); assert.deepEqual([...routes].sort(), ['ht', 'no']);
  G.Inventory.add(p, 'phidao_hoa_van', 1); A.equipBest(p); assert.equal(p.equipment.weapon.id, 'no_tre', 'a stronger throwing knife does not replace the crossbow');
  G.Inventory.add(p, 'no_thiet_boi', 1); A.equipBest(p); assert.equal(p.equipment.weapon.id, 'no_thiet_boi', 'a stronger crossbow does');
});
test('joining while holding a weapon the sect never uses swaps to the starter of its first route', () => {
  const p = lv(10); G.Inventory.add(p, 'kiem_go', 1); G.Inventory.equip(p, G.Inventory.findItem(p, 'kiem_go')); G.Sects.join(p, 'duongmon');
  assert.equal(D.Items[p.equipment.weapon.id].wtype, 'phidao'); assert.ok(G.Inventory.findItem(p, 'kiem_go') >= 0, 'old sword kept in the bag');
  const q = lv(10); G.Inventory.add(q, 'kiem_go', 1); G.Inventory.equip(q, G.Inventory.findItem(q, 'kiem_go')); G.Sects.join(q, 'vodang'); assert.equal(q.equipment.weapon.id, 'kiem_go', 'Võ Đang has a sword route: keep it');
});
test('every reused skill painting points at a real new skill and an existing file', () => {
  const fs = require('fs'), path = require('path'), A = G.ArtIcons.SKILLART; assert.equal(Object.keys(A).length, 50); assert.equal(new Set(Object.values(A)).size, 50);
  for (const [id, f] of Object.entries(A)) { assert.ok(D.Skills[id], id); assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/ui/skills', f + '.webp')), f); }
});
