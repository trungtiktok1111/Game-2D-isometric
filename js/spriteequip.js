(function () {
  // Trang bị vẽ chồng lên nhân vật sprite: vũ khí cầm tay (vung theo đòn đánh), mũ, vai giáp, ngọc bội.
  // Sprite gốc tay không và mặc đồ cố định, nên trang bị là lớp phụ gắn theo mốc cơ thể (tọa độ px, gốc = bàn chân).
  const G = globalThis.Game, EQ = G.SpriteEquip = {}, TAU = Math.PI * 2;
  // tay cầm vũ khí [x, y, sau thân?] theo 8 hướng Anim.dirOf (E,SE,S,SW,W,NW,N,NE): tay phải của nhân vật
  const HAND = [[2, -15, 0], [-7, -15, 0], [-11, -15, 0], [-10, -15, 1], [-2, -15, 1], [7, -16, 1], [11, -15, 1], [8, -15, 0]];
  const SHOULDER = [[0], [-7, 6], [-9, 9], [-7, 7], [0], [-7, 6], [-9, 9], [-7, 7]];
  const HEAD = { y: -39 };
  const ease = x => 1 - (1 - x) * (1 - x), lerp = (a, b, k) => a + (b - a) * k;
  const REST = { sword: 0.42, blade: 0.38, staff: 0.1 }, SWING = { sword: 1, blade: 1, staff: 0.45 };
  EQ.weaponAngle = function (type, dir, st) {
    const side = HAND[dir][0] >= 0 ? 1 : -1, rest = side * (REST[type] || 0.3);
    if (!st || (st.name !== 'attack' && st.name !== 'cast')) return rest;
    const p = Math.min(1, Math.max(0, st.p || 0));
    const sw = p < 0.15 ? -p / 0.15 * 0.8 : p < 0.6 ? lerp(-0.8, 2.2, ease((p - 0.15) / 0.45)) : lerp(2.2, 0, ease((p - 0.6) / 0.4));
    return rest + side * sw * (SWING[type] || 1);
  };
  EQ.plan = function (look, dir, st) {
    const out = { back: [], front: [] }; if (!look) return out;
    const type = look.weapon, h = HAND[dir];
    if (type === 'sword' || type === 'blade' || type === 'staff') (h[2] ? out.back : out.front).push({ kind: 'weapon', type, x: h[0], y: h[1], angle: EQ.weaponAngle(type, dir, st), glow: look.glow || null });
    if (look.hat) out.front.push({ kind: 'helmet', style: look.hat === 3 ? 'iron' : 'cloth', x: dir === 0 ? 1.5 : dir === 4 ? -1.5 : 0, y: HEAD.y });
    if (look.shoulder) for (const x of SHOULDER[dir]) out.front.push({ kind: 'pauldron', x, y: -23 });
    if (look.necklace && dir >= 1 && dir <= 3) out.front.push({ kind: 'pendant', x: 0, y: -21 });
    if (look.sashOn) out.front.push({ kind: 'sash', x: 0, y: -13, robe: look.robe, trim: look.trim, side: dir === 0 || dir === 4 });
    if (look.bootsOn) { const side = dir === 0 || dir === 4, dx = side ? 3 : 4.5; for (const sx of [-1, 1]) out.front.push({ kind: 'boot', x: sx * dx + (dir === 0 ? 1 : dir === 4 ? -1 : 0), y: -1.5, color: look.boots || '#26211c', side }); }
    (look.rings || []).slice(0, 2).forEach((color, i) => { const m = i ? -1 : 1; out.front.push({ kind: 'ring', x: m * h[0] - (i ? 0 : 0), y: h[1] + 1.5, color }); });
    return out;
  };
  function weapon(ctx, w, t) {
    ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.angle); ctx.scale(0.85, 0.85); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (w.type === 'staff') {
      ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -30); ctx.stroke();
      ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-0.6, 22); ctx.lineTo(-0.6, -30); ctx.stroke();
      ctx.fillStyle = '#c9a247'; ctx.fillRect(-2.4, -31, 4.8, 2.6); ctx.fillRect(-2.4, 20, 4.8, 2.6);
    } else {
      ctx.fillStyle = '#3a2418'; ctx.fillRect(-1.3, -1, 2.6, 6); ctx.fillStyle = '#c9a247'; ctx.fillRect(-4, -2.6, 8, 2.2);
      if (w.glow) { ctx.strokeStyle = w.glow; ctx.globalAlpha = 0.45; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -22); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.fillStyle = '#e8eef6'; ctx.strokeStyle = w.glow || '#7a8794'; ctx.lineWidth = 1;
      ctx.beginPath();
      if (w.type === 'blade') { ctx.moveTo(-2.2, -3); ctx.quadraticCurveTo(-3.6, -14, 1.5, -23); ctx.quadraticCurveTo(4.2, -13, 2.4, -3); }
      else { ctx.moveTo(-1.9, -3); ctx.lineTo(-1.4, -21); ctx.lineTo(0, -25); ctx.lineTo(1.4, -21); ctx.lineTo(1.9, -3); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (w.glow) { ctx.fillStyle = w.glow; for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(Math.cos(a) * 5, -14 + Math.sin(a * 1.3) * 9, 1.1, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.restore();
  }
  function helmet(ctx, h) {
    ctx.save(); ctx.translate(h.x, h.y); ctx.scale(0.88, 0.88); ctx.lineJoin = 'round';
    if (h.style === 'iron') {
      ctx.fillStyle = '#9aa4b2'; ctx.strokeStyle = '#444c5a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 11.5, Math.PI, TAU); ctx.lineTo(11.5, -1); ctx.lineTo(-11.5, -1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d6dde6'; ctx.beginPath(); ctx.ellipse(-3.5, -7, 3.6, 1.6, -0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c9a247'; ctx.fillRect(-11.5, -2, 23, 2.4);
      ctx.fillStyle = '#444c5a'; ctx.beginPath(); ctx.moveTo(-1.6, -11.2); ctx.lineTo(0, -17); ctx.lineTo(1.6, -11.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c93a2a'; ctx.beginPath(); ctx.ellipse(0, -17.5, 2.2, 3.4, 0.5, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#3d4d72'; ctx.strokeStyle = '#222c46'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, -2.5, 11, 8, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9a247'; ctx.fillRect(-11, -3, 22, 1.8);
      ctx.strokeStyle = '#3d4d72'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, -3); ctx.quadraticCurveTo(14, 2, 12, 9); ctx.stroke();
    }
    ctx.restore();
  }
  function pauldron(ctx, p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.fillStyle = '#d8b04a'; ctx.strokeStyle = '#7a5a18'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 2.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.ellipse(-1.1, -0.9, 1.9, 0.9, -0.3, 0, TAU); ctx.fill(); ctx.restore();
  }
  function pendant(ctx, p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(0.8, 0.8); ctx.strokeStyle = '#c9a247'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-5, -4); ctx.quadraticCurveTo(0, 3, 5, -4); ctx.stroke();
    ctx.fillStyle = '#3fbf8a'; ctx.beginPath(); ctx.arc(0, 1.2, 2.2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c9a247'; ctx.stroke(); ctx.restore();
  }
  function sash(ctx, p) {
    const w = p.side ? 5.5 : 8.5; ctx.save(); ctx.translate(p.x, p.y); ctx.lineCap = 'round';
    ctx.strokeStyle = p.trim || '#c9a247'; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(-w, -0.4); ctx.quadraticCurveTo(0, 2.6, w, -0.4); ctx.stroke();
    ctx.strokeStyle = p.robe || '#667'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(-w, -0.4); ctx.quadraticCurveTo(0, 2.6, w, -0.4); ctx.stroke(); ctx.restore();
  }
  function boot(ctx, b) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.fillStyle = b.color; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(0, 0, b.side ? 4.6 : 3.4, 2.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(-0.8, -0.9, 1.6, 0.8, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  function ring(ctx, r) {
    ctx.save(); ctx.translate(r.x, r.y); ctx.strokeStyle = r.color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9; ctx.fillRect(-0.5, -2.2, 1, 1); ctx.restore();
  }
  EQ.draw = function (ctx, look, dir, st, t, layer) {
    for (const part of EQ.plan(look, dir, st)[layer === 'back' ? 'back' : 'front']) {
      if (part.kind === 'weapon') weapon(ctx, part, t); else if (part.kind === 'helmet') helmet(ctx, part); else if (part.kind === 'pauldron') pauldron(ctx, part); else if (part.kind === 'pendant') pendant(ctx, part); else if (part.kind === 'sash') sash(ctx, part); else if (part.kind === 'boot') boot(ctx, part); else if (part.kind === 'ring') ring(ctx, part);
    }
  };
})();
