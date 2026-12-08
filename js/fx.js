(function () {
  // Hiệu ứng chiến đấu: kế hoạch theo kỹ năng, đạn bay, hạt theo ngũ hành, rung màn hình, lên cấp, boss, linh hồn.
  const G = globalThis.Game, U = G.Util, TAU = Math.PI * 2, clamp = U.clamp;
  const FX = G.FX = { list: [], parts: [], MAXPARTS: 400, _shake: { amp: 0, t: 0, dur: 0.001 } };
  const COL = { kim: ['#f4f4ff', '#8f9bb3'], moc: ['#8dff8d', '#2f9a3a'], thuy: ['#8fd0ff', '#2a6ac8'], hoa: ['#ffc060', '#ff3a1a'], tho: ['#f0c878', '#8a6a2a'], none: ['#ffffff', '#ffd24a'] };
  const DEFEL = { quyen: 'kim', con: 'moc', dao: 'hoa', chung: 'thuy' };
  const STYLE = { quyen: 'palm', dao: 'blade', con: 'staff', chung: 'aura' };
  FX.colors = el => COL[el] || COL.none;
  const R = (a, b) => a + Math.random() * (b - a);

  FX.planForSkill = function (skill) {
    const tier = skill.tier || 0, el = skill.element || DEFEL[skill.weapon] || null, [c1, c2] = FX.colors(el), style = STYLE[skill.weapon] || 'blade';
    return { style, element: el, c1, c2, size: 1 + tier / 60 * 0.8, shake: tier >= 40 ? 3 : tier >= 20 ? 1.5 : 0, projectile: style === 'palm' || style === 'blade', parts: tier >= 30 ? 24 : tier >= 10 ? 14 : 8 };
  };
  FX.clear = function () { FX.list = []; FX.parts = []; FX._shake = { amp: 0, t: 0, dur: 0.001 }; };
  FX.count = () => ({ list: FX.list.length, parts: FX.parts.length });
  FX.kinds = () => FX.list.map(f => f.kind);
  const add = (kind, x, y, o) => { const f = Object.assign({ kind, x, y, age: 0, life: 0.6, delay: 0, c1: '#fff', c2: '#ffd24a', size: 1 }, o || {}); FX.list.push(f); return f; };
  FX.add = add;

  // ---------- rung màn hình ----------
  FX.shake = function (amp, dur) { const s = FX._shake, cur = s.t > 0 ? s.amp * (s.t / s.dur) : 0; if (amp >= cur) FX._shake = { amp, t: dur, dur }; };
  FX.shakeAmp = () => FX._shake.amp;
  FX.shakeStep = function (dt) {
    const s = FX._shake; s.t -= dt;
    if (s.t <= 0) { s.amp = 0; s.t = 0; return { x: 0, y: 0 }; }
    const a = s.amp * (s.t / s.dur); return { x: (Math.random() * 2 - 1) * a, y: (Math.random() * 2 - 1) * a };
  };

  // ---------- hạt ----------
  const SHAPE = { kim: 'shard', moc: 'leaf', thuy: 'drop', hoa: 'ember', tho: 'rock' };
  FX.burst = function (el, x, y, n, power) {
    const [c1, c2] = FX.colors(el), shape = SHAPE[el] || 'dot', k = power || 1;
    for (let i = 0; i < n && FX.parts.length < FX.MAXPARTS; i++) {
      const a = R(0, TAU), v = R(30, 110) * k;
      const p = { x, y, ox: 0, oy: -16, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55 - 20, g: 120, life: R(0.45, 0.9), age: 0, size: R(2, 4.2), color: Math.random() < 0.5 ? c1 : c2, shape, rot: R(0, TAU), vr: R(-8, 8) };
      if (shape === 'ember') { p.g = -90; p.vy = -R(30, 90); } else if (shape === 'leaf') { p.g = 30; p.vr = R(-4, 4); } else if (shape === 'drop') { p.g = 260; p.vy = -R(60, 140); } else if (shape === 'rock') { p.g = 320; p.vy = -R(70, 150); p.size = R(2.4, 5); } else if (shape === 'dot') { p.g = -30; p.life = R(0.5, 1.1); }
      FX.parts.push(p);
    }
  };
  FX.spirit = function (at, boss) {
    const n = boss ? 26 : 7;
    for (let i = 0; i < n && FX.parts.length < FX.MAXPARTS; i++) FX.parts.push({ x: at.x, y: at.y, ox: R(-10, 10), oy: -10, vx: R(-14, 14), vy: -R(35, 80), g: -6, life: R(0.9, 1.5), age: 0, size: R(2.5, 5), color: Math.random() < 0.5 ? '#cfe8ff' : '#ffffff', shape: 'wisp', rot: R(0, TAU), vr: 0 });
    add('flash', at.x, at.y, { life: 0.25, size: boss ? 2.4 : 1, c1: '#cfe8ff' });
    if (boss) { FX.bossSlam(at); FX.burst('hoa', at.x, at.y, 40, 1.6); FX.shake(4, 0.5); }
  };
  FX.hitSparks = function (at, color, crit) {
    add('sparks', at.x, at.y, { life: 0.28, c1: color || '#ffffff', n: crit ? 10 : 6, seed: Math.random() * 6, size: crit ? 1.5 : 1 });
    add('flash', at.x, at.y, { life: 0.12, size: crit ? 1.2 : 0.6, c1: color || '#fff' });
    if (crit) { add('star', at.x, at.y, { life: 0.38, size: 1.3, c1: '#fff7c0', c2: '#ffb020' }); FX.burst(null, at.x, at.y, 8, 0.9); FX.shake(2, 0.18); }
  };
  FX.levelUp = function (at) {
    add('pillar', at.x, at.y, { life: 1.3, c1: '#ffd24a' });
    for (let i = 0; i < 3; i++) add('ring', at.x, at.y, { life: 1, delay: i * 0.25, r: 46 + i * 12, c1: '#ffd24a', w: 4 });
    add('star', at.x, at.y, { life: 0.7, size: 2, c1: '#fff7c0', c2: '#ffb020' }); FX.burst(null, at.x, at.y, 36, 1.2);
  };
  FX.bossSlam = function (at) {
    add('ring', at.x, at.y, { life: 0.7, r: 128, c1: '#ff6a4a', w: 7 }); add('ring', at.x, at.y, { life: 0.55, r: 80, c1: '#ffb04a', w: 4, delay: 0.05 });
    FX.burst('tho', at.x, at.y, 24, 1.4); FX.shake(6, 0.45);
  };

  // ---------- kỹ năng ----------
  function impact(plan, to) {
    const s = plan.size;
    if (plan.style === 'blade') { add('slash3', to.x, to.y, { life: 0.34, c1: plan.c1, c2: plan.c2, size: s }); add('sparks', to.x, to.y, { life: 0.3, c1: plan.c1, n: 8, seed: Math.random() * 6 }); }
    else if (plan.style === 'palm') { add('palmprint', to.x, to.y, { life: 0.5, c1: plan.c1, c2: plan.c2, size: s }); add('ring', to.x, to.y, { life: 0.4, r: 34 * s, c1: plan.c1, w: 3 }); }
    else if (plan.style === 'staff') { add('spikes', to.x, to.y, { life: 0.55, c1: plan.c1, c2: plan.c2, size: s }); add('ring', to.x, to.y, { life: 0.4, r: 38 * s, c1: plan.c2, w: 3 }); }
    FX.burst(plan.element, to.x, to.y, plan.parts, 0.8 + 0.4 * s); if (plan.shake) FX.shake(plan.shake, 0.25);
  }
  FX.cast = function (plan, from, to) {
    if (plan.style === 'aura') { add('spiral', from.x, from.y, { life: 1.1, c1: plan.c1, c2: plan.c2, size: plan.size }); add('ring', from.x, from.y, { life: 0.8, r: 36, c1: plan.c1, w: 3 }); return; }
    if (!to) return;
    if (plan.style === 'staff') add('sweep', from.x, from.y, { life: 0.4, c1: plan.c1, c2: plan.c2, size: plan.size });
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    if (plan.projectile) add('proj', from.x, from.y, { sub: plan.style === 'blade' ? 'qi' : 'orb', to: { x: to.x, y: to.y }, from: { x: from.x, y: from.y }, life: clamp(d * 0.06 + 0.12, 0.15, 0.4), c1: plan.c1, c2: plan.c2, size: plan.size, onEnd: () => impact(plan, to) });
    else add('delay', from.x, from.y, { life: 0.12, onEnd: () => impact(plan, to) });
  };

  // ---------- cập nhật ----------
  FX.step = function (dt) {
    const cur = FX.list; FX.list = []; // hiệu ứng sinh ra trong onEnd sẽ vào FX.list mới
    const keep = [];
    for (const f of cur) {
      f.age += dt;
      if (f.age - f.delay >= f.life && f.age >= f.delay) { if (f.onEnd) f.onEnd(f); } else keep.push(f);
    }
    FX.list = keep.concat(FX.list);
    for (const p of FX.parts) { p.age += dt; p.ox += p.vx * dt; p.oy += p.vy * dt; p.vy += p.g * dt; p.rot += p.vr * dt; }
    FX.parts = FX.parts.filter(p => p.age < p.life);
  };

  // ---------- vẽ ----------
  const scr = (x, y, cam) => G.Map.toScreen(x, y, cam);
  function crescent(ctx, R0, span) { ctx.beginPath(); ctx.arc(0, 0, R0, -span, span); ctx.arc(-R0 * 0.5, 0, R0 * 0.92, span * 0.9, -span * 0.9, true); ctx.closePath(); }
  function drawOne(ctx, f, cam, k) {
    const p = scr(f.x, f.y, cam), s = f.size || 1;
    switch (f.kind) {
      case 'proj': {
        const a = scr(f.from.x, f.from.y, cam), b = scr(f.to.x, f.to.y, cam), ang = Math.atan2(b.y - a.y, b.x - a.x);
        for (let i = 6; i >= 0; i--) {
          const kk = Math.max(0, k - i * 0.045), x = a.x + (b.x - a.x) * kk, y = a.y + (b.y - a.y) * kk - 18; ctx.save(); ctx.globalAlpha = (1 - i / 7) * 0.85; ctx.translate(x, y);
          if (f.sub === 'qi') { ctx.rotate(ang); const g = ctx.createLinearGradient(-14 * s, 0, 14 * s, 0); g.addColorStop(0, f.c2); g.addColorStop(1, f.c1); ctx.fillStyle = g; crescent(ctx, 15 * s, 1.15); ctx.fill(); }
          else { const r = (12 - i * 1.1) * s, g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(0.45, f.c1); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); if (i === 0) { ctx.strokeStyle = f.c2; ctx.lineWidth = 1.5; ctx.rotate(f.age * 12); for (let j = 0; j < 5; j++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 1.5, 0); ctx.stroke(); } } }
          ctx.restore();
        } return;
      }
      case 'sweep': { const rx = (18 + k * 62) * s; ctx.strokeStyle = f.c1; ctx.lineWidth = 7 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y - 8, rx, rx * 0.5, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = f.c2; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + k * 5; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * rx * 0.5, p.y - 8 + Math.sin(a) * rx * 0.25); ctx.lineTo(p.x + Math.cos(a) * rx, p.y - 8 + Math.sin(a) * rx * 0.5); ctx.stroke(); } return; }
      case 'spikes': for (let i = 0; i < 8; i++) { const a = i * TAU / 8, h = Math.sin(clamp(k * 1.4, 0, 1) * Math.PI) * 34 * s, bx = p.x + Math.cos(a) * 24 * s, by = p.y + Math.sin(a) * 12 * s; ctx.fillStyle = f.c2; ctx.beginPath(); ctx.moveTo(bx - 4, by); ctx.lineTo(bx, by - h); ctx.lineTo(bx + 4, by); ctx.closePath(); ctx.fill(); ctx.fillStyle = f.c1; ctx.beginPath(); ctx.moveTo(bx - 1.6, by - h * 0.55); ctx.lineTo(bx, by - h); ctx.lineTo(bx + 1.6, by - h * 0.55); ctx.closePath(); ctx.fill(); } return;
      case 'spiral': for (let i = 0; i < 12; i++) { const h = ((f.age * 70 + i * 14) % 120), a = i * 0.7 + f.age * 6; ctx.globalAlpha = (1 - k) * (1 - h / 140); ctx.fillStyle = i % 2 ? f.c1 : f.c2; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 20 * s, p.y - 4 - h + Math.sin(a) * 7, 3.2, 0, TAU); ctx.fill(); } return;
      case 'palmprint': { ctx.translate(p.x, p.y - 14); ctx.scale(1 + k * 0.5, 1 + k * 0.5); ctx.fillStyle = f.c1; ctx.strokeStyle = f.c2; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 4 * s, 9 * s, 10 * s, 0, 0, TAU); ctx.fill(); ctx.stroke(); for (let i = 0; i < 5; i++) { const a = -2.5 + i * 0.5; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 12 * s, Math.sin(a) * 14 * s - 4, 3 * s, 6 * s, a + Math.PI / 2, 0, TAU); ctx.fill(); ctx.stroke(); } return; }
      case 'slash3': ctx.translate(p.x, p.y - 16); ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.9, r = 26 * s * clamp(k * 2.4, 0, 1); ctx.save(); ctx.rotate(a); ctx.strokeStyle = i === 1 ? f.c1 : f.c2; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.quadraticCurveTo(0, -r * 0.6, r, r * 0.3); ctx.stroke(); ctx.restore(); } return;
      case 'ring': { const r = (f.r || 40) * (0.25 + k * 0.75); ctx.strokeStyle = f.c1; ctx.lineWidth = (f.w || 3) * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.5, 0, 0, TAU); ctx.stroke(); return; }
      case 'star': { ctx.translate(p.x, p.y - 16); ctx.rotate(k * 0.6); const r = 26 * s * (0.4 + k * 0.6), g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, f.c1); g.addColorStop(1, f.c2); ctx.fillStyle = g; ctx.beginPath(); for (let i = 0; i < 16; i++) { const rr = i % 2 ? r * 0.25 : r; ctx.lineTo(Math.cos(i * TAU / 16) * rr, Math.sin(i * TAU / 16) * rr); } ctx.closePath(); ctx.fill(); return; }
      case 'sparks': ctx.translate(p.x, p.y - 16); ctx.strokeStyle = f.c1; ctx.lineCap = 'round'; ctx.lineWidth = 2 * (1 - k) + 0.6; for (let i = 0; i < f.n; i++) { const a = f.seed + i * TAU / f.n, r0 = 6 + k * 14, r1 = r0 + 8 * s * (1 - k); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.7); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.7); ctx.stroke(); } return;
      case 'flash': { const r = (10 + k * 22) * s, g = ctx.createRadialGradient(p.x, p.y - 16, 0, p.x, p.y - 16, r); g.addColorStop(0, '#fff'); g.addColorStop(0.4, f.c1); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y - 16, r, 0, TAU); ctx.fill(); return; }
      case 'pillar': { const g = ctx.createLinearGradient(0, p.y - 240, 0, p.y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, f.c1); g.addColorStop(1, 'rgba(255,255,255,.9)'); ctx.fillStyle = g; const w = 30 * (1 - k * 0.6); ctx.fillRect(p.x - w / 2, p.y - 240, w, 240); return; }
      default: return;
    }
  }
  function drawPart(ctx, q, cam) {
    const p = scr(q.x, q.y, cam), x = p.x + q.ox, y = p.y + q.oy, k = q.age / q.life;
    ctx.save(); ctx.globalAlpha = clamp(1 - k * k, 0, 1); ctx.fillStyle = q.color; ctx.translate(x, y); ctx.rotate(q.rot);
    switch (q.shape) {
      case 'shard': ctx.fillRect(-q.size * 0.5, -q.size * 1.4, q.size, q.size * 2.8); break;
      case 'leaf': ctx.beginPath(); ctx.ellipse(0, 0, q.size * 1.5, q.size * 0.8, 0, 0, TAU); ctx.fill(); break;
      case 'drop': ctx.beginPath(); ctx.arc(0, 0, q.size * 0.8, 0, TAU); ctx.fill(); break;
      case 'ember': ctx.globalAlpha *= 0.6 + 0.4 * Math.sin(q.age * 30); ctx.beginPath(); ctx.arc(0, 0, q.size * (1 - k * 0.5), 0, TAU); ctx.fill(); break;
      case 'rock': ctx.fillRect(-q.size * 0.6, -q.size * 0.6, q.size * 1.2, q.size * 1.2); break;
      case 'wisp': ctx.globalAlpha *= 0.8; ctx.beginPath(); ctx.ellipse(Math.sin(q.age * 5) * 2, 0, q.size * 0.8, q.size * 1.6, 0, 0, TAU); ctx.fill(); break;
      default: ctx.beginPath(); ctx.arc(0, 0, q.size * 0.7, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  FX.draw = function (ctx, cam, dt) {
    FX.step(dt);
    for (const f of FX.list) { if (f.age < f.delay) continue; const k = clamp((f.age - f.delay) / f.life, 0, 1); ctx.save(); ctx.globalAlpha = f.kind === 'proj' ? 1 : clamp(1 - k * k, 0, 1); drawOne(ctx, f, cam, k); ctx.restore(); }
    for (const q of FX.parts) drawPart(ctx, q, cam);
  };

  // ---------- nối sự kiện ----------
  const player = () => G.Main && G.Main.state && G.Main.state.player;
  let bound = false;
  FX.bind = function () {
    if (bound) return; bound = true;
    G.Events.on('skillUsed', e => { const p = player(), s = G.Data.Skills[e.id]; if (!p || !s) return; FX.cast(FX.planForSkill(s), p.pos, e.target ? e.target.pos : null); });
    G.Events.on('buff', e => { const p = player(), s = e && G.Data.Skills[e.id]; if (p && s) FX.cast(FX.planForSkill(s), p.pos, null); });
    G.Events.on('damage', e => {
      const t = e.target; if (!t || !t.pos || t.isPlayer || !e.hit) return;
      let color = '#ffffff'; if (e.source && e.source.isPlayer && G.Anim) { const l = G.Anim.look(e.source); if (l.glow) color = l.glow; }
      if (e.skill) return; FX.hitSparks(t.pos, color, !!e.crit);
    });
    G.Events.on('monsterKilled', e => { if (e.monster && e.monster.pos) FX.spirit(e.monster.pos, !!e.monster.isBoss); });
    G.Events.on('levelup', e => { const p = player(), at = (e && e.at) || (p && p.pos); if (at) FX.levelUp(at); });
    G.Events.on('bossAoe', e => { if (e.tile) FX.bossSlam(e.tile); });
  };
  FX.bind();
})();
