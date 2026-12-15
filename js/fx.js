(function () {
  // Hiệu ứng chiến đấu: kế hoạch theo kỹ năng, đạn bay, hạt theo ngũ hành, rung màn hình, lên cấp, boss, linh hồn.
  const G = globalThis.Game, U = G.Util, TAU = Math.PI * 2, clamp = U.clamp;
  const FX = G.FX = { list: [], parts: [], MAXPARTS: 400, _shake: { amp: 0, t: 0, dur: 0.001 } };
  const COL = { kim: ['#f4f4ff', '#8f9bb3'], moc: ['#8dff8d', '#2f9a3a'], thuy: ['#8fd0ff', '#2a6ac8'], hoa: ['#ffc060', '#ff3a1a'], tho: ['#f0c878', '#8a6a2a'], none: ['#ffffff', '#ffd24a'] };
  const DEFEL = { quyen: 'kim', con: 'moc', dao: 'hoa', chung: 'thuy' };
  const STYLE = { quyen: 'palm', dao: 'blade', con: 'staff', chung: 'aura', phap: 'charm' };
  const PROJ = { qi: 'orb', kiemkhi: 'qi', knife: 'knife', dart: 'dart', bolt: 'bolt', ribbon: 'ribbon', charm: 'talisman' };   // kiểu chiêu → vật bay
  const HIT = { qi: 'palm', kiemkhi: 'blade', twin: 'blade', knife: 'pierce', dart: 'pierce', bolt: 'pierce', ribbon: 'ring', charm: 'ring' };   // kiểu chiêu → vết trúng
  FX.colors = el => COL[el] || COL.none;
  const R = (a, b) => a + Math.random() * (b - a);

  // dấu ấn riêng của từng môn phái: bảng màu, hoạ tiết (hiệu ứng ký hiệu) và loại mảnh vụn
  FX.SECT_FX = {
    thieulam: { motif: 'wheel', kind: 'wheel', colors: ['#ffe27a', '#d08a10'], shape: 'dot' },
    vodang: { motif: 'taiji', kind: 'taiji', colors: ['#e8f1ff', '#2f5fd0'], shape: 'shard' },
    caibang: { motif: 'bubbles', kind: 'cloud', colors: ['#b6ee6a', '#4f8a1c'], shape: 'bubble' },
    nga_mi: { motif: 'lotus', kind: 'lotus', colors: ['#ffd6ea', '#e0629c'], shape: 'petal' },
    duongmon: { motif: 'needles', kind: 'needles', colors: ['#c8ff9a', '#7a2fc0'], shape: 'needle' },
    ngudoc: { motif: 'bubbles', kind: 'cloud', colors: ['#9dff5a', '#3d6b12'], shape: 'bubble' },
    minhgiao: { motif: 'wheel', kind: 'wheel', colors: ['#ffb27a', '#d02a10'], shape: 'dot' },
    hoason: { motif: 'needles', kind: 'needles', colors: ['#fff2a8', '#b8901c'], shape: 'needle' },
    conlon: { motif: 'taiji', kind: 'taiji', colors: ['#dff6ff', '#4aa3d8'], shape: 'shard' },
    como: { motif: 'lotus', kind: 'lotus', colors: ['#e6dcff', '#8a6fd0'], shape: 'petal' } };
  FX.planForSkill = function (skill) {
    const tier = skill.tier || 0, el = skill.element || DEFEL[skill.weapon] || null, [c1, c2] = FX.colors(el), style = skill.style || STYLE[skill.weapon] || 'blade';
    // chiêu lộ tuyến: binh khí cận chiến đánh tại chỗ; chưởng khí / kiếm khí / ám khí / dây lụa / bùa bay tới mục tiêu. Võ công cơ bản giữ kiểu cũ (chưởng & đao đều phóng khí).
    const sub = skill.sect ? PROJ[style] : (style === 'palm' ? 'orb' : style === 'blade' ? 'qi' : null);
    const plan = { style, element: el, c1, c2, size: 1 + tier / 60 * 0.8, shake: tier >= 40 ? 3 : tier >= 20 ? 1.5 : 0, projectile: !!sub, sub, parts: tier >= 30 ? 24 : tier >= 10 ? 14 : 8 };
    const sx = skill.sect && FX.SECT_FX[skill.sect];
    if (sx) Object.assign(plan, { sect: skill.sect, motif: sx.motif, motifKind: sx.kind, c1: sx.colors[0], c2: sx.colors[1], shape: sx.shape });
    return plan;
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
  FX.burst = function (el, x, y, n, power, shapeOv, colorsOv) {
    const [c1, c2] = colorsOv || FX.colors(el), shape = shapeOv || SHAPE[el] || 'dot', k = power || 1;
    for (let i = 0; i < n && FX.parts.length < FX.MAXPARTS; i++) {
      const a = R(0, TAU), v = R(30, 110) * k;
      const p = { x, y, ox: 0, oy: -16, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55 - 20, g: 120, life: R(0.45, 0.9), age: 0, size: R(2, 4.2), color: Math.random() < 0.5 ? c1 : c2, shape, rot: R(0, TAU), vr: R(-8, 8) };
      if (shape === 'ember') { p.g = -90; p.vy = -R(30, 90); } else if (shape === 'leaf') { p.g = 30; p.vr = R(-4, 4); } else if (shape === 'drop') { p.g = 260; p.vy = -R(60, 140); } else if (shape === 'rock') { p.g = 320; p.vy = -R(70, 150); p.size = R(2.4, 5); } else if (shape === 'dot') { p.g = -30; p.life = R(0.5, 1.1); }
      else if (shape === 'petal') { p.g = 18; p.vy = -R(10, 50); p.vr = R(-3, 3); p.size = R(2.6, 4.6); p.life = R(0.7, 1.3); }
      else if (shape === 'bubble') { p.g = -55; p.vy = -R(10, 40); p.vx *= 0.4; p.size = R(2.5, 5); p.life = R(0.7, 1.2); }
      else if (shape === 'needle') { p.g = 0; p.vx *= 1.5; p.vy = p.vy * 1.2; p.rot = Math.atan2(p.vy, p.vx); p.vr = 0; p.size = R(2.4, 3.6); p.life = R(0.3, 0.5); }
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
    const s = plan.size, hs = HIT[plan.style] || plan.style;
    if (plan.style === 'twin') add('slash3', to.x, to.y, { life: 0.3, c1: plan.c2, c2: plan.c1, size: s * 0.8, delay: 0.1 });
    if (hs === 'pierce') { add('sparks', to.x, to.y, { life: 0.28, c1: plan.c1, n: 6, seed: Math.random() * 6 }); add('ring', to.x, to.y, { life: 0.3, r: 18 * s, c1: plan.c2, w: 2 }); }
    else if (hs === 'ring') { add('ring', to.x, to.y, { life: 0.45, r: 30 * s, c1: plan.c1, w: 3 }); add('ring', to.x, to.y, { life: 0.35, r: 18 * s, c1: plan.c2, w: 2, delay: 0.08 }); }
    else if (hs === 'blade') { add('slash3', to.x, to.y, { life: 0.34, c1: plan.c1, c2: plan.c2, size: s }); add('sparks', to.x, to.y, { life: 0.3, c1: plan.c1, n: 8, seed: Math.random() * 6 }); }
    else if (hs === 'palm') { add('palmprint', to.x, to.y, { life: 0.5, c1: plan.c1, c2: plan.c2, size: s }); add('ring', to.x, to.y, { life: 0.4, r: 34 * s, c1: plan.c1, w: 3 }); }
    else if (hs === 'staff') { add('spikes', to.x, to.y, { life: 0.55, c1: plan.c1, c2: plan.c2, size: s }); add('ring', to.x, to.y, { life: 0.4, r: 38 * s, c1: plan.c2, w: 3 }); }
    motif(plan, to);
    FX.burst(plan.element, to.x, to.y, plan.parts, 0.8 + 0.4 * s, plan.shape, plan.shape && [plan.c1, plan.c2]); if (plan.shake) FX.shake(plan.shake, 0.25);
  }
  function motif(plan, at) { if (plan.motifKind) add(plan.motifKind, at.x, at.y, { life: plan.motifKind === 'needles' ? 0.5 : 0.85, c1: plan.c1, c2: plan.c2, size: plan.size, seed: Math.random() * 6 }); }
  FX.cast = function (plan, from, to) {
    if (plan.style === 'aura') { add('spiral', from.x, from.y, { life: 1.1, c1: plan.c1, c2: plan.c2, size: plan.size }); add('ring', from.x, from.y, { life: 0.8, r: 36, c1: plan.c1, w: 3 }); motif(plan, from); if (plan.shape) FX.burst(plan.element, from.x, from.y, 10, 0.7, plan.shape, [plan.c1, plan.c2]); return; }
    if (!to) return;
    if (plan.style === 'staff') add('sweep', from.x, from.y, { life: 0.4, c1: plan.c1, c2: plan.c2, size: plan.size });
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    if (plan.projectile) add('proj', from.x, from.y, { sub: plan.sub, to: { x: to.x, y: to.y }, from: { x: from.x, y: from.y }, life: clamp(d * (plan.sub === 'bolt' ? 0.035 : 0.06) + 0.12, 0.15, 0.45), c1: plan.c1, c2: plan.c2, size: plan.size, onEnd: () => impact(plan, to) });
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
  // vật bay của ám khí / dây lụa / bùa (đầu mũi hướng +x); i = vệt đuôi (0 = thân thật)
  const AMMO = {
    knife(ctx, f, s, i) { ctx.globalAlpha *= i ? 0.35 : 1; ctx.fillStyle = '#e8eef6'; ctx.strokeStyle = f.c2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(9 * s, 0); ctx.lineTo(-3 * s, -2.6 * s); ctx.lineTo(-3 * s, 2.6 * s); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5a3a22'; ctx.fillRect(-8 * s, -1.2 * s, 5 * s, 2.4 * s); ctx.fillStyle = f.c1; ctx.fillRect(-10 * s, -0.6 * s, 2.4 * s, 1.2 * s); },
    dart(ctx, f, s, i) { ctx.globalAlpha *= i ? 0.35 : 1; ctx.rotate(f.age * 30); ctx.fillStyle = '#d8dee8'; ctx.strokeStyle = f.c2; ctx.lineWidth = 0.8; ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, r = j % 2 ? 1.8 * s : 6 * s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = f.c1; ctx.beginPath(); ctx.arc(0, 0, 1.2 * s, 0, TAU); ctx.fill(); },
    bolt(ctx, f, s, i) { ctx.globalAlpha *= i ? 0.3 : 1; ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.lineTo(7 * s, 0); ctx.stroke(); ctx.fillStyle = '#cfd6e0'; ctx.beginPath(); ctx.moveTo(11 * s, 0); ctx.lineTo(6 * s, -2.4 * s); ctx.lineTo(6 * s, 2.4 * s); ctx.closePath(); ctx.fill(); ctx.fillStyle = f.c1; ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.lineTo(-8 * s, -3 * s); ctx.lineTo(-6 * s, 0); ctx.lineTo(-8 * s, 3 * s); ctx.closePath(); ctx.fill(); },
    ribbon(ctx, f, s, i, k) { ctx.globalAlpha *= 0.9 - i * 0.1; ctx.strokeStyle = i % 2 ? f.c2 : f.c1; ctx.lineWidth = (4 - i * 0.4) * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10 * s, Math.sin(f.age * 18 + i) * 4 * s); ctx.quadraticCurveTo(0, Math.sin(f.age * 18 + i + 1.5) * 6 * s, 10 * s, Math.sin(f.age * 18 + i + 3) * 4 * s); ctx.stroke(); },
    talisman(ctx, f, s, i) { ctx.globalAlpha *= i ? 0.3 : 1; ctx.rotate(Math.sin(f.age * 14) * 0.4 - 0.2); ctx.fillStyle = '#f4e2a0'; ctx.strokeStyle = f.c2; ctx.lineWidth = 1.2; ctx.fillRect(-4 * s, -7 * s, 8 * s, 14 * s); ctx.strokeRect(-4 * s, -7 * s, 8 * s, 14 * s); ctx.strokeStyle = '#b8241c'; ctx.beginPath(); ctx.moveTo(0, -5 * s); ctx.lineTo(0, 5 * s); ctx.moveTo(-2.4 * s, -2 * s); ctx.lineTo(2.4 * s, -2 * s); ctx.moveTo(-2.4 * s, 2 * s); ctx.lineTo(2.4 * s, 2 * s); ctx.stroke(); },
  };
  function drawOne(ctx, f, cam, k) {
    const p = scr(f.x, f.y, cam), s = f.size || 1;
    switch (f.kind) {
      case 'proj': {
        const a = scr(f.from.x, f.from.y, cam), b = scr(f.to.x, f.to.y, cam), ang = Math.atan2(b.y - a.y, b.x - a.x);
        for (let i = 6; i >= 0; i--) {
          const kk = Math.max(0, k - i * 0.045), x = a.x + (b.x - a.x) * kk, y = a.y + (b.y - a.y) * kk - 18; ctx.save(); ctx.globalAlpha = (1 - i / 7) * 0.85; ctx.translate(x, y);
          if (AMMO[f.sub]) { if (i > (f.sub === 'ribbon' ? 6 : 2)) { ctx.restore(); continue; } ctx.rotate(ang); const S2 = s * 1.8;
            if (i === 0 && f.sub !== 'ribbon') { const g = ctx.createLinearGradient(-34 * S2, 0, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, f.c1); ctx.strokeStyle = g; ctx.lineWidth = 2.6 * S2; ctx.lineCap = 'round'; ctx.globalAlpha *= 0.7; ctx.beginPath(); ctx.moveTo(-34 * S2, 0); ctx.lineTo(-4 * S2, 0); ctx.stroke(); ctx.globalAlpha /= 0.7; }   // vệt sáng sau ám khí
            AMMO[f.sub](ctx, f, S2, i, k); }
          else if (f.sub === 'qi') { ctx.rotate(ang); const g = ctx.createLinearGradient(-14 * s, 0, 14 * s, 0); g.addColorStop(0, f.c2); g.addColorStop(1, f.c1); ctx.fillStyle = g; crescent(ctx, 15 * s, 1.15); ctx.fill(); }
          else { const r = (12 - i * 1.1) * s, g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(0.45, f.c1); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); if (i === 0) { ctx.strokeStyle = f.c2; ctx.lineWidth = 1.5; ctx.rotate(f.age * 12); for (let j = 0; j < 5; j++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 1.5, 0); ctx.stroke(); } } }
          ctx.restore();
        } return;
      }
      case 'sweep': { const rx = (18 + k * 62) * s; ctx.strokeStyle = f.c1; ctx.lineWidth = 7 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y - 8, rx, rx * 0.5, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = f.c2; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + k * 5; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * rx * 0.5, p.y - 8 + Math.sin(a) * rx * 0.25); ctx.lineTo(p.x + Math.cos(a) * rx, p.y - 8 + Math.sin(a) * rx * 0.5); ctx.stroke(); } return; }
      case 'spikes': for (let i = 0; i < 8; i++) { const a = i * TAU / 8, h = Math.sin(clamp(k * 1.4, 0, 1) * Math.PI) * 34 * s, bx = p.x + Math.cos(a) * 24 * s, by = p.y + Math.sin(a) * 12 * s; ctx.fillStyle = f.c2; ctx.beginPath(); ctx.moveTo(bx - 4, by); ctx.lineTo(bx, by - h); ctx.lineTo(bx + 4, by); ctx.closePath(); ctx.fill(); ctx.fillStyle = f.c1; ctx.beginPath(); ctx.moveTo(bx - 1.6, by - h * 0.55); ctx.lineTo(bx, by - h); ctx.lineTo(bx + 1.6, by - h * 0.55); ctx.closePath(); ctx.fill(); } return;
      case 'spiral': for (let i = 0; i < 12; i++) { const h = ((f.age * 70 + i * 14) % 120), a = i * 0.7 + f.age * 6; ctx.globalAlpha = (1 - k) * (1 - h / 140); ctx.fillStyle = i % 2 ? f.c1 : f.c2; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 20 * s, p.y - 4 - h + Math.sin(a) * 7, 3.2, 0, TAU); ctx.fill(); } return;
      case 'palmprint': { ctx.translate(p.x, p.y - 14); ctx.scale(1 + k * 0.5, 1 + k * 0.5); ctx.fillStyle = f.c1; ctx.strokeStyle = f.c2; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 4 * s, 9 * s, 10 * s, 0, 0, TAU); ctx.fill(); ctx.stroke(); for (let i = 0; i < 5; i++) { const a = -2.5 + i * 0.5; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 12 * s, Math.sin(a) * 14 * s - 4, 3 * s, 6 * s, a + Math.PI / 2, 0, TAU); ctx.fill(); ctx.stroke(); } return; }
      case 'slash3': ctx.translate(p.x, p.y - 16); ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.9, r = 26 * s * clamp(k * 2.4, 0, 1); ctx.save(); ctx.rotate(a); ctx.strokeStyle = i === 1 ? f.c1 : f.c2; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.quadraticCurveTo(0, -r * 0.6, r, r * 0.3); ctx.stroke(); ctx.restore(); } return;
      case 'wheel': { // bánh xe Pháp Luân quay trên mặt đất
        const r = (20 + k * 26) * s; ctx.translate(p.x, p.y - 2); ctx.globalAlpha *= 0.9; ctx.fillStyle = f.c2; ctx.globalAlpha *= 0.3; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.5, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = clamp(1 - k * k, 0, 1);
        ctx.strokeStyle = f.c1; ctx.lineWidth = 3 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.5, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.55, r * 0.275, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = f.c2; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + f.age * 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.275); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.5); ctx.stroke(); } return; }
      case 'taiji': { // đồ hình Thái Cực quay
        const r = (16 + k * 10) * s; ctx.translate(p.x, p.y - 2); ctx.scale(1, 0.5); ctx.rotate(f.age * 4); ctx.lineWidth = 1.5; ctx.strokeStyle = f.c2;
        ctx.fillStyle = f.c1; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); ctx.fill(); ctx.fillStyle = f.c2; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5); ctx.fill();
        ctx.fillStyle = f.c1; ctx.beginPath(); ctx.arc(0, -r / 2, r / 2, 0, TAU); ctx.fill(); ctx.fillStyle = f.c2; ctx.beginPath(); ctx.arc(0, r / 2, r / 2, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); return; }
      case 'cloud': { // đám khí độc: bong bóng nổi lên trên vũng xanh
        ctx.fillStyle = f.c2; ctx.globalAlpha *= 0.35; ctx.beginPath(); ctx.ellipse(p.x, p.y, (22 + k * 10) * s, (11 + k * 5) * s, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = clamp(1 - k * k, 0, 1);
        ctx.strokeStyle = f.c1; ctx.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const x = p.x + Math.sin(i * 2.4 + f.seed) * 18 * s * (0.4 + k), y = p.y - 4 - k * (24 + i * 3) - (i % 3) * 2, r = (2.6 + (i % 3) * 1.5) * (1 - k * 0.3); ctx.fillStyle = f.c2; ctx.globalAlpha = clamp(1 - k * k, 0, 1) * 0.45; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = clamp(1 - k * k, 0, 1); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); } return; }
      case 'lotus': { // hoa sen nở: 8 cánh xòe ra
        const open = Math.min(1, k * 2.2); ctx.translate(p.x, p.y - 3);
        for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + ring * TAU / 16, d = (14 + ring * 6) * s * open; ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.5 - ring * 2); ctx.rotate(a); ctx.scale(1, 0.5); ctx.fillStyle = ring ? f.c2 : f.c1; ctx.strokeStyle = f.c2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, 8 * s, 4.5 * s, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
        ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(0, -2, 5 * s, 2.6 * s, 0, 0, TAU); ctx.fill(); return; }
      case 'needles': { // chùm ám khí toả ra từ điểm trúng
        ctx.translate(p.x, p.y - 14); ctx.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = f.seed + i * TAU / 10, r1 = (8 + k * 46) * s, r0 = r1 - 11 * s;
          ctx.strokeStyle = f.c1; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.55); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.55); ctx.stroke();
          ctx.fillStyle = f.c2; ctx.beginPath(); ctx.arc(Math.cos(a) * r1, Math.sin(a) * r1 * 0.55, 1.8, 0, TAU); ctx.fill(); } return; }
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
      case 'petal': ctx.beginPath(); ctx.ellipse(0, 0, q.size * 1.6, q.size * 0.8, 0, 0, TAU); ctx.fill(); break;
      case 'bubble': ctx.globalAlpha *= 0.7; ctx.strokeStyle = q.color; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, q.size, 0, TAU); ctx.stroke(); ctx.globalAlpha *= 0.4; ctx.beginPath(); ctx.arc(0, 0, q.size, 0, TAU); ctx.fill(); break;
      case 'needle': ctx.strokeStyle = q.color; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-q.size * 2, 0); ctx.lineTo(q.size * 2, 0); ctx.stroke(); break;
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
