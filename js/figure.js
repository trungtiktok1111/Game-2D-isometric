(function () {
  // Vẽ người (8 hướng, nhiều tư thế) và biến dạng thân quái theo tư thế. Gốc toạ độ = chân nhân vật.
  const G = globalThis.Game, F = G.Figure = {}, A = G.Anim, U = G.Util;
  const lerp = (a, b, k) => a + (b - a) * k, cl = U.clamp, ease = k => k * k * (3 - 2 * k), TAU = Math.PI * 2;
  const OUT = 'rgba(20,12,6,.55)';

  // nội suy mượt qua các mốc [[p, giá trị], ...]
  function kf(p, pts) {
    if (p <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (p <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lerp(a[1], b[1], ease((p - a[0]) / (b[0] - a[0] || 1))); }
    return pts[pts.length - 1][1];
  }
  const win = (p, a, b) => p > a && p < b ? 1 - Math.abs(p - (a + b) / 2) / ((b - a) / 2) : 0;
  const AN0 = 0.25;
  // Mỗi chiêu trả về: an/af = góc tay gần/xa, th = góc vũ khí, trail, lunge, tilt, lift (nhảy), turn (xoay thân), ring (vòng khí), glow.
  const MV = {
    slash: p => ({ an: kf(p, [[0, AN0], [0.3, 3.6], [0.6, 1.3], [1, AN0]]), af: -0.7 * kf(p, [[0, 0], [0.3, 1], [0.6, 1], [1, 0]]), th: kf(p, [[0, 0.2], [0.3, -0.5], [0.6, 1.9], [1, 0.2]]), trail: win(p, 0.3, 0.68), tilt: 0.1 * Math.sin(cl((p - 0.2) / 0.45, 0, 1) * Math.PI) }),
    slashBack: p => ({ an: kf(p, [[0, AN0], [0.3, 0], [0.6, 2.9], [1, AN0]]), af: -0.5 * kf(p, [[0, 0], [0.3, 1], [0.6, 1], [1, 0]]), th: kf(p, [[0, 0.2], [0.3, 2.4], [0.6, -0.4], [1, 0.2]]), trail: win(p, 0.3, 0.68), tilt: -0.1 * Math.sin(cl((p - 0.2) / 0.45, 0, 1) * Math.PI) }),
    thrust: p => ({ an: kf(p, [[0, AN0], [0.3, 0.9], [0.5, 1.57], [1, AN0]]), af: -0.5, th: kf(p, [[0, 0.2], [0.3, 1.0], [0.5, 1.57], [1, 0.2]]), lunge: kf(p, [[0, 0], [0.3, -2], [0.5, 9], [1, 0]]), trail: 0 }),
    overhead: p => ({ an: kf(p, [[0, AN0], [0.35, 3.3], [0.55, 1.4], [1, AN0]]), af: -0.6 * kf(p, [[0, 0], [0.35, 1], [1, 0]]), th: kf(p, [[0, 0.2], [0.35, -0.3], [0.55, 2.1], [1, 0.2]]), trail: win(p, 0.38, 0.64), lunge: kf(p, [[0, 0], [0.5, 6], [1, 0]]), tilt: kf(p, [[0, 0], [0.35, -0.1], [0.55, 0.2], [1, 0]]) }),
    flurry: p => { const w = Math.sin(p * 3 * TAU); return { an: 1.4 + 1.3 * w, af: -0.5, th: 1.2 + 1.5 * w, trail: p > 0.05 && p < 0.95 ? 0.8 : 0, lunge: 3 * Math.sin(p * Math.PI), tilt: 0.06 * w }; },
    spin: p => ({ an: 1.6, af: -0.4, th: 1.57, turn: p * 2 * TAU, ring: win(p, 0.05, 0.95), trail: 0, lunge: 3 * Math.sin(p * Math.PI) }),
    leap: p => ({ an: kf(p, [[0, AN0], [0.35, 3.3], [0.6, 1.4], [1, AN0]]), af: -0.6 * kf(p, [[0, 0], [0.35, 1], [1, 0]]), th: kf(p, [[0, 0.2], [0.35, -0.3], [0.6, 2.1], [1, 0.2]]), lift: Math.sin(cl(p / 0.8, 0, 1) * Math.PI) * 16, trail: win(p, 0.55, 0.85), lunge: kf(p, [[0, 0], [0.6, 8], [1, 0]]), tilt: kf(p, [[0, 0], [0.35, -0.12], [0.6, 0.22], [1, 0]]) }),
    punch: p => ({ an: kf(p, [[0, AN0], [0.2, 0], [0.45, 1.65], [1, AN0]]), af: -0.25, th: 1.57, lunge: kf(p, [[0, 0], [0.45, 6], [1, 0]]) }),
    punch2: p => ({ an: AN0, af: kf(p, [[0, -0.25], [0.2, 0], [0.45, 1.65], [1, -0.25]]), th: 0.2, lunge: kf(p, [[0, 0], [0.45, 6], [1, 0]]) }),
    jab: p => { const w = Math.sin(p * 3 * TAU); return { an: AN0 + 1.4 * Math.max(0, w), af: AN0 + 1.4 * Math.max(0, -w), th: 1.57, lunge: 3 * Math.sin(p * Math.PI), tilt: 0.05 * w }; },
    palm: p => { const v = kf(p, [[0, AN0], [0.25, 0.9], [0.5, 1.6], [1, AN0]]); return { an: v, af: v === AN0 ? -0.25 : v * 0.95, th: 1.57, lunge: kf(p, [[0, 0], [0.5, 7], [1, 0]]), tilt: 0.08 * Math.sin(p * Math.PI), glow: p > 0.35 && p < 0.75 }; },
    uppercut: p => ({ an: kf(p, [[0, AN0], [0.2, -0.1], [0.45, 3.0], [1, AN0]]), af: -0.5, th: 0.2, lunge: kf(p, [[0, 0], [0.4, 4], [1, 0]]), lift: Math.sin(p * Math.PI) * 3, tilt: -0.1 * Math.sin(p * Math.PI) }),
    sweep: p => ({ an: kf(p, [[0, AN0], [0.25, 1.9], [0.7, 1.0], [1, AN0]]), af: -0.3, th: kf(p, [[0, 0.2], [0.25, -0.9], [0.55, 2.5], [1, 0.2]]), trail: win(p, 0.25, 0.62), lunge: 3 * Math.sin(p * Math.PI), tilt: kf(p, [[0, 0], [0.25, -0.12], [0.55, 0.15], [1, 0]]) }),
    smash: p => ({ an: kf(p, [[0, AN0], [0.4, 3.4], [0.6, 1.3], [1, AN0]]), af: -0.6 * kf(p, [[0, 0], [0.4, 1], [1, 0]]), th: kf(p, [[0, 0.2], [0.4, -0.4], [0.6, 2.2], [1, 0.2]]), trail: win(p, 0.42, 0.68), lunge: kf(p, [[0, 0], [0.55, 6], [1, 0]]), tilt: kf(p, [[0, 0], [0.4, -0.1], [0.6, 0.2], [1, 0]]) }),
    point: p => { const r = kf(p, [[0, 0], [0.35, 1], [0.8, 1], [1, 0]]); return { an: lerp(AN0, 1.57, r), af: -0.25, th: 0.2, glow: r > 0.5, lift: 0 }; },
    qigong: p => { const r = p < 0.4 ? Math.sin(p / 0.4 * Math.PI / 2) : p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1; return { an: lerp(AN0, 2.7, r), af: -lerp(0.25, 2.7, r), th: 0.2, glow: r > 0.5, lift: 2 * r }; },
    channel: p => { const r = kf(p, [[0, 0], [0.4, 1], [0.85, 1], [1, 0]]); return { an: lerp(AN0, 1.3, r), af: lerp(-0.25, 1.2, r), th: 0.2, glow: r > 0.4, tilt: -0.06 * r, lift: 1.5 * r }; },
  };
  F.MOVES = MV;

  function params(pose, t) {
    const P = { bob: 0, legA: 0, aaNear: 0.25, aaFar: -0.25, squash: 1, tilt: 0, weaponTh: 0.2, trail: 0, glowHands: false, lunge: 0, raise: 0, lift: 0, turn: 0, ring: 0, aaPrev: 0.25 };
    const p = pose.p || 0;
    if (pose.name === 'walk') { const ph = t * 11; P.legA = Math.sin(ph); P.bob = -Math.abs(Math.cos(ph)) * 1.8; P.aaNear = 0.25 - Math.sin(ph) * 0.5; P.aaFar = -0.25 + Math.sin(ph) * 0.5; P.weaponTh = 0.2 + Math.sin(ph) * 0.12; }
    else if (pose.name === 'idle') { P.bob = Math.sin(t * 2) * 0.5; P.squash = 1 + Math.sin(t * 2) * 0.012; P.aaNear = 0.25 + Math.sin(t * 2) * 0.04; }
    else if (pose.name === 'attack' || pose.name === 'cast') {
      const f = MV[pose.move] || (pose.name === 'cast' ? MV.qigong : MV.slash), m = f(cl(p, 0, 1)), prev = f(Math.max(0, p - 0.14));
      P.aaNear = m.an; P.aaFar = m.af; P.weaponTh = m.th; P.aaPrev = prev.an; P.trail = m.trail || 0; P.lunge = m.lunge || 0; P.tilt = m.tilt || 0; P.lift = m.lift || 0; P.turn = m.turn || 0; P.ring = m.ring || 0; P.glowHands = !!m.glow; P.raise = m.glow ? 1 : 0;
      if (pose.name === 'cast') P.bob = -1;
    } else if (pose.name === 'hit') { const k = 1 - p; P.tilt = -0.2 * k; P.squash = 1 - 0.06 * k; P.aaNear = 0.25 + 1.0 * k; P.aaFar = -0.25 - 1.0 * k; }
    return P;
  }
  F.params = params;

  function weapon(ctx, kind, glow, th, x, y, t) {
    if (kind === 'none') return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(th);
    if (kind === 'fist') { ctx.fillStyle = '#e7b98a'; ctx.beginPath(); ctx.arc(0, -1, 2.4, 0, TAU); ctx.fill(); ctx.restore(); return; }
    if (glow) { ctx.save(); ctx.globalAlpha = 0.45 + 0.2 * Math.sin(t * 5); ctx.strokeStyle = glow; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, kind === 'staff' ? -27 : -25); ctx.stroke(); ctx.restore(); }
    ctx.lineCap = 'round';
    if (kind === 'sword') {
      ctx.strokeStyle = '#e6edf5'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -26); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-0.6, -5); ctx.lineTo(-0.6, -25); ctx.stroke();
      ctx.strokeStyle = '#c9a247'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-3.5, -3); ctx.lineTo(3.5, -3); ctx.stroke();
      ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, 3); ctx.stroke();
    } else if (kind === 'blade') {
      ctx.strokeStyle = '#d8dde4'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(5, -13, 1, -25); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(2, -6); ctx.quadraticCurveTo(6, -14, 2.4, -23); ctx.stroke();
      ctx.fillStyle = '#c9a247'; ctx.beginPath(); ctx.arc(0, -3, 2.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 4); ctx.stroke();
    } else { // staff
      ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -28); ctx.stroke();
      ctx.strokeStyle = '#c9a247'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, -24); ctx.moveTo(0, 8); ctx.lineTo(0, 10); ctx.stroke();
    }
    ctx.restore();
  }

  F.human = function (ctx, L, V, pose, t) {
    const P = params(pose, t), side = V.side, back = V.back, sit = pose.name === 'sit', mnt = L.mounted;
    const hw = 7 - side * 2.2, hip = 9 - side * 2.8, hx = side * 1.2, swing = pose.name === 'walk' ? Math.sin(t * 11) : 0;
    ctx.save(); ctx.translate(0, P.bob - P.lift + (mnt ? -10 : sit ? 8 : 0));
    if (P.ring > 0) { ctx.save(); ctx.globalAlpha = 0.55 * P.ring; ctx.strokeStyle = L.glow || '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -14 + P.lift, 24, 11, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -20 + P.lift, 19, 8, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    if (P.tilt) ctx.rotate(P.tilt); if (P.squash !== 1) ctx.scale(1, P.squash); if (P.turn) ctx.scale(0.2 + 0.8 * Math.abs(Math.cos(P.turn)), 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // chân
    if (!mnt) {
      const ho = (1 - side) * 2.6 + side * 0.8, sx = side * P.legA * 4.5;
      const legs = sit ? [[-ho - 2, -4, -ho + 5, -3], [ho - 2, -4, ho + 5, -1]] : [[-ho, -10, -ho + sx, -Math.max(0, P.legA) * 2], [ho, -10, ho - sx, -Math.max(0, -P.legA) * 2]];
      for (const [x1, y1, x2, y2] of legs) {
        ctx.strokeStyle = '#2c2722'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.fillStyle = L.boots; ctx.beginPath(); ctx.ellipse(x2 + side * 1.2, y2 - 0.5, 3.4, 2.1, 0, 0, TAU); ctx.fill();
      }
    }
    // tay
    const shN = { x: hw * (1 - 0.72 * side), y: -24 }, shF = { x: -hw * (1 - 0.72 * side), y: -24 };
    const hand = (sh, aa) => ({ x: sh.x + Math.sin(aa) * 9 * (0.35 + 0.65 * side) + (sh.x > 0 ? 1.5 : -1.5) * (1 - side), y: sh.y + Math.cos(aa) * 9 });
    const hN = hand(shN, P.aaNear), hF = hand(shF, P.aaFar);
    const drawArm = (sh, h) => { ctx.strokeStyle = OUT; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(h.x, h.y); ctx.stroke(); ctx.strokeStyle = L.robe; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(h.x, h.y); ctx.stroke(); ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(h.x, h.y, 1.9, 0, TAU); ctx.fill(); };
    if (side > 0.3) drawArm(shF, hF);

    // thân
    const sway = side * P.legA * 1.8 + (pose.name === 'walk' ? (back ? -1 : 1) * swing * 0.4 : 0);
    ctx.fillStyle = L.robe; ctx.strokeStyle = OUT; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-hw, -25); ctx.lineTo(hw, -25); ctx.lineTo(hip + sway, sit ? -2 : -7); ctx.lineTo(-hip + sway, sit ? -2 : -7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = L.trim; ctx.fillRect(-hw - 0.5, -18, hw * 2 + 1, 3); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-hip + sway * 0.8, sit ? -4 : -9, hip * 2, 2);
    if (back) { ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(sway * 0.5, -8); ctx.stroke(); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-hw * 0.6, -24, hw * 1.2, 12); }
    else if (side < 0.9) { ctx.strokeStyle = L.trim; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-2.4 + side * 3, -25); ctx.lineTo(side * 1.5, -20); ctx.lineTo(2.4 + side * 3, -25); ctx.stroke(); }
    if (L.shoulder) { ctx.fillStyle = L.trim; ctx.strokeStyle = OUT; for (const sxp of side > 0.9 ? [0] : [-hw, hw]) { ctx.beginPath(); ctx.ellipse(sxp, -25, 3.6, 2.4, 0, 0, TAU); ctx.fill(); ctx.stroke(); } }

    // tay gần + vũ khí
    if (P.trail > 0 && L.weapon !== 'none') {
      const a1 = Math.PI / 2 - P.aaPrev, a2 = Math.PI / 2 - P.aaNear, col = L.glow || '#ffffff';
      ctx.save(); ctx.translate(shN.x, shN.y); ctx.lineCap = 'round';
      for (const [w, al] of [[7, 0.18], [4, 0.35], [2, 0.7]]) { ctx.globalAlpha = al * P.trail; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, 28, Math.min(a1, a2), Math.max(a1, a2)); ctx.stroke(); }
      ctx.restore();
    }
    drawArm(shN, hN); weapon(ctx, L.weapon, L.glow, P.weaponTh, hN.x, hN.y, t);
    if (side <= 0.3) drawArm(shF, hF);
    if (P.glowHands) for (const h of [hN, hF]) { const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 9); const c = L.glow || '#9fd8ff'; g.addColorStop(0, '#fff'); g.addColorStop(0.4, c); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, 9, 0, TAU); ctx.fill(); }

    // đầu
    ctx.fillStyle = L.skin; ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hx, -30, 5.6, 0, TAU); ctx.fill(); ctx.stroke();
    const hairBack = () => { ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(hx, -30.6, 5.9, 0, TAU); ctx.fill(); };
    if (back) hairBack(); else {
      ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(hx, -31.5, 5.8, Math.PI, 0); ctx.fill();
      if (side > 0.7) { ctx.beginPath(); ctx.ellipse(hx - 3 * side, -30, 3.3 * side + 0.5, 4.6, 0, 0, TAU); ctx.fill(); }
      else if (side > 0.3) { ctx.beginPath(); ctx.ellipse(hx - 4.6, -29.5, 1.5, 3.6, 0, 0, TAU); ctx.fill(); }
      const sh = side * 2.4, ex = hx + sh * 0.6; ctx.fillStyle = '#1b1410';
      if (side < 0.9) { ctx.fillRect(ex - 2.6, -30.4, 1.6, 1.8); ctx.fillRect(ex + 1, -30.4, 1.6, 1.8); if (side === 0) { ctx.fillStyle = 'rgba(160,70,60,.8)'; ctx.fillRect(ex - 1, -27, 2, 0.9); } }
      else { ctx.fillRect(hx + 2.2, -30.4, 1.6, 1.8); ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(hx + 5.5, -29, 1.3, 1.1, 0, 0, TAU); ctx.fill(); }
    }
    if (L.hairStyle === 0) { ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(hx, -37.4, 2.7, 0, TAU); ctx.fill(); }
    else if (L.hairStyle === 1) { ctx.fillStyle = L.hair; const tail = -(back ? 0 : 1) * side * 4.5 + (pose.name === 'walk' ? -swing * 1.2 : 0); ctx.beginPath(); ctx.moveTo(hx - 4.8 + (back ? 0 : -side * 0.6), -31); ctx.quadraticCurveTo(hx - 6.5 + tail, -26, hx - 4.5 + tail * 1.2, -20); ctx.lineTo(hx - 1.6 + tail * 0.4, -26); ctx.closePath(); ctx.fill(); if (side < 0.5 && !back) { ctx.beginPath(); ctx.moveTo(hx + 4.8, -31); ctx.quadraticCurveTo(hx + 6.5, -26, hx + 4.5, -21); ctx.lineTo(hx + 2, -27); ctx.closePath(); ctx.fill(); } }
    if (L.hat === 1) { ctx.fillStyle = L.trim; ctx.fillRect(hx - 5.8, -33.4, 11.6, 2); const tl = (pose.name === 'walk' ? swing * 2 : 0) - 3; ctx.beginPath(); ctx.moveTo(hx - 5.6 * (back ? 0 : 1) * side, -32.4); ctx.lineTo(hx - 8 + tl, -28); ctx.lineTo(hx - 6 + tl, -27); ctx.closePath(); ctx.fill(); }
    else if (L.hat === 2) { ctx.fillStyle = '#b8964a'; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(hx - 11, -33); ctx.lineTo(hx, -44); ctx.lineTo(hx + 11, -33); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (L.hat === 3) { ctx.fillStyle = '#8e9aa6'; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(hx, -31.6, 6.6, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c9a247'; ctx.fillRect(hx - 6.8, -32, 13.6, 1.8); ctx.strokeStyle = '#d33'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, -38); ctx.quadraticCurveTo(hx - 4 - swing * 2, -43, hx - 7 - swing * 3, -39); ctx.stroke(); }
    if (L.necklace && !back) { ctx.fillStyle = '#46c49a'; ctx.beginPath(); ctx.arc(hx * 0.6, -24.2, 1.5, 0, TAU); ctx.fill(); }
    ctx.restore();
    return P;
  };

  // ---------- quái thú: 8 hướng (3 góc ngang + mặt trước + mặt sau, phần lật trái/phải do bên ngoài) ----------
  const BE = A.BEAST;
  F.SPECIES = {
    heo_trang: { move: BE.heo_trang, kind: 'quad', bl: 12, bh: 8, bw: 9, y: 9, body: '#f3c9cf', belly: '#fbe3e6', head: '#f3c9cf', headR: 6, ears: 'floppy', earC: '#e59aa6', snout: 'disc', snoutC: '#e59aa6', tail: 'curl', tailC: '#e59aa6', leg: '#e59aa6', legLen: 4, eye: '#222' },
    soi_xam: { move: BE.soi_xam, kind: 'quad', bl: 15, bh: 7, bw: 8, y: 11, body: '#8a8f97', belly: '#b9bec6', head: '#8a8f97', headR: 5.6, ears: 'point', earC: '#6c7078', snout: 'long', snoutC: '#6c7078', tail: 'bush', tailC: '#7b8088', leg: '#6f747c', legLen: 6, eye: '#f2d34a', fangs: true },
    gau_meo: { move: BE.gau_meo, kind: 'quad', bl: 13, bh: 9, bw: 10, y: 10, body: '#b5532a', belly: '#c9663a', head: '#f6efe6', headR: 6.5, ears: 'round', earC: '#b5532a', snout: 'small', snoutC: '#222', tail: 'ring', tailC: '#7a2f14', leg: '#5a2a14', legLen: 4, eye: '#222', mask: true },
    hac_ho: { move: BE.hac_ho, kind: 'quad', bl: 17, bh: 9, bw: 11, y: 13, body: '#e08a2a', belly: '#f4d9a8', head: '#e08a2a', headR: 7, ears: 'round', earC: '#e08a2a', snout: 'short', snoutC: '#f4d9a8', tail: 'long', tailC: '#e08a2a', leg: '#e08a2a', legLen: 8, eye: '#fff', stripes: '#1a1a1a', fangs: true },
    ran_doc: { move: BE.ran_doc, kind: 'snake', len: 28, body: '#3f9a4a', head: '#2d7a38', belly: '#9ad07a' },
    moc_nhan: { move: BE.moc_nhan, kind: 'dummy', wood: '#9a6a3a', arm: '#7a4f28', face: '#c33' },
    soi_den: { move: BE.soi_den, kind: 'quad', bl: 16, bh: 7.5, bw: 8.5, y: 12, body: '#2e3138', belly: '#4a4e57', head: '#2e3138', headR: 5.8, ears: 'point', earC: '#1d1f24', snout: 'long', snoutC: '#1d1f24', tail: 'bush', tailC: '#262a30', leg: '#1d1f24', legLen: 7, eye: '#ff4a3a', fangs: true },
    gau_den: { move: BE.gau_den, kind: 'quad', bl: 15, bh: 11, bw: 12, y: 12, body: '#2b2420', belly: '#3d332d', head: '#3a302a', headR: 7.5, ears: 'round', earC: '#2b2420', snout: 'short', snoutC: '#8a7a68', tail: 'curl', tailC: '#2b2420', leg: '#1f1a17', legLen: 5, eye: '#f2d34a' },
    ho_tuyet: { move: BE.ho_tuyet, kind: 'quad', bl: 18, bh: 9.5, bw: 11.5, y: 14, body: '#eef3f8', belly: '#ffffff', head: '#eef3f8', headR: 7.2, ears: 'round', earC: '#dfe8f0', snout: 'short', snoutC: '#cfd9e4', tail: 'long', tailC: '#eef3f8', leg: '#dfe8f0', legLen: 8, eye: '#5ab4ff', stripes: '#3a6a9a', fangs: true },
    mang_xa: { move: BE.mang_xa, kind: 'snake', len: 38, body: '#7a3fa0', head: '#5a2a80', belly: '#d8a0e8' },
    bang_nhan: { move: BE.bang_nhan, kind: 'dummy', wood: '#a8d4ee', arm: '#78b0d8', face: '#2a6ad0' },
    bo_cap: { move: BE.bo_cap, kind: 'quad', bl: 14, bh: 6, bw: 10, y: 9, body: '#c8a24a', belly: '#e6cd86', head: '#b08a30', headR: 4.8, ears: 'point', earC: '#8a6a20', snout: 'small', snoutC: '#5a3a10', tail: 'ring', tailC: '#8a5a18', leg: '#8a6a20', legLen: 6, eye: '#c22', stripes: '#6a4a10', fangs: true },
    xac_uop: { move: BE.xac_uop, kind: 'dummy', wood: '#d8caa0', arm: '#bfae80', face: '#5a3a20' },
    sa_xa: { move: BE.sa_xa, kind: 'snake', len: 42, body: '#d2a84a', head: '#a8802a', belly: '#f0dc9a' },
    hoa_xa: { move: BE.hoa_xa, kind: 'snake', len: 38, body: '#c8321a', head: '#8a1a10', belly: '#ffb04a' },
    hoa_lang: { move: BE.hoa_lang, kind: 'quad', bl: 17, bh: 8, bw: 9, y: 13, body: '#8a2a1a', belly: '#e0702a', head: '#8a2a1a', headR: 6.2, ears: 'point', earC: '#5a1a10', snout: 'long', snoutC: '#3a0e08', tail: 'bush', tailC: '#e0702a', leg: '#5a1a10', legLen: 8, eye: '#ffd24a', fangs: true },
    dung_nham: { move: BE.dung_nham, kind: 'dummy', wood: '#4a3a34', arm: '#2e2420', face: '#ff7a1a' },
  };

  function beastPose(S, pose, t) {
    const B = { bob: 0, ph: null, push: 0, mouth: 0, lift: 0, paw: 0, headDy: 0, sway: Math.sin(t * 3) * 0.6, strike: 0, wobble: 0 }, p = pose.p || 0;
    if (pose.name === 'walk') { B.ph = t * 11; B.bob = -Math.abs(Math.sin(B.ph)) * 1.4; B.sway = Math.sin(t * 8); }
    else if (pose.name === 'idle') B.headDy = Math.sin(t * 2) * 0.4;
    else if (pose.name === 'attack') {
      const s = Math.sin(cl((p - 0.15) / 0.55, 0, 1) * Math.PI);
      if (pose.move === 'charge') { B.push = 5 * s; B.headDy = 3 * s; }
      else if (pose.move === 'bite') { B.push = 7 * s; B.mouth = s > 0.35 ? 1 : 0; }
      else if (pose.move === 'claw') { B.paw = s; B.push = 2 * s; }
      else if (pose.move === 'pounce') { B.lift = Math.sin(cl(p / 0.85, 0, 1) * Math.PI) * 11; B.push = 5 * s; B.mouth = s > 0.4 ? 1 : 0; B.paw = s; }
      else if (pose.move === 'strike') B.strike = s;
      else if (pose.move === 'sway') B.wobble = Math.sin(p * Math.PI * 4) * (1 - p) * 0.35;
      else B.push = 4 * s;
    } else if (pose.name === 'hit') { B.push = -2 * (1 - p); B.wobble = 0.12 * (1 - p); }
    return B;
  }

  function earShape(ctx, kind, x, y, r, col, dir) {
    ctx.fillStyle = col;
    if (kind === 'point') { ctx.beginPath(); ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x + dir * r * 0.1, y - r * 0.95); ctx.lineTo(x + r * 0.45, y); ctx.closePath(); ctx.fill(); }
    else if (kind === 'floppy') { ctx.beginPath(); ctx.ellipse(x + dir * r * 0.15, y + r * 0.1, r * 0.4, r * 0.62, dir * 0.5, 0, TAU); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(x, y - r * 0.2, r * 0.42, 0, TAU); ctx.fill(); }
  }
  function tailShape(ctx, S, ax, ay, ex, ey, t) {
    ctx.lineCap = 'round'; ctx.strokeStyle = S.tailC;
    if (S.tail === 'curl') { ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(ax + (ex - ax) * 0.5, ay - 2, 2.4, 0, TAU * 0.85); ctx.stroke(); return; }
    ctx.lineWidth = S.tail === 'bush' ? 5.5 : S.tail === 'ring' ? 5 : 3.6; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + ex) / 2, Math.min(ay, ey) - 5, ex, ey); ctx.stroke();
    if (S.tail === 'ring') { ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 5.2; for (const u of [0.35, 0.65, 0.92]) { const x = ax + (ex - ax) * u, y = ay + (ey - ay) * u - Math.sin(u * Math.PI) * 3; ctx.beginPath(); ctx.moveTo(x - 0.8, y - 2); ctx.lineTo(x + 0.8, y + 2); ctx.stroke(); } }
    if (S.tail === 'long') { ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 3.8; for (const u of [0.45, 0.75]) { const x = ax + (ex - ax) * u, y = ay + (ey - ay) * u - Math.sin(u * Math.PI) * 3; ctx.beginPath(); ctx.moveTo(x - 0.5, y - 1.6); ctx.lineTo(x + 0.5, y + 1.6); ctx.stroke(); } }
  }

  function quad(ctx, S, V, pose, t) {
    const B = beastPose(S, pose, t), s = V.side, back = V.back, front = !back, bl = S.bl, bh = S.bh, bw = S.bw;
    const rx = lerp(bw, bl, s), ry = bh, cy = -S.y - B.lift + B.bob, hr = S.headR;
    if (B.wobble) ctx.rotate(B.wobble);
    // chân: [along (+trước/-sau), lateral (-1 trái/+1 phải)]
    const legs = [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([al, lx], i) => {
      const depth = back ? -al : al, ph = B.ph === null ? null : B.ph + ((al * lx > 0) ? 0 : Math.PI);
      const hipX = al * bl * 0.62 * s + lx * (1 - s * 0.7) * bw * 0.72, near = s > 0.3 ? (lx > 0 ? 1 : 0) : (depth > 0 ? 1 : 0);
      let fx = hipX, fy = (1 - s) * depth * 2.2 - (s > 0.3 ? (lx > 0 ? 0 : 1.6) : 0), up = 0;
      if (ph !== null) { fx += Math.cos(ph) * 3.2 * s; up = Math.max(0, Math.sin(ph)) * 3; }
      if (al > 0 && B.paw) { up += B.paw * (S.legLen + 3) * (lx > 0 ? 1 : 0.4); fx += B.paw * 4 * s; }
      return { hipX, hipY: cy + ry * 0.55, fx, fy: fy - up, near, depth };
    });
    const drawLegs = near => { for (const l of legs.filter(l => l.near === near)) { ctx.strokeStyle = S.leg; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(l.hipX, l.hipY); ctx.lineTo(l.fx, l.fy); ctx.stroke(); ctx.fillStyle = S.leg; ctx.beginPath(); ctx.ellipse(l.fx + s * 0.8, l.fy, 2.3, 1.5, 0, 0, TAU); ctx.fill(); } };
    // đầu (tính trước vì mặt sau vẽ đầu trước thân)
    const hx = (back ? 0.12 * s * bl : s * rx * 0.88) + B.push * s, hy = cy - ry * 0.3 + (front ? (1 - s) * ry * 0.5 : -ry * 0.75) + B.headDy + B.push * 0.6 * (1 - s) * (front ? 1 : 0);
    const head = () => {
      for (const e of [-1, 1]) { const ex = hx + e * hr * (0.28 + 0.52 * (1 - s)) - s * hr * 0.2; if (s > 0.8 && e > 0) continue; earShape(ctx, S.ears, ex, hy - hr * 0.8, hr, S.earC, e); }
      ctx.fillStyle = S.head; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
      if (back) return;
      if (S.stripes) { ctx.fillStyle = S.stripes; for (const e of [-1, 0, 1]) { const sx = hx + e * hr * 0.4 * (1 - s * 0.5) + s * hr * 0.1; ctx.fillRect(sx - 0.7, hy - hr * 0.95, 1.4, hr * 0.5); } }
      const sn = { long: [5.4, 2.6], short: [3.8, 2.8], disc: [3.2, 2.9], small: [2.6, 2.2] }[S.snout];
      const snx = hx + s * (hr * 0.75 + sn[0] * 0.4), sny = hy + hr * 0.3;
      ctx.fillStyle = S.snoutC; ctx.beginPath(); ctx.ellipse(snx, sny, sn[0] * (0.55 + 0.45 * s) + (1 - s) * 0.6, sn[1], 0, 0, TAU); ctx.fill();
      if (S.snout === 'disc') { ctx.fillStyle = '#b86a78'; for (const e of [-1, 1]) { ctx.fillRect(snx + e * (1 - s) * 1.1 - 0.5 + s * 0.4 * e, sny - 0.6, 1, 1.4); } }
      if (B.mouth) { ctx.fillStyle = '#6a1418'; ctx.beginPath(); ctx.ellipse(snx, sny + 2.4, sn[0] * 0.7, 2.6, 0, 0, TAU); ctx.fill(); }
      if (S.fangs) { ctx.fillStyle = '#fff'; for (const e of [-1, 1]) { const fx = snx + e * (1.2 + (1 - s) * 1.4) * (s > 0.8 ? 0.4 : 1); ctx.beginPath(); ctx.moveTo(fx - 0.7, sny + 1.2); ctx.lineTo(fx, sny + 1.2 + (B.mouth ? 3.4 : 2)); ctx.lineTo(fx + 0.7, sny + 1.2); ctx.fill(); } }
      const eyes = s > 0.8 ? [0.3] : [-0.42, 0.42];
      for (const e of eyes) { const ex = hx + e * hr * (1 - s * 0.45) + s * hr * 0.3; if (S.mask) { ctx.fillStyle = '#2a1408'; ctx.beginPath(); ctx.ellipse(ex, hy - hr * 0.1, 2.6, 2, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = S.eye; ctx.fillRect(ex - 0.9, hy - hr * 0.22, 1.8, 1.8); }
    };
    if (back) head();
    // đuôi (phía sau thân khi nhìn từ trước/ngang)
    const tl = { curl: 4, bush: 9, ring: 10, long: 13 }[S.tail], sway = B.sway * 2.2;
    const tAx = -s * rx * 0.92, tAy = cy - ry * 0.15, tEx = tAx - s * tl * 0.9 + (1 - s) * sway * 2, tEy = tAy - 3 - tl * 0.5 + sway;
    if (front && s > 0) tailShape(ctx, S, tAx, tAy, tEx, tEy, t);
    drawLegs(0);
    // thân
    ctx.fillStyle = S.body; ctx.beginPath(); ctx.ellipse(0, cy, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = S.belly; ctx.beginPath(); ctx.ellipse(0, cy + ry * 0.45, rx * 0.8, ry * 0.45, 0, 0, TAU); ctx.fill();
    if (S.stripes) { ctx.fillStyle = S.stripes; if (s > 0.3) for (let x = -rx * 0.6; x <= rx * 0.5; x += rx * 0.33) ctx.fillRect(x, cy - ry * 0.95, 2.4, ry * 1.1); else if (back) for (let y = -0.6; y <= 0.4; y += 0.5) ctx.fillRect(-rx * 0.7, cy + y * ry, rx * 1.4, 2); }
    if (S.mask && back) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(0, cy - ry * 0.2, rx * 0.7, ry * 0.6, 0, 0, TAU); ctx.fill(); }
    drawLegs(1);
    if (back) tailShape(ctx, S, 0, cy + ry * 0.1, sway * 2, cy - ry - tl * 0.35, t);
    if (front) head();
  }

  function snake(ctx, S, V, pose, t) {
    const B = beastPose(S, pose, t), s = V.side, back = V.back, L = S.len * (1 - B.strike * 0.25), dyv = back ? -1 : 1;
    let fx = s, fy = (1 - s) * 0.78 * dyv; const fl = Math.hypot(fx, fy) || 1; fx /= fl; fy /= fl;
    const nx = -fy, ny = fx, cx = 0, cy = -7 - B.bob - B.lift, strike = B.strike * 9, amp = 4.2 * (1 - B.strike * 0.6);
    const hxp = cx + fx * (L / 2 + strike) * (0.55 + 0.45 * s), hyp = cy + fy * (L / 2 + strike) * (0.55 + 0.45 * s) - B.strike * 5;
    const txp = cx - fx * L / 2 * (0.55 + 0.45 * s), typ = cy - fy * L / 2 * (0.55 + 0.45 * s);
    const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, w = Math.sin(u * 7 + t * 5) * amp * Math.sin(u * Math.PI * 0.9 + 0.3); pts.push([txp + (hxp - txp) * u + nx * w, typ + (hyp - typ) * u + ny * w, u]); }
    const headAt = () => {
      ctx.fillStyle = S.head;
      if (s > 0.7) { ctx.beginPath(); ctx.ellipse(hxp + 1, hyp, 5.2, 3.8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e33'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hxp + 5, hyp); ctx.lineTo(hxp + 10 + B.strike * 3, hyp - 1); ctx.moveTo(hxp + 10 + B.strike * 3, hyp - 1); ctx.lineTo(hxp + 12 + B.strike * 3, hyp - 2.4); ctx.moveTo(hxp + 10 + B.strike * 3, hyp - 1); ctx.lineTo(hxp + 12 + B.strike * 3, hyp + 0.6); ctx.stroke(); ctx.fillStyle = '#ff0'; ctx.fillRect(hxp + 1, hyp - 2, 2, 2); }
      else { ctx.beginPath(); ctx.ellipse(hxp, hyp, 4.6 + (1 - s) * 1.6, 4.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff0'; for (const e of [-1, 1]) ctx.fillRect(hxp + e * 2.2 * (1 - s * 0.4) - 0.8, hyp - 1.6, 1.8, 1.8); ctx.strokeStyle = '#e33'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hxp, hyp + 4); ctx.lineTo(hxp, hyp + 7 + B.strike * 3); ctx.stroke(); }
    };
    if (back) headAt();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (s < 0.7) { ctx.strokeStyle = S.body; ctx.lineWidth = 5; for (const [rx2, ry2, dy] of [[9, 3.6, -3], [6.5, 2.6, -7]]) { ctx.beginPath(); ctx.ellipse(0, dy, rx2, ry2, 0, 0, TAU); ctx.stroke(); } }
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; ctx.strokeStyle = (i % 3) ? S.body : S.belly; ctx.lineWidth = 2.4 + b[2] * 3.4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    if (!back) headAt();
  }

  function dummy(ctx, S, V, pose, t) {
    const B = beastPose(S, pose, t), s = V.side, back = V.back;
    ctx.translate(0, 0); ctx.rotate(B.wobble);
    const armHalf = lerp(17, 4, s), pw = lerp(8, 6, s), baseW = lerp(10, 7, s);
    ctx.fillStyle = '#6a4222'; ctx.fillRect(-baseW, -3, baseW * 2, 3);
    ctx.fillStyle = S.wood; ctx.fillRect(-pw, -30, pw * 2, 30);
    ctx.fillStyle = S.arm; ctx.fillRect(-armHalf, -24, armHalf * 2, 4);
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-pw, -30, 2.2, 30);
    if (back) { ctx.strokeStyle = 'rgba(60,30,10,.55)'; ctx.lineWidth = 1; for (const y of [-26, -18, -10]) { ctx.beginPath(); ctx.moveTo(-pw, y); ctx.lineTo(pw, y + 1); ctx.stroke(); } return; }
    const fx = s * 3.2; ctx.fillStyle = S.face; ctx.beginPath(); ctx.ellipse(fx, -18, lerp(5, 3.4, s), 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(fx, -18, lerp(2.5, 1.7, s), 2.5, 0, 0, TAU); ctx.fill();
  }

  F.beast = function (ctx, id, V, pose, t) {
    const S = F.SPECIES[id] || F.SPECIES.heo_trang; ctx.save(); ctx.lineCap = 'round';
    (S.kind === 'snake' ? snake : S.kind === 'dummy' ? dummy : quad)(ctx, S, V, pose, t); ctx.restore();
  };

  // Biến dạng thân quái theo tư thế; trả về alpha. `dir` là hướng màn hình (0..7).
  F.bodyXform = function (ctx, st, dir, t, seed) {
    const p = st.p || 0; let alpha = 1;
    if (st.name === 'idle' || st.name === 'sit') ctx.scale(1, 1 + Math.sin(t * 2.2 + seed) * 0.03);
    else if (st.name === 'walk') { ctx.translate(0, -Math.abs(Math.sin(t * 10 + seed)) * 2.5); ctx.scale(1 + Math.sin(t * 10 + seed) * 0.03, 1 - Math.sin(t * 10 + seed) * 0.03); }
    else if (st.name === 'attack' || st.name === 'cast') { const s = Math.sin(cl((p - 0.15) / 0.45, 0, 1) * Math.PI), v = A.dirVec(dir); ctx.translate(v.x * s * 7, v.y * s * 3.5); ctx.scale(1 + 0.14 * s, 1 - 0.1 * s); }
    else if (st.name === 'hit') { const k = 1 - p; ctx.rotate(-0.16 * k); ctx.scale(1 - 0.08 * k, 1 + 0.08 * k); }
    else if (st.name === 'die') { ctx.translate(0, ease(p) * 4); ctx.rotate(ease(p) * 1.35); ctx.scale(1, 1 - 0.25 * ease(p)); alpha = A.corpseAlpha(p); }
    return alpha;
  };
})();
