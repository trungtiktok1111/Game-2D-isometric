(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const R = G.Render = {};
  const { TILE_W, TILE_H } = G.Const;
  const clamp = U.clamp;
  const strHash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const maxHpOf = e => typeof e.maxHp === 'function' ? e.maxHp() : e.maxHp;

  R.depth = e => e.pos.x + e.pos.y;

  R.nameplate = function (e) {
    const mx = maxHpOf(e) || 1, hpRatio = clamp(e.hp / mx, 0, 1);
    let color = '#7be07b', title = '';
    if (e.isPlayer) { color = '#d98bff'; title = (G.Guild.titleFor(e) || 'Tự Do'); }
    else if (e.isMonster) { color = e.isBoss ? '#ff6a5a' : '#e8e8e8'; title = e.isBoss ? 'Thủ Lĩnh' : 'Quái'; }
    else if (e.isNpc) { color = '#ffd24a'; title = 'NPC'; }
    else {
      title = G.Guild.titleFor(e) || (e.faction === 'Kim' ? 'Kim Quốc' : 'Tống Quốc');
      if (G.PvP.state && G.PvP.state.active && e.faction !== G.PvP.state.playerFaction) color = '#ff5a4a';
    }
    return { text: e.name, sub: e.isNpc ? title : `${title}/Lv:${e.level}`, color, hpRatio };
  };

  // ---------- effects ----------
  let fx = [];
  R.clearFx = () => { fx = []; };
  R.fxCount = () => fx.length;
  R.floatText = (tx, ty, text, color, big) => { fx.push({ type: 'text', tx, ty, text, color, age: 0, life: 1, big }); };
  R.addFx = (type, tx, ty, o) => { fx.push(Object.assign({ type, tx, ty, age: 0, life: 0.7, color: '#fff' }, o || {})); };
  R.stepFx = dt => { for (const f of fx) f.age += dt; fx = fx.filter(f => f.age < f.life); };
  let petals = [];
  const T0 = () => (typeof performance !== 'undefined' ? performance.now() / 1000 : 0);

  R.drawFx = function (ctx, cam, dt) {
    R.stepFx(dt);
    for (const f of fx) {
      const p = G.Map.toScreen(f.tx, f.ty, cam), k = f.age / f.life;
      ctx.save(); ctx.globalAlpha = clamp(1 - k * k, 0, 1);
      if (f.type === 'text') {
        ctx.font = (f.big ? 'bold 22px' : 'bold 15px') + ' Tahoma, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)';
        const y = p.y - 36 - k * 34; ctx.strokeText(f.text, p.x, y); ctx.fillStyle = f.color; ctx.fillText(f.text, p.x, y);
      } else if (f.type === 'ring') {
        ctx.strokeStyle = f.color; ctx.lineWidth = 3 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, (f.r || 40) * (0.3 + k), (f.r || 40) * (0.3 + k) * 0.5, 0, 0, 7); ctx.stroke();
      } else if (f.type === 'pillar') {
        const g = ctx.createLinearGradient(0, p.y - 260, 0, p.y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, f.color); g.addColorStop(1, 'rgba(255,255,255,.9)');
        ctx.fillStyle = g; const w = (f.w || 26) * (1 - k * 0.5); ctx.fillRect(p.x - w / 2, p.y - 260, w, 260);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x - 3, p.y); for (let i = 0; i < 8; i++) ctx.lineTo(p.x + (i % 2 ? 6 : -6), p.y - i * 32); ctx.stroke();
      } else if (f.type === 'slash') {
        ctx.strokeStyle = f.color; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.arc(p.x, p.y - 18, 22 + k * 10, -2.3 + k * 1.4, -0.6 + k * 1.4); ctx.stroke();
      } else if (f.type === 'burst') {
        ctx.fillStyle = f.color;
        for (let i = 0; i < 10; i++) { const a = i * 0.628 + (f.seed || 0), d = 8 + k * 38; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * d, p.y - 16 + Math.sin(a) * d * 0.6, 3 * (1 - k) + 1, 0, 7); ctx.fill(); }
      } else if (f.type === 'orbs') {
        for (let i = 0; i < 5; i++) { const a = i * 1.256 + f.age * 6, r = 26; ctx.fillStyle = f.color; ctx.shadowColor = f.color; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y - 18 + Math.sin(a) * r * 0.5, 4, 0, 7); ctx.fill(); }
      }
      ctx.restore();
    }
  };
  R.drawPetals = function (ctx, w, h, dt, on) {
    if (!on) return;
    while (petals.length < 36) petals.push({ x: Math.random() * w, y: Math.random() * h, vx: -20 - Math.random() * 20, vy: 18 + Math.random() * 24, r: 2 + Math.random() * 2, a: Math.random() * 6 });
    ctx.fillStyle = 'rgba(255,190,205,.8)';
    for (const p of petals) {
      p.x += p.vx * dt + Math.sin(p.a += dt * 2) * 0.4; p.y += p.vy * dt;
      if (p.y > h + 8 || p.x < -8) { p.x = Math.random() * w + 40; p.y = -8; }
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.6, p.a, 0, 7); ctx.fill();
    }
  };

  // ---------- character drawing ----------
  const SKIN = ['#f1c9a0', '#e7b98a', '#d9a577'], HAIR = ['#1a1410', '#2b1b12', '#3a2a1c', '#555'];
  function aura(ctx, x, y, color, t) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 34); g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,200,0)');
    ctx.save(); ctx.globalAlpha = 0.45 + 0.15 * Math.sin(t * 4); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 34, 17, 0, 0, 7); ctx.fill(); ctx.restore();
  }
  function horse(ctx, t, moving, color) {
    const sw = moving ? Math.sin(t * 14) * 4 : 0;
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 3;
    for (const [lx, ph] of [[-11, 1], [-6, -1], [7, -1], [12, 1]]) { ctx.beginPath(); ctx.moveTo(lx, -12); ctx.lineTo(lx + sw * ph, 0); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, -14, 17, 7, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(11, -17); ctx.lineTo(19, -28); ctx.lineTo(25, -25); ctx.lineTo(21, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(21, -26, 2, 2);
    ctx.strokeStyle = '#2a1a10'; ctx.beginPath(); ctx.moveTo(-17, -16); ctx.quadraticCurveTo(-24, -10, -22, -2); ctx.stroke();
    ctx.fillStyle = '#a32'; ctx.fillRect(-5, -22, 10, 4);
  }
  function human(ctx, o, t) {
    const sw = o.moving ? Math.sin(t * 12 + o.seed) : 0, hy = o.mounted ? -10 : o.sit ? 8 : 0;
    ctx.save(); ctx.translate(0, hy);
    if (!o.mounted) { ctx.fillStyle = '#26211c'; ctx.fillRect(-4.5 + sw * 2, -10, 4, 10); ctx.fillRect(0.5 - sw * 2, -10, 4, 10); }
    ctx.fillStyle = o.robe; ctx.beginPath(); ctx.moveTo(-7, -25); ctx.lineTo(7, -25); ctx.lineTo(o.sit ? 12 : 9, -7 + (o.sit ? 6 : 0)); ctx.lineTo(o.sit ? -12 : -9, -7 + (o.sit ? 6 : 0)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = o.trim; ctx.fillRect(-7.5, -18, 15, 3); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-9, -9, 18, 2);
    ctx.fillStyle = o.skin; ctx.beginPath(); ctx.arc(0, -30, 5.6, 0, 7); ctx.fill();
    ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(0, -31.5, 5.8, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -37.5, 2.6, 0, 7); ctx.fill();
    if (o.hat === 1) { ctx.fillStyle = o.trim; ctx.fillRect(-5.8, -33, 11.6, 2); }
    if (o.hat === 2) { ctx.fillStyle = '#b8964a'; ctx.beginPath(); ctx.moveTo(-11, -33); ctx.lineTo(0, -43); ctx.lineTo(11, -33); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#222'; ctx.fillRect(1.5, -30, 1.5, 1.6);
    ctx.strokeStyle = o.robe; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    const swing = o.fight ? Math.sin(t * 22) * 7 : 0;
    ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(-9, -15 + sw * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(10, -17 + swing * 0.2); ctx.stroke();
    if (o.weapon !== 'none') {
      ctx.save(); ctx.translate(10, -17); ctx.rotate(o.fight ? -0.9 + Math.sin(t * 22) * 1.1 : -0.25);
      if (o.weapon === 'staff') { ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -26); ctx.stroke(); }
      else if (o.weapon === 'blade') { ctx.strokeStyle = '#d8dde4'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -12, 0, -22); ctx.stroke(); ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 5); ctx.stroke(); }
      else { ctx.strokeStyle = '#e6edf5'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke(); ctx.strokeStyle = '#c9a247'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(3, -2); ctx.stroke(); }
      ctx.restore();
    }
    ctx.restore();
  }
  const FAC = { Tong: ['#3b6fd4', '#e8c34a'], Kim: ['#b3382c', '#e8c34a'] };
  function personStyle(e) {
    const h = strHash(e.name || 'x');
    let robe, trim;
    if (e.isPlayer) { robe = '#ece4cc'; trim = '#c9a247'; }
    else if (e.isNpc) { robe = e.robe || '#2f7a58'; trim = '#e8c34a'; }
    else { const gc = e.guild ? G.Guild.colorFor(e) : null; robe = gc ? gc : FAC[e.faction] ? FAC[e.faction][0] : '#667'; trim = FAC[e.faction] ? FAC[e.faction][1] : '#ddd'; }
    return { robe, trim, skin: SKIN[h % 3], hair: HAIR[(h >> 3) % 4], hat: (h >> 5) % 3, weapon: ['sword', 'blade', 'staff', 'sword'][(h >> 7) % 4], seed: (h % 100) / 10 };
  }

  const MON = {
    heo_trang: (c, t, m) => { c.fillStyle = '#f3c9cf'; c.beginPath(); c.ellipse(0, -9, 12, 8, 0, 0, 7); c.fill(); c.beginPath(); c.arc(11, -11, 6, 0, 7); c.fill(); c.fillStyle = '#e59aa6'; c.beginPath(); c.ellipse(16, -10, 3, 2.4, 0, 0, 7); c.fill(); c.fillRect(-8, -3, 3, 4); c.fillRect(-2, -3, 3, 4); c.fillRect(5, -3, 3, 4); c.fillStyle = '#222'; c.fillRect(11, -14, 1.6, 1.6); },
    soi_xam: (c, t) => { c.fillStyle = '#8a8f97'; c.beginPath(); c.ellipse(0, -11, 15, 7, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(11, -14); c.lineTo(20, -17); c.lineTo(19, -9); c.fill(); c.fillRect(-13, -6, 3, 6); c.fillRect(-5, -6, 3, 6); c.fillRect(6, -6, 3, 6); c.fillRect(11, -6, 3, 6); c.beginPath(); c.moveTo(-14, -13); c.quadraticCurveTo(-24, -14, -22, -6); c.lineTo(-15, -9); c.fill(); c.fillStyle = '#f2d34a'; c.fillRect(16, -15, 2, 2); c.fillStyle = '#6c7078'; c.beginPath(); c.moveTo(16, -17); c.lineTo(15, -23); c.lineTo(19, -18); c.fill(); },
    gau_meo: (c, t) => { c.fillStyle = '#b5532a'; c.beginPath(); c.ellipse(0, -10, 13, 9, 0, 0, 7); c.fill(); c.fillStyle = '#f6efe6'; c.beginPath(); c.arc(11, -14, 6.5, 0, 7); c.fill(); c.fillStyle = '#b5532a'; c.beginPath(); c.arc(8, -20, 2.6, 0, 7); c.arc(15, -20, 2.6, 0, 7); c.fill(); c.fillStyle = '#222'; c.fillRect(10, -15, 1.6, 1.6); c.fillRect(14, -15, 1.6, 1.6); c.strokeStyle = '#7a2f14'; c.lineWidth = 4; c.beginPath(); c.moveTo(-12, -10); c.quadraticCurveTo(-26, -14, -22, -3); c.stroke(); c.fillStyle = '#5a2a14'; c.fillRect(-7, -3, 4, 4); c.fillRect(4, -3, 4, 4); },
    ran_doc: (c, t) => { c.strokeStyle = '#3f9a4a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 12; i++) { const x = -16 + i * 3, y = -6 + Math.sin(i * 0.9 + t * 5) * 4; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#2d7a38'; c.beginPath(); c.arc(21, -10, 5, 0, 7); c.fill(); c.strokeStyle = '#e33'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(25, -10); c.lineTo(31, -11); c.stroke(); c.fillStyle = '#ff0'; c.fillRect(21, -12, 2, 2); },
    hac_ho: (c, t) => { c.fillStyle = '#e08a2a'; c.beginPath(); c.ellipse(0, -13, 17, 9, 0, 0, 7); c.fill(); c.beginPath(); c.arc(15, -17, 7, 0, 7); c.fill(); c.fillStyle = '#1a1a1a'; for (let i = -10; i <= 8; i += 6) c.fillRect(i, -20, 2.5, 9); c.fillRect(-16, -8, 4, 8); c.fillRect(-6, -8, 4, 8); c.fillRect(6, -8, 4, 8); c.fillRect(12, -8, 4, 8); c.fillStyle = '#fff'; c.fillRect(17, -19, 2, 2); c.strokeStyle = '#e08a2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-16, -15); c.quadraticCurveTo(-28, -22, -24, -8); c.stroke(); },
    moc_nhan: (c, t) => { c.fillStyle = '#9a6a3a'; c.fillRect(-7, -30, 14, 30); c.fillStyle = '#7a4f28'; c.fillRect(-16, -24, 32, 4); c.fillStyle = '#c33'; c.beginPath(); c.arc(0, -18, 5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -18, 2.5, 0, 7); c.fill(); c.fillStyle = '#6a4222'; c.fillRect(-9, -3, 18, 3); },
  };
  function drawMonster(ctx, m, t) {
    const fn = MON[m.def.id];
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 5, 0, 0, 7); ctx.fill();
    if (m.def.id === 'son_tac') { human(ctx, { robe: '#5b2a2a', trim: '#e33', skin: SKIN[1], hair: '#111', hat: 1, weapon: 'blade', seed: 2, moving: m.state === 'chase', fight: m.state === 'attack' }, t); return; }
    if (m.isBoss) { human(ctx, { robe: '#3a1020', trim: '#ff6a2a', skin: '#b0836a', hair: '#000', hat: 2, weapon: 'blade', seed: 1, moving: m.state === 'chase', fight: m.state === 'attack' }, t); ctx.fillStyle = '#ff6a2a'; ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(-9, -46); ctx.lineTo(-3, -40); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, -38); ctx.lineTo(9, -46); ctx.lineTo(3, -40); ctx.fill(); return; }
    (fn || MON.heo_trang)(ctx, t, m);
  }

  R.drawEntity = function (ctx, e, cam, o) {
    o = o || {}; const t = T0(), p = G.Map.toScreen(e.pos.x, e.pos.y, cam);
    if (p.x < -80 || p.y < -120 || p.x > cam.w + 80 || p.y > cam.h + 80) return;
    if (e.isMonster && e.state === 'dead') return;
    const moving = e.path && e.path.length > 0, face = (Math.cos(e.facing || 0) - Math.sin(e.facing || 0)) >= 0 ? 1 : -1;
    const sc = e.isBoss ? 2.2 : (e.isMonster ? 1 : 1);
    ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y + 2));
    if (e.isPlayer || o.aura) aura(ctx, 0, 0, e.isPlayer ? 'rgba(255,230,120,.8)' : 'rgba(150,220,255,.7)', t);
    if (e.isBoss) aura(ctx, 0, 0, 'rgba(255,60,40,.7)', t);
    ctx.scale(face * sc, sc);
    if (e.isMonster) { if (e.state === 'attack') ctx.translate(Math.sin(t * 18) * 3, 0); drawMonster(ctx, e, t); }
    else {
      const st = personStyle(e);
      if (e.mounted) horse(ctx, t, moving, (strHash(e.name) % 2) ? '#7a4a28' : '#d8d2c4');
      human(ctx, Object.assign(st, { moving, mounted: e.mounted, sit: e.state === 'sit' && !moving, fight: e.state === 'fight' || o.fight }), t);
    }
    ctx.restore();
    // overhead
    const top = e.isBoss ? 118 : (e.mounted ? 52 : 46);
    const np = R.nameplate(e);
    ctx.save(); ctx.translate(p.x, p.y - top); ctx.textAlign = 'center'; ctx.font = '11px Tahoma, "Segoe UI", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.lineJoin = 'round';
    if (e.isNpc) { const b = Math.sin(t * 3) * 3; ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(0, -22 + b); ctx.lineTo(6, -16 + b); ctx.lineTo(0, -10 + b); ctx.lineTo(-6, -16 + b); ctx.closePath(); ctx.fill(); }
    else if (e.isBot && G.PvP.state && G.PvP.state.active) { ctx.fillStyle = FAC[e.faction][0]; ctx.fillRect(-1, -22, 1.5, 14); ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(10, -19); ctx.lineTo(0, -15); ctx.fill(); }
    ctx.strokeText(np.sub, 0, -4); ctx.fillStyle = np.color; ctx.fillText(np.sub, 0, -4);
    if (!e.isNpc) { ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(-22, 0, 44, 4); ctx.fillStyle = np.color === '#ff5a4a' || e.isBoss ? '#e04a3a' : '#3fd04a'; ctx.fillRect(-21, 1, 42 * np.hpRatio, 2); }
    ctx.fillStyle = e.isPlayer ? '#ffb347' : (e.isNpc ? '#ffd24a' : '#f0a860'); ctx.strokeText(np.text, 0, 16); ctx.fillText(np.text, 0, 16);
    ctx.restore();
  };

  R.drawDrop = function (ctx, d, cam) {
    const p = G.Map.toScreen(d.tile.x, d.tile.y, cam), t = T0(), b = Math.sin(t * 4 + d.tile.x) * 3, it = G.Data.Items[d.item];
    ctx.save(); ctx.fillStyle = 'rgba(255,220,80,.35)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 12, 6, 0, 0, 7); ctx.fill();
    ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(it ? it.icon : '📦', p.x, p.y + 2);
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 28 + b); ctx.lineTo(p.x + 5, p.y - 22 + b); ctx.lineTo(p.x, p.y - 16 + b); ctx.lineTo(p.x - 5, p.y - 22 + b); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  R.drawPortal = function (ctx, pt, cam, name) {
    const p = G.Map.toScreen(pt.x, pt.y, cam), t = T0();
    ctx.save(); ctx.translate(p.x, p.y);
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(${120 + i * 40},${170 + i * 30},255,${0.8 - i * 0.2})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -6, 24 - i * 6, 12 - i * 3, 0, t * (2 + i) , t * (2 + i) + 4.2); ctx.stroke(); }
    ctx.font = '11px Tahoma, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText('» ' + name, 0, -34); ctx.fillStyle = '#9fd0ff'; ctx.fillText('» ' + name, 0, -34);
    ctx.restore();
  };
  R.drawBanner = function (ctx, b, cam) {
    const p = G.Map.toScreen(b.x, b.y, cam), col = FAC[b.faction][0], t = T0();
    ctx.save(); ctx.translate(p.x, p.y); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-2, -86, 4, 86);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(2, -84); ctx.lineTo(40 + Math.sin(t * 3) * 3, -80); ctx.lineTo(38, -48 + Math.sin(t * 3 + 1) * 3); ctx.lineTo(2, -50); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8c34a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = 'bold 22px serif'; ctx.textAlign = 'center'; ctx.fillText(b.faction === 'Tong' ? '宋' : '金', 21, -58);
    ctx.restore();
  };
})();
