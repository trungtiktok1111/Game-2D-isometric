(function () {
  const G = globalThis.Game;
  const S = G.Skills = {};
  let cd = {};
  S.reset = () => { cd = {}; };
  const def = id => G.Data.Skills[id];
  S.canLearn = function (p, id) {
    const s = def(id); if (!s) return { ok: false, reason: 'unknown' };
    if ((p.learnedSkills[id] || 0) >= s.maxRank) return { ok: false, reason: 'maxRank' };
    if (!s.sect) return { ok: false, reason: 'sectOnly' };   // điểm kỹ năng chỉ cộng vào võ công môn phái; võ công cơ bản (cấp 0) học sẵn
    if (p.sect !== s.sect) return { ok: false, reason: 'sect' };
    if (p.level < Math.max(1, s.tier)) return { ok: false, reason: 'level' };
    if (s.choice && Object.keys(p.learnedSkills).some(k => k !== id && def(k) && def(k).sect === s.sect && def(k).choice === s.choice)) return { ok: false, reason: 'choice' };   // nút chọn 1 trong 2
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
  // binh khí đang cầm có hợp chiêu không: chiêu lộ tuyến môn phái cần đúng loại; võ công cơ bản, nội công ('chung'), thuật pháp ('phap') thì không cần
  S.heldType = p => { const w = p.equipment && p.equipment.weapon, it = w && G.Data.Items[w.id]; return (it && it.wtype) || null; };
  S.weaponOk = (p, s) => !s.sect || !G.Data.WeaponTypes[s.weapon] || S.heldType(p) === s.weapon;
  S.cooldownLeft = (slot, p) => { const bar = p ? p.skillBar : S._bar; return (bar && cd[bar[slot]]) || 0; };
  S.cooldownOf = id => cd[id] || 0;
  S.use = function (p, slot, target, ctx) {
    S._bar = p.skillBar;
    const id = p.skillBar[slot]; if (!id) return { ok: false, reason: 'empty' };
    const s = def(id), rank = p.learnedSkills[id] || 1;
    if (G.Status) { if (G.Status.cantAct(p)) return { ok: false, reason: 'stunned' }; if (G.Status.silenced(p)) return { ok: false, reason: 'silenced' }; }
    if ((cd[id] || 0) > 0) return { ok: false, reason: 'cooldown' };
    if (!S.weaponOk(p, s)) return { ok: false, reason: 'weapon' };
    if (p.mp < s.mpCost) return { ok: false, reason: 'mp' };
    const buff = s.weapon === 'chung';
    if (!buff) {
      if (!target || target.state === 'dead') return { ok: false, reason: 'range' };
      if (Math.max(Math.abs(target.tile.x - p.tile.x), Math.abs(target.tile.y - p.tile.y)) > s.range) return { ok: false, reason: 'range' };
    }
    p.mp -= s.mpCost; cd[id] = s.cooldown;
    if (buff) {
      const up = 1 + 0.1 * (rank - 1);
      if (s.heal) G.Sects.applyHeal(p, s.heal * up);
      if (s.shield) { p.shield = p.maxHp() * s.shield * up; p.shieldT = (s.buffFx && s.buffFx.dur) || 20; }
      if (s.mpGain) p.mp = Math.min(p.maxMp(), p.mp + p.maxMp() * s.mpGain * up);
      if ((!s.heal && !s.mpGain) || s.buffFx || (s.shield && !s.heal && !s.mpGain)) { const fx = s.buffFx || {}; p.buffs = p.buffs.filter(b => b.id !== id); p.buffs.push({ id, icon: s.icon, name: s.name, remaining: fx.dur || 30, atk: fx.atk || 0, def: fx.def || 0, reflect: (s.fx && s.fx.reflect) || 0, dodge: (s.fx && s.fx.dodge) || 0 }); }
      if (s.fx && s.fx.cleanse && G.Status) G.Status.cleanse(p);
      G.Events.emit('buff', { id }); return { ok: true, buff: true, heal: !!s.heal };
    }
    const c = ctx || (G.Combat.ctx && G.Combat.ctx.player === p ? G.Combat.ctx : null);
    // nội lực làm chiêu thức mạnh hơn; kết liễu: thêm sát thương lên mục tiêu dưới 35% máu; nhiều đòn: mỗi đòn nhẹ hơn nhưng tổng lớn hơn
    const sb = G.Stats ? G.Stats.bonus(p) : { skillPct: 0 }, wounded = target.maxHp > 0 && target.hp / target.maxHp <= 0.35, hits = s.multi || 1;
    const dmgMult = s.dmgMult * (1 + 0.1 * (rank - 1)) * (1 + sb.skillPct) * (s.execute && wounded ? 1 + s.execute : 1), st = G.Combat.playerStats(p);
    let r = null, dealt = 0;
    for (let h = 0; h < hits && target.state !== 'dead'; h++) {
      const rr = G.Combat.calcDamage(p, target, { dmgMult: dmgMult * (hits > 1 ? 0.6 : 1), element: s.element, crit: s.crit }); if (!r) r = rr; else r.amount += rr.amount;
      if (c) G.Combat.dealDamage(c, target, rr, s); dealt += rr.hit ? rr.amount : 0;
    }
    r = r || { hit: false, amount: 0 };
    if (s.lifesteal && dealt) p.hp = Math.min(p.maxHp(), p.hp + dealt * s.lifesteal);
    const avg = (st.dmgMin + st.dmgMax) / 2;
    const afflict = (m, hit) => {
      if (!hit || m.state === 'dead') return; const ST = G.Status;
      if (s.stun) { if (ST) ST.apply(m, 'stun', { t: s.stun }); else m.stunned = Math.max(m.stunned || 0, s.stun); }
      if (s.poison) m.poison = { dps: avg * s.poison.mult, t: s.poison.t, acc: 0 };
      const f = s.fx; if (!f || !ST) return;
      for (const k of ['freeze', 'slow', 'root', 'silence', 'defDown', 'atkDown']) if (f[k]) ST.apply(m, k, f[k]);
      for (const k of ['burn', 'bleed']) if (f[k]) ST.apply(m, k, { dps: avg * f[k].mult, t: f[k].t });
      if (f.knock) ST.knock(m, p.tile, f.knock); if (f.pull) ST.pull(m, p.tile);
    };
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
    if (p) { for (const b of p.buffs) b.remaining -= dt; p.buffs = p.buffs.filter(b => b.remaining > 0); if (p.shield > 0) { p.shieldT = (p.shieldT || 0) - dt; if (p.shieldT <= 0) p.shield = 0; } }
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
