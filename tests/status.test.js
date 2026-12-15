// Hiệu ứng trạng thái (G.Status): làm chậm, đóng băng, thiêu đốt, chảy máu, trói chân, câm lặng, phá giáp, suy nhược, đẩy/kéo, phản sát thương, né tránh;
// kỹ năng môn phái gây lên quái; quái và boss gây lên người chơi (đồ giảm choáng có tác dụng); boss có chiêu đặc biệt.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), S = G.Status, C = G.Combat, E = G.Entities, K = G.Skills, D = G.Data;
const mkCtx = (opts = {}) => {
  G.Map.load('huongthuy'); K.reset();
  const player = new E.Player({ tile: { x: 10, y: 20 }, level: opts.level || 40 }); player.hp = player.maxHp(); player.mp = player.maxMp();
  const proto = Object.values(D.Monsters).filter(m => m.field).sort((a, b) => Math.abs(a.level - (opts.mlevel || 40)) - Math.abs(b.level - (opts.mlevel || 40)))[0];
  const monsters = (opts.n === 0 ? [] : [0, 1, 2].map(i => new E.Monster(Object.assign({}, proto, opts.def || {}), 11 + i, 20)));
  Object.assign(C.state, { auto: false, autoLoot: false, waypoints: [], wpIndex: 0, target: null, deadWait: 0, randomTarget: false, range: 500 });
  return { player, monsters, drops: [] };
};
const learn = (p, id) => { p.learnedSkills[id] = 5; p.skillBar = [id]; const w = D.Skills[id] && D.WeaponTypes[D.Skills[id].weapon] && Object.values(D.Items).find(i => i.wtype === D.Skills[id].weapon); if (w) p.equipment.weapon = { id: w.id, dur: 99 }; };   // cầm đúng binh khí của lộ tuyến
const cast = (ctx, id, target) => { const p = ctx.player; learn(p, id); p.mp = p.maxMp(); K.reset(); const old = G.Util.rand; G.Util.rand = () => 0; try { return K.use(p, 0, target || ctx.monsters[0], ctx); } finally { G.Util.rand = old; } };   // rand = 0: luôn trúng

