(function () {
  // Vẽ người (8 hướng, nhiều tư thế) và biến dạng thân quái theo tư thế. Gốc toạ độ = chân nhân vật.
  const G = globalThis.Game, F = G.Figure = {}, A = G.Anim, U = G.Util;
  const lerp = (a, b, k) => a + (b - a) * k, cl = U.clamp, ease = k => k * k * (3 - 2 * k), TAU = Math.PI * 2;
  const OUT = 'rgba(20,12,6,.55)';

  function params(pose, t) {
    const P = { bob: 0, legA: 0, aaNear: 0.25, aaFar: -0.25, squash: 1, tilt: 0, weaponTh: 0.2, trail: 0, glowHands: false, lunge: 0, raise: 0 };
    const p = pose.p || 0;
    if (pose.name === 'walk') { const ph = t * 11; P.legA = Math.sin(ph); P.bob = -Math.abs(Math.cos(ph)) * 1.8; P.aaNear = 0.25 - Math.sin(ph) * 0.5; P.aaFar = -0.25 + Math.sin(ph) * 0.5; P.weaponTh = 0.2 + Math.sin(ph) * 0.12; }
    else if (pose.name === 'idle') { P.bob = Math.sin(t * 2) * 0.5; P.squash = 1 + Math.sin(t * 2) * 0.012; P.aaNear = 0.25 + Math.sin(t * 2) * 0.04; }
    else if (pose.name === 'attack') {
      const aaAt = q => q < 0.3 ? lerp(0.25, 3.6, ease(q / 0.3)) : q < 0.6 ? lerp(3.6, 1.3, ease((q - 0.3) / 0.3)) : lerp(1.3, 0.25, ease((q - 0.6) / 0.4));
      const aa = aaAt(p), k = p < 0.3 ? p / 0.3 : p > 0.6 ? (1 - p) / 0.4 : 1;
      P.aaNear = aa; P.aaFar = -0.7 * k; P.weaponTh = lerp(0.2, Math.PI - aa, k); P.aaPrev = aaAt(Math.max(0, p - 0.14));
      P.trail = p > 0.3 && p < 0.68 ? 1 - Math.abs(p - 0.45) / 0.23 : 0;
      const s = Math.sin(cl((p - 0.2) / 0.45, 0, 1) * Math.PI); P.lunge = s * 5; P.tilt = 0.1 * s;
    } else if (pose.name === 'cast') {
      const r = p < 0.4 ? Math.sin(p / 0.4 * Math.PI / 2) : p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1;
      P.aaNear = lerp(0.25, 2.7, r); P.aaFar = -lerp(0.25, 2.7, r); P.glowHands = r > 0.5; P.bob = -2 * r; P.raise = r;
    } else if (pose.name === 'hit') { const k = 1 - p; P.tilt = -0.2 * k; P.squash = 1 - 0.06 * k; P.aaNear = 0.25 + 1.0 * k; P.aaFar = -0.25 - 1.0 * k; }
    return P;
  }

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
    ctx.save(); ctx.translate(0, P.bob + (mnt ? -10 : sit ? 8 : 0));
    if (P.tilt) ctx.rotate(P.tilt); if (P.squash !== 1) ctx.scale(1, P.squash);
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
