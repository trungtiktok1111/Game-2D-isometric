(function () {
  const G = globalThis.Game;
  const S = G.Skills = {};
  let cd = {};
  S.reset = () => { cd = {}; };
  const def = id => G.Data.Skills[id];
  S.canLearn = function (p, id) {
    const s = def(id); if (!s) return { ok: false, reason: 'unknown' };
    if ((p.learnedSkills[id] || 0) >= s.maxRank) return { ok: false, reason: 'maxRank' };
    if (s.sect && p.sect !== s.sect) return { ok: false, reason: 'sect' };
    if (p.level < Math.max(1, s.tier)) return { ok: false, reason: 'level' };
    if (p.skillPoints <= 0) return { ok: false, reason: 'noPoints' };
    return { ok: true };
  };
  S.learn = function (p, id) {
    if (!S.canLearn(p, id).ok) return false;
    const first = !p.learnedSkills[id];
    p.skillPoints--; p.learnedSkills[id] = (p.learnedSkills[id] || 0) + 1;
    if (first) { const i = p.skillBar.indexOf(null); if (i >= 0) p.skillBar[i] = id; }
    G.Events.emit('skillLearned', { id });
    return true;
  };
  S.assign = function (p, slot, id) {
    if (slot < 0 || slot >= p.skillBar.length) return false;
    if (id !== null && !p.learnedSkills[id]) return false;
    if (id !== null) { const o = p.skillBar.indexOf(id); if (o >= 0) p.skillBar[o] = null; }
    p.skillBar[slot] = id; return true;
  };
  S.cooldownLeft = (slot, p) => { const bar = p ? p.skillBar : S._bar; return (bar && cd[bar[slot]]) || 0; };
  S.cooldownOf = id => cd[id] || 0;
  S.use = function (p, slot, target, ctx) {
    S._bar = p.skillBar;
    const id = p.skillBar[slot]; if (!id) return { ok: false, reason: 'empty' };
    const s = def(id), rank = p.learnedSkills[id] || 1;
    if ((cd[id] || 0) > 0) return { ok: false, reason: 'cooldown' };
    if (p.mp < s.mpCost) return { ok: false, reason: 'mp' };
    const buff = s.weapon === 'chung';
    if (!buff) {
      if (!target || target.state === 'dead') return { ok: false, reason: 'range' };
      if (Math.max(Math.abs(target.tile.x - p.tile.x), Math.abs(target.tile.y - p.tile.y)) > s.range) return { ok: false, reason: 'range' };
    }
    p.mp -= s.mpCost; cd[id] = s.cooldown;
    if (buff) {
      if (s.heal) G.Sects.applyHeal(p, s.heal * (1 + 0.1 * (rank - 1)));
      if (!s.heal || s.buffFx) { const fx = s.buffFx || {}; p.buffs = p.buffs.filter(b => b.id !== id); p.buffs.push({ id, icon: s.icon, name: s.name, remaining: fx.dur || 30, atk: fx.atk || 0, def: fx.def || 0 }); }
      G.Events.emit('buff', { id }); return { ok: true, buff: true, heal: !!s.heal };
    }
    const r = G.Combat.calcDamage(p, target, { dmgMult: s.dmgMult * (1 + 0.1 * (rank - 1)), element: s.element });
    const c = ctx || (G.Combat.ctx && G.Combat.ctx.player === p ? G.Combat.ctx : null);
    if (c) G.Combat.dealDamage(c, target, r, s);
    const dmgMult = s.dmgMult * (1 + 0.1 * (rank - 1)), st = G.Combat.playerStats(p);
    const afflict = (m, hit) => { if (!hit || m.state === 'dead') return; if (s.stun) m.stunned = Math.max(m.stunned || 0, s.stun); if (s.poison) m.poison = { dps: (st.dmgMin + st.dmgMax) / 2 * s.poison.mult, t: s.poison.t, acc: 0 }; };
    afflict(target, r.hit);
    const aoeFoes = G.PvP && G.PvP.state.active ? (c && c.bots || []).filter(b => b.faction !== p.faction && b.hp > 0) : []; // trong chiến trường, diện rộng trúng cả bot địch
    if (s.aoe && c) for (const m of c.monsters.concat(aoeFoes)) {
      if (m === target || m.state === 'dead' || Math.hypot(m.tile.x - target.tile.x, m.tile.y - target.tile.y) > s.aoe) continue;
      const rr = G.Combat.calcDamage(p, m, { dmgMult: dmgMult * 0.8, element: s.element }); G.Combat.dealDamage(c, m, rr, s); afflict(m, rr.hit);
    }
    G.Events.emit('skillUsed', { id, slot, target });
    return { ok: true, damage: r.amount, hit: r.hit };
  };
  S.tick = function (dt, p) {
    for (const k of Object.keys(cd)) cd[k] = Math.max(0, cd[k] - dt);
    if (p) { for (const b of p.buffs) b.remaining -= dt; p.buffs = p.buffs.filter(b => b.remaining > 0); }
  };
  S.autoUse = function (p, target) {
    S._bar = p.skillBar; let range = false, last = { ok: false, reason: 'empty' };
    for (let i = 0; i < p.skillBar.length; i++) {
      const id = p.skillBar[i]; if (!id) continue;
      const s = def(id);
      if (s.weapon === 'chung') { if (s.heal && !s.buffFx) { if (p.hp < p.maxHp() * 0.6) { const r = S.use(p, i, target); if (r.ok) return r; } continue; } if (G.Combat.state.autoBuff && !p.buffs.some(b => b.id === id)) { const r = S.use(p, i, target); if (r.ok) return r; } continue; }
      const r = S.use(p, i, target); if (r.ok) return r; if (r.reason === 'range') range = true; last = r;
    }
    return range ? { ok: false, reason: 'range' } : last;
  };
})();