test('Status: monsters can be slowed (speed) and the slow wears off', () => {
  const m = mkCtx().monsters[0], v0 = m.speedMul(); S.apply(m, 'slow', { pct: 0.4, t: 3 });
  assert.ok(Math.abs(m.speedMul() - v0 * 0.6) < 1e-9, 'speedMul ' + m.speedMul()); for (let i = 0; i < 40; i++) S.tick(m, 0.1); assert.equal(m.speedMul(), v0);
});
test('Status: a slowed monster attacks less often', () => {
  const ctx = mkCtx(); const m = ctx.monsters[0]; m.tile = { x: 11, y: 20 }; S.apply(m, 'slow', { pct: 0.5, t: 99 }); ctx.player.tile = { x: 10, y: 20 };
  const r = m.update(0.01, ctx.player.tile); assert.ok(r && r.attack); assert.ok(m.atkCd >= 2.3, 'atkCd ' + m.atkCd);
});
test('Status: freeze holds a monster still and makes it take more damage', () => {
  const ctx = mkCtx(), m = ctx.monsters[0]; S.apply(m, 'freeze', { t: 2 });
  assert.ok(m.stunned >= 2 - 1e-9 && S.cantAct(m)); assert.ok(S.dmgTakenMul(m) > 1);
  const p = ctx.player; G.Util.seed(3); let a = 0, b = 0; for (let i = 0; i < 300; i++) { a += C.calcDamage(p, m).amount; } S.cleanse(m); for (let i = 0; i < 300; i++) b += C.calcDamage(p, m).amount; G.Util.unseed();
  assert.ok(a > b * 1.05, `frozen ${a} vs normal ${b}`);
});
test('Status: root stops a monster moving but it still hits when adjacent', () => {
  const ctx = mkCtx(), m = ctx.monsters[1]; m.tile = m.pos = { x: 15, y: 20 }; m.pos = { x: 15, y: 20 }; S.apply(m, 'root', { t: 5 });
  for (let i = 0; i < 30; i++) m.update(0.1, ctx.player.tile); assert.deepEqual(m.tile, { x: 15, y: 20 }); assert.ok(S.cantMove(m) && !S.cantAct(m));
});
test('Status: burn and bleed deal damage over time; bleed stacks to 3, burn does not', () => {
  const m = mkCtx().monsters[0]; const hits = []; const dot = (e, n, id) => { hits.push([id, n]); return false; };
  S.apply(m, 'burn', { dps: 100, t: 3 }); S.apply(m, 'burn', { dps: 100, t: 3 }); for (let i = 0; i < 10; i++) S.tick(m, 0.1, dot);
  assert.ok(hits.length >= 1 && hits.every(h => h[0] === 'burn' && h[1] === 100), JSON.stringify(hits));
  hits.length = 0; S.cleanse(m); for (let i = 0; i < 5; i++) S.apply(m, 'bleed', { dps: 50, t: 3 }); for (let i = 0; i < 10; i++) S.tick(m, 0.1, dot);
  assert.ok(hits.length >= 1 && hits.every(h => h[0] === 'bleed' && h[1] === 150), JSON.stringify(hits));
});
test('Status: defDown raises and atkDown lowers damage; boss resists crowd control', () => {
  const m = mkCtx().monsters[0]; S.apply(m, 'defDown', { pct: 0.3, t: 5 }); assert.ok(Math.abs(S.dmgTakenMul(m) - 1.3) < 1e-9);
  S.apply(m, 'atkDown', { pct: 0.25, t: 5 }); assert.ok(Math.abs(S.dmgDealtMul(m) - 0.75) < 1e-9);
  const a = mkCtx().monsters[0], boss = mkCtx().monsters[1]; boss.isBoss = true; S.apply(a, 'stun', { t: 2 }); S.apply(boss, 'stun', { t: 2 }); assert.ok(boss.stunned < a.stunned * 0.6, `${boss.stunned} vs ${a.stunned}`);
});
test('Status: knock pushes a monster away, pull drags it next to the player', () => {
  const ctx = mkCtx(), m = ctx.monsters[0], p = ctx.player; m.tile = m.pos = { x: 12, y: 20 }; m.pos = { x: 12, y: 20 };
  S.knock(m, p.tile, 3); assert.ok(m.tile.x >= 14, 'knocked to ' + m.tile.x); assert.ok(G.Map.isWalkable(m.tile.x, m.tile.y));
  S.pull(m, p.tile); assert.ok(Math.max(Math.abs(m.tile.x - p.tile.x), Math.abs(m.tile.y - p.tile.y)) <= 1);
});
test('Skills: Côn Lôn ice skills slow and freeze, Minh Giáo fire skills burn, Hoa Sơn swords bleed, Đường Môn needles root', () => {
  let ctx = mkCtx(); cast(ctx, 'conlon_kiem_35'); assert.ok(ctx.monsters[0].st && ctx.monsters[0].st.freeze, 'freeze'); assert.ok(ctx.monsters[0].stunned > 0);
  ctx = mkCtx(); cast(ctx, 'conlon_dao_10'); assert.ok(S.has(ctx.monsters[0], 'slow'), 'slow');
  ctx = mkCtx(); cast(ctx, 'minhgiao_dao_20'); assert.ok(S.has(ctx.monsters[0], 'burn'), 'burn'); assert.ok(S.has(ctx.monsters[1], 'burn'), 'aoe burn');
  ctx = mkCtx(); cast(ctx, 'hoason_kiem_20'); assert.ok(S.has(ctx.monsters[0], 'bleed'), 'bleed');
  ctx = mkCtx(); cast(ctx, 'duongmon_phitieu_50'); assert.ok(S.has(ctx.monsters[0], 'root'), 'root');
  ctx = mkCtx(); cast(ctx, 'thieulam_quyen_35'); assert.ok(S.has(ctx.monsters[0], 'defDown'), 'defDown');
  ctx = mkCtx(); cast(ctx, 'nga_mi_chuong_20'); assert.ok(S.has(ctx.monsters[0], 'atkDown'), 'atkDown');
});
test('Skills: a missed skill applies no effect', () => {
  const ctx = mkCtx(); G.Util.seed(1); const old = C.calcDamage; C.calcDamage = () => ({ hit: false, amount: 0, crit: false });
  try { cast(ctx, 'conlon_dao_10'); } finally { C.calcDamage = old; G.Util.unseed(); } assert.ok(!S.has(ctx.monsters[0], 'slow'));
});
test('Skills: knock moves the target away; Nga Mi heals cleanse bad effects', () => {
  const ctx = mkCtx(); ctx.monsters[0].tile = { x: 11, y: 20 }; ctx.monsters[0].pos = { x: 11, y: 20 }; cast(ctx, 'caibang_chuong_20'); assert.ok(ctx.monsters[0].tile.x > 11);
  const c2 = mkCtx(); S.apply(c2.player, 'poison', { dps: 5, t: 9 }); S.apply(c2.player, 'slow', { pct: 0.3, t: 9 }); cast(c2, 'nga_mi_ht_30a'); assert.ok(!S.has(c2.player, 'poison') && !S.has(c2.player, 'slow'));
});
test('Skills: every sect has at least one effect beyond damage; every fx refers to a real skill', () => {
  for (const id of Object.keys(D.SkillFx)) assert.ok(D.Skills[id], 'unknown skill ' + id);
  for (const sect of Object.keys(D.Sects)) assert.ok(Object.values(D.Skills).some(s => s.sect === sect && (s.fx || s.stun || s.poison)), sect);
  const kinds = new Set(); for (const f of Object.values(D.SkillFx)) for (const k of Object.keys(f)) kinds.add(k); for (const k of ['slow', 'freeze', 'burn', 'bleed', 'root', 'silence', 'defDown', 'atkDown', 'knock', 'pull', 'cleanse']) assert.ok(kinds.has(k), 'missing ' + k);
});
test('Player: stun/freeze stop moving, attacking and casting; root only stops moving; silence only stops casting', () => {
  const ctx = mkCtx(); const p = ctx.player; p.setPath([{ x: 11, y: 20 }, { x: 12, y: 20 }]);
  S.apply(p, 'stun', { t: 2 }); assert.equal(p.step(0.5), false); assert.deepEqual(p.tile, { x: 10, y: 20 }); assert.ok(!K.use(p, 0, ctx.monsters[0], ctx).ok);
  S.cleanse(p); S.apply(p, 'root', { t: 2 }); p.setPath([{ x: 11, y: 20 }]); p.step(0.5); assert.deepEqual(p.tile, { x: 10, y: 20 }); assert.ok(!S.cantAct(p));
  S.cleanse(p); S.apply(p, 'silence', { t: 3 }); learn(p, 'vodang_kiem_10'); p.mp = p.maxMp(); const r = K.use(p, 0, ctx.monsters[0], ctx); assert.ok(!r.ok && r.reason === 'silenced');
  S.cleanse(p); p.setPath([{ x: 11, y: 20 }]); p.step(0.5); assert.ok(p.tile.x === 11);
});
test('Player: slow lowers speed; poison/burn/bleed hurt over time but never kill', () => {
  const ctx = mkCtx(); const p = ctx.player, v0 = p.speedMul(); S.apply(p, 'slow', { pct: 0.4, t: 5 }); assert.ok(p.speedMul() < v0 * 0.7);
  S.cleanse(p); p.hp = 10; S.apply(p, 'burn', { dps: 999, t: 5 }); for (let i = 0; i < 60; i++) C.tick(0.1, ctx); assert.ok(p.hp >= 1 && p.hp < 10, 'hp ' + p.hp);
});
test('Player: gear "giảm choáng" shortens stun/freeze/slow/root but not damage over time', () => {
  const a = mkCtx().player, b = mkCtx().player; b.equipment.weapon = { id: 'kiem_go', dur: 99 }; const orig = G.Inventory.bonus; G.Inventory.bonus = p => Object.assign(orig(p), { stun: p === b ? 0.5 : 0 });
  try { S.apply(a, 'stun', { t: 2 }); S.apply(b, 'stun', { t: 2 }); assert.ok(b.st.stun.t <= a.st.stun.t * 0.55, `${b.st.stun.t} vs ${a.st.stun.t}`); S.apply(a, 'poison', { dps: 3, t: 6 }); S.apply(b, 'poison', { dps: 3, t: 6 }); assert.equal(b.st.poison.t, a.st.poison.t); } finally { G.Inventory.bonus = orig; }
});
test('Player: after a stun ends the player is immune to stun for a few seconds (no stun-lock)', () => {
  const p = mkCtx().player; S.apply(p, 'stun', { t: 1 }); for (let i = 0; i < 12; i++) S.tick(p, 0.1); assert.ok(!S.has(p, 'stun')); assert.equal(S.apply(p, 'stun', { t: 1 }), false);
  for (let i = 0; i < 60; i++) S.tick(p, 0.1); assert.equal(S.apply(p, 'stun', { t: 1 }), true);
});
test('Monsters: each element has a signature effect on the player (kim bleed, mộc poison, thủy slow, hỏa burn, thổ stun)', () => {
  const want = { kim: 'bleed', moc: 'poison', thuy: 'slow', hoa: 'burn', tho: 'stun' };
  for (const [el, id] of Object.entries(want)) {
    const ctx = mkCtx({ n: 1, def: { element: el } }); const m = ctx.monsters[0]; let got = false; const old = G.Util.rand; G.Util.rand = () => 0;
    try { C.damagePlayer(ctx, 50, el, m.level, m); got = S.has(ctx.player, id); } finally { G.Util.rand = old; } assert.ok(got, `${el} should inflict ${id}`);
  }
});
test('Monsters: the effect is only a chance (not every hit) and silenced monsters inflict nothing', () => {
  const ctx = mkCtx({ n: 1, def: { element: 'hoa' } }), m = ctx.monsters[0]; let n = 0; G.Util.seed(9);
  for (let i = 0; i < 200; i++) { S.cleanse(ctx.player); ctx.player.hp = ctx.player.maxHp(); C.damagePlayer(ctx, 50, 'hoa', m.level, m); if (S.has(ctx.player, 'burn')) n++; } G.Util.unseed();
  assert.ok(n > 5 && n < 70, 'burn ' + n + '/200');
  S.apply(m, 'silence', { t: 5 }); let k = 0; for (let i = 0; i < 100; i++) { S.cleanse(ctx.player); ctx.player.hp = ctx.player.maxHp(); C.damagePlayer(ctx, 50, 'hoa', m.level, m); if (S.has(ctx.player, 'burn')) k++; } assert.equal(k, 0);
});
test('Monsters: a monster atkDown hits weaker', () => {
  const ctx = mkCtx({ n: 1 }), m = ctx.monsters[0]; m.tile = { x: 11, y: 20 }; m.pos = { x: 11, y: 20 }; ctx.player.tile = { x: 10, y: 20 }; S.apply(m, 'atkDown', { pct: 0.5, t: 9 });
  const hp0 = ctx.player.hp; C.updateMonsters(0.01, ctx); const lost = hp0 - ctx.player.hp; ctx.player.hp = hp0; m.atkCd = 0; S.cleanse(m); C.updateMonsters(0.01, ctx); assert.ok(lost < (hp0 - ctx.player.hp) * 0.7, `${lost} vs ${hp0 - ctx.player.hp}`);
});
test('Buffs: reflect sends damage back to the attacker; dodge avoids hits', () => {
  const ctx = mkCtx({ n: 1 }), m = ctx.monsters[0], p = ctx.player; p.buffs.push({ id: 'x', icon: '', name: 'x', remaining: 30, reflect: 0.5 }); const hp0 = m.hp; C.damagePlayer(ctx, 200, 'kim', m.level, m); assert.ok(m.hp < hp0, 'reflected');
  p.buffs = [{ id: 'y', icon: '', name: 'y', remaining: 30, dodge: 0.5 }]; const hp1 = p.hp, old = G.Util.rand; G.Util.rand = () => 0; try { C.damagePlayer(ctx, 200, 'kim', m.level, m); } finally { G.Util.rand = old; } assert.equal(p.hp, hp1);
});
test('Skills: reflect and dodge buffs come from Phản Chấn Thần Công / Phù Vân Bộ', () => {
  let ctx = mkCtx(); cast(ctx, 'thieulam_ht_30b'); assert.ok(ctx.player.buffs.some(b => b.reflect > 0)); ctx = mkCtx(); cast(ctx, 'vodang_ht_30b'); assert.ok(ctx.player.buffs.some(b => b.dodge > 0));
});
test('Death and the list: dying clears every status; S.list names them for the HUD', () => {
  const ctx = mkCtx(); S.apply(ctx.player, 'burn', { dps: 2, t: 9 }); S.apply(ctx.player, 'slow', { pct: 0.3, t: 9 }); const l = S.list(ctx.player); assert.ok(l.length === 2 && l.every(x => x.icon && x.name && x.t > 0));
  ctx.player.hp = 0; C.onPlayerDeath(ctx); assert.equal(S.list(ctx.player).length, 0);
});
test('Boss: slam applies its element effect, enrages below 30% hp, summons minions at 70% and 35%, and heals once (water/wood)', () => {
  const B = G.Boss; G.Map.load('huongthuy'); const mapId = Object.keys(D.Maps).find(k => D.Maps[k].boss && D.Maps[k].boss === 'hac_phong') || 'huongthuy';
  const ctx = mkCtx({ n: 0 }); B.forgetAll(); B.spawn('huongthuy'); const e = B.entity; assert.ok(e, 'boss'); ctx.monsters.push(e); e.teleport({ x: 11, y: 20 });
  e.element = 'hoa'; ctx.player.tile = { x: 10, y: 20 }; ctx.bots = [];
  for (let i = 0; i < 80; i++) B.tick(0.1, ctx); assert.ok(S.has(ctx.player, 'burn'), 'slam burn');
  e.hp = e.maxHp * 0.69; B.tick(0.1, ctx); assert.ok(ctx.monsters.filter(m => m.minion).length === 2, 'minions@70');
  e.hp = e.maxHp * 0.34; B.tick(0.1, ctx); assert.ok(ctx.monsters.filter(m => m.minion).length === 4, 'minions@35');
  e.hp = e.maxHp * 0.29; B.tick(0.1, ctx); assert.ok(e.enraged, 'enrage');
  e.element = 'thuy'; e.healed = false; e.hp = e.maxHp * 0.49; B.tick(0.1, ctx); assert.ok(e.hp > e.maxHp * 0.55, 'heal'); const h = e.hp; e.hp = e.maxHp * 0.45; B.tick(0.1, ctx); assert.ok(e.hp <= h, 'heal only once');
});
test('Boss: a silenced boss skips its special; minions die for good and drop nothing', () => {
  const B = G.Boss, ctx = mkCtx({ n: 0 }); B.forgetAll(); B.spawn('huongthuy'); const e = B.entity; ctx.monsters.push(e); e.teleport({ x: 11, y: 20 }); e.element = 'hoa'; ctx.player.tile = { x: 10, y: 20 }; ctx.bots = [];
  S.apply(e, 'silence', { t: 30 }); for (let i = 0; i < 80; i++) B.tick(0.1, ctx); assert.ok(!S.has(ctx.player, 'burn'));
  S.cleanse(e); e.hp = e.maxHp * 0.69; B.tick(0.1, ctx); const mn = ctx.monsters.find(m => m.minion); assert.ok(mn && mn.noRespawn && mn.def.drops.length === 0);
  mn.takeDamage(1e9); C.updateMonsters(0.1, ctx); assert.ok(!ctx.monsters.includes(mn), 'removed');
});
