(function () {
  // Trang bị vẽ chồng lên nhân vật sprite: CHỈ vũ khí cầm tay (vung theo đòn đánh). Sprite gốc đã có sẵn trang phục đẹp nên mũ/vai/giày/nhẫn
  // KHÔNG vẽ đè nữa (trông rời rạc, che mặt); các món đó vẫn tính chỉ số, chỉ không hiện trên người. Gốc tọa độ = bàn chân.
  const G = globalThis.Game, EQ = G.SpriteEquip = {}, TAU = Math.PI * 2;
  // tay cầm vũ khí [x, y, sau thân?] theo 8 hướng Anim.dirOf (E,SE,S,SW,W,NW,N,NE): tay phải của nhân vật
  const HAND = [[2, -15, 0], [-7, -15, 0], [-11, -15, 0], [-10, -15, 1], [-2, -15, 1], [7, -16, 1], [11, -15, 1], [8, -15, 0]];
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
  EQ.draw = function (ctx, look, dir, st, t, layer) {
    for (const part of EQ.plan(look, dir, st)[layer === 'back' ? 'back' : 'front']) {
      if (part.kind === 'weapon') weapon(ctx, part, t);
    }
  };
})();
