(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const R = G.Render = {};
  const Anim = G.Anim, Figure = G.Figure;
  const { TILE_W, TILE_H } = G.Const;
  const clamp = U.clamp;
  const maxHpOf = e => typeof e.maxHp === 'function' ? e.maxHp() : e.maxHp;

  R.depth = e => e.pos.x + e.pos.y;

  R.nameplate = function (e) {
    const mx = maxHpOf(e) || 1, hpRatio = clamp(e.hp / mx, 0, 1);
    let color = '#7be07b', title = '';
    if (e.isPlayer) { color = '#d98bff'; title = (G.Guild.titleFor(e) || 'Tự Do'); }
    else if (e.isMonster) { const K = e.tier && G.MobTier && G.MobTier.TIERS[e.tier]; color = e.isBoss ? '#ff6a5a' : K ? K.color : '#e8e8e8'; title = e.isBoss ? 'Thủ Lĩnh' : K ? K.title : 'Quái'; }   // quái đặt từ kho: thường trắng, Boss xanh lục, Boss thế giới vàng kim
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
  const FAC = { Tong: ['#3b6fd4', '#e8c34a'], Kim: ['#b3382c', '#e8c34a'] };
  const BOSSLOOK = { robe: '#3a1020', trim: '#ff6a2a', skin: '#b0836a', hair: '#000', hat: 2, hairStyle: 2, weapon: 'blade', glow: '#ff6a2a', boots: '#1a0a0a', shoulder: true, necklace: false, seed: 1 };
  const BANDIT = { robe: '#5b2a2a', trim: '#e33', skin: SKIN[1], hair: '#111', hat: 1, hairStyle: 2, weapon: 'blade', glow: null, boots: '#26211c', shoulder: false, necklace: false, seed: 2 };
  const ASSASSIN = { robe: '#1d2230', trim: '#7a8aa8', skin: SKIN[0], hair: '#111', hat: 1, hairStyle: 1, weapon: 'sword', glow: '#9fb4ff', boots: '#101218', shoulder: false, necklace: false, seed: 3 };
  const NOMAD = { robe: '#8a6a3a', trim: '#e8d08a', skin: SKIN[1], hair: '#2a1a0a', hat: 1, hairStyle: 1, weapon: 'blade', glow: null, boots: '#3a2a18', shoulder: false, necklace: false, seed: 6 };
  const DEMON = { robe: '#3a0e0e', trim: '#ff5a1a', skin: '#8a4a3a', hair: '#1a0a0a', hat: 3, hairStyle: 2, weapon: 'blade', glow: '#ff5a1a', boots: '#1a0808', shoulder: true, necklace: false, seed: 7 };
  R.HUMAN_MONSTERS = { son_tac: BANDIT, thich_khach: ASSASSIN, sa_tac: NOMAD, ma_tuong: DEMON };
  R.BOSSLOOKS = { hac_phong: BOSSLOOK,
    thanh_thanh: { robe: '#1f3a5a', trim: '#e8e8f0', skin: '#e7b98a', hair: '#1a1410', hat: 3, hairStyle: 1, weapon: 'sword', glow: '#e8e8f0', boots: '#10202e', shoulder: true, necklace: true, seed: 4 },
    tuyet_son: { robe: '#d8e8f4', trim: '#5ab4ff', skin: '#b8d0e0', hair: '#f4f8ff', hat: 2, hairStyle: 2, weapon: 'staff', glow: '#5ab4ff', boots: '#40607a', shoulder: true, necklace: true, seed: 5 },
    sa_vuong: { robe: '#7a5a1a', trim: '#ffd24a', skin: '#b8885a', hair: '#1a1008', hat: 3, hairStyle: 1, weapon: 'blade', glow: '#ffd24a', boots: '#3a2810', shoulder: true, necklace: true, seed: 8 },
    long_de: { robe: '#4a0808', trim: '#ff8a1a', skin: '#a0604a', hair: '#ff6a1a', hat: 3, hairStyle: 2, weapon: 'sword', glow: '#ff8a1a', boots: '#200404', shoulder: true, necklace: true, seed: 9 } };
  const flashCv = typeof document !== 'undefined' ? document.createElement('canvas') : null; // nháy trắng khi trúng đòn
  function drawMonster(ctx, m, st, V, dir, t) {
    if (G.AnimalSprites && G.AnimalSprites.has(m.def.id)) {
      // Atlas có đủ 8 hướng: bỏ phép lật chỉ dùng cho hình vẽ procedural.
      ctx.save(); ctx.scale(V.flip, 1);
      const painted = G.AnimalSprites.drawPose(ctx, m.def.id, dir, st, t,
        (Anim.strHash(m.name || m.def.id) % 13) / 13);
      ctx.restore();
      if (painted) return;
    }
    const look = m.isBoss ? (R.BOSSLOOKS[m.def.id] || BOSSLOOK) : R.HUMAN_MONSTERS[m.def.id] || m.def.look;   // def.look: Boss thế giới (js/mobtier.js)
    if (look) {
      Figure.human(ctx, look, V, st.name === 'die' ? { name: 'idle', p: 0 } : st, t);
      if (m.isBoss || m.isWorldBoss) { ctx.fillStyle = look.glow || '#ff6a2a'; ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(-9, -46); ctx.lineTo(-3, -40); ctx.lineTo(0, -48); ctx.lineTo(3, -40); ctx.lineTo(9, -46); ctx.lineTo(6, -38); ctx.closePath(); ctx.fill(); }
      return;
    }
    Figure.beast(ctx, m.def.id, V, st, t);
  }
  function drawPet(ctx, e, cam) {
    const t = T0(), p = G.Map.toScreen(e.pos.x, e.pos.y, cam);
    if (p.x < -60 || p.y < -80 || p.x > cam.w + 60 || p.y > cam.h + 60) return;
    const dir = Anim.dirOf(e.facing), V = Anim.view(dir);
    ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y + 2));
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 3.5, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.scale(V.flip * 0.62, 0.62); Figure.beast(ctx, e.def.species, V, { name: e.moving ? 'walk' : 'idle', p: 0 }, t); ctx.restore();
    ctx.textAlign = 'center'; ctx.font = '10px Tahoma, "Segoe UI", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.lineJoin = 'round';
    const txt = `${e.name} Lv${e.level}`; ctx.strokeText(txt, 0, -30); ctx.fillStyle = '#9fe8ff'; ctx.fillText(txt, 0, -30);
    ctx.restore();
  }
  // Độ cao của khối bảng tên (tính từ chân): tên nằm HẲN TRÊN ĐẦU, không che nhân vật. Khối cao ~20 px tính xuống từ mốc này, nên mốc = chiều cao thân + 24.
  R.nameTop = function (e, sprite) {
    if (e.isBoss) return 200;
    if (e.isWorldBoss) return 132;   // Boss thế giới: hình người phóng to, tên ngay trên đầu
    if (e.isMonster) { const h = G.AnimalSprites && G.AnimalSprites.has(e.def.id) ? 92 : ((R.HUMAN_MONSTERS && R.HUMAN_MONSTERS[e.def.id]) || e.def.look ? 96 : 70), k = e.tier && G.MobTier ? G.MobTier.TIERS[e.tier].scale : 1; return Math.round((h - 24) * k + 24); }   // Boss / Boss thế giới to hơn: tên nâng theo
    if (e.isNpc) return sprite ? 100 : 82;
    return sprite ? (e.mounted ? 106 : 100) : (e.mounted ? 105 : 82);
  };
  const chestArt = new Image(); chestArt.src = 'assets/environment/painted_chest.webp';
  // Rương Chứa Đồ: dùng ảnh vẽ tay; hình cũ chỉ hiện khi ảnh chưa tải xong.
  function drawChest(c, t) {
    if (chestArt.complete && chestArt.naturalWidth) {
      c.drawImage(chestArt, -35, -47, 70, 47); return;
    }
    c.fillStyle = '#6b3f1e'; c.fillRect(-17, -26, 34, 24); c.fillStyle = '#8a5428'; c.fillRect(-17, -36, 34, 12); c.fillStyle = '#4a2a12'; c.fillRect(-17, -26, 34, 2);
    c.fillStyle = '#c8943a'; for (const x of [-17, 12]) { c.fillRect(x, -36, 5, 34); } c.fillRect(-17, -37, 34, 2);
    c.fillStyle = '#ffd24a'; c.fillRect(-4, -30, 8, 8); c.fillStyle = '#4a2a12'; c.fillRect(-1, -27, 2, 4);
    const g = 0.5 + 0.5 * Math.sin(t * 3); c.fillStyle = `rgba(255,230,140,${0.25 + 0.25 * g})`; c.beginPath(); c.ellipse(0, -20, 26, 14, 0, 0, 7); c.fill();
  }
  R.drawEntity = function (ctx, e, cam, o) {
    if (e.isPet) return drawPet(ctx, e, cam);
    o = o || {}; const t = T0(), p = G.Map.toScreen(e.pos.x, e.pos.y, cam), cur = G.Map.current; if (cur && cur.decks) p.y -= G.Map.deckLift(cur, e.pos.x, e.pos.y);   // đứng trên cầu vòm: nâng theo mặt cầu
    if (p.x < -80 || p.y < -120 || p.x > cam.w + 80 || p.y > cam.h + 80) return;
    const st = Anim.state(e); if (st.gone) return;
    // NPC cố định trong thành nhìn về phía camera (khung S), để người chơi thấy mặt.
    // Người chơi, bot, quái và thú cưỡi vẫn dùng hướng di chuyển thật.
    const dir = e.isNpc ? 2 : Anim.dirOf(e.facing), V = Anim.view(dir), off = Anim.offset(e);
    const skin = G.Sprites.skinFor(e), sprite = skin && (G.Sprites.ready(skin) || (G.Sprites.load(skin), false)) ? skin : null;
    const sc = e.isBoss ? 2.2 : e.tier && G.MobTier ? G.MobTier.TIERS[e.tier].scale : 1, look = e.isMonster ? null : Anim.look(e), seed = (e.name ? Anim.strHash(e.name) % 7 : 0), lung = Anim.lunge(st), lv = Anim.dirVec(dir);
    const body = c => {
      c.save(); c.translate(lv.x * lung, lv.y * lung * 0.5 - (e.leapH || 0)); c.scale(V.flip * sc, sc);
      const animalSkin = e.isMonster && G.AnimalSprites && G.AnimalSprites.has(e.def.id);
      const animalRun = animalSkin && st.name === 'walk';
      const alpha = st.name === 'die' ? Figure.bodyXform(c, st, dir, t, seed) : (e.isMonster && !animalRun && (animalSkin || !(e.isBoss || R.HUMAN_MONSTERS[e.def.id] || e.def.look)) ? Figure.bodyXform(c, st, dir, t, seed) : 1);
      if (alpha < 1) c.globalAlpha = alpha;
      if (e.isNpc && e.npcId === 'ruong_chua_do') drawChest(c, t);
      else if (e.isMonster) drawMonster(c, e, st, V, dir, t);
      else if (e.mounted && st.name !== 'die' && G.MountSprites) {
        c.scale(V.flip, 1); // Atlas có đủ 8 hướng, không lật ảnh ngựa/người.
        G.MountSprites.draw(c, e, skin, look, dir, st, t, V);
      }
      else if (e.isNpc && G.NpcSprites && G.NpcSprites.has(e.npcId)) {
        c.scale(V.flip, 1); // ảnh đã có tám hướng thật, không lật ngang
        if (!G.NpcSprites.draw(c, e.npcId, dir)) { c.scale(V.flip, 1); Figure.human(c, look, V, st, t); }
      }
      else if (sprite) { // nhân vật hoạt ảnh sprite 8 hướng: đã có đủ hướng nên huỷ phép lật của thân procedural
        c.scale(V.flip, 1); const ps = st.name === 'die' ? { name: 'idle', p: 0 } : st, sx = lv.x - lv.y;
        G.Sprites.draw(c, sprite, dir, G.Sprites.pose(ps, dir, t, sprite), { leanDir: sx < 0 ? -1 : 1 });   // tay không: vũ khí cầm tay sẽ làm lại sau
      }
      else Figure.human(c, Object.assign({}, look, { weapon: 'none', glow: null }), V, st.name === 'die' ? { name: 'idle', p: 0 } : st, t);   // tay không cho tới khi làm lại vũ khí cầm tay
      c.restore();
    };
    if (o.shadow) { const bx = Math.round(p.x + off.x), by = Math.round(p.y + 2 + off.y); ctx.save(); G.Map.shadowXform(ctx, bx, by); ctx.translate(bx, by); body(ctx); ctx.restore(); return; }   // lớp bóng: hình chính nhân vật xiên theo nắng
    ctx.save(); ctx.translate(Math.round(p.x + off.x), Math.round(p.y + 2 + off.y));
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(0, 0, (e.isBoss ? 22 : e.mounted ? 18 : 9) * (st.name === 'die' ? 1 - st.p * 0.5 : 1), (e.isBoss ? 8 : e.mounted ? 5 : 3.5), 0, 0, 7); ctx.fill();   // vệt tối sát chân (bóng chính do lớp bóng vẽ)
    if (st.name !== 'die') { if (e.isPlayer || o.aura) aura(ctx, 0, 0, e.isPlayer ? 'rgba(255,230,120,.8)' : 'rgba(150,220,255,.7)', t); if (e.isBoss) aura(ctx, 0, 0, 'rgba(255,60,40,.7)', t); }
    if (st.name === 'hit' && flashCv && st.p < 0.7) {
      flashCv.width = 220; flashCv.height = 260; const fc = flashCv.getContext('2d'); fc.setTransform(1, 0, 0, 1, 110, 200); body(fc);
      fc.globalCompositeOperation = 'source-atop'; fc.fillStyle = `rgba(255,255,255,${0.8 * (1 - st.p / 0.7)})`; fc.fillRect(-110, -200, 220, 260); ctx.drawImage(flashCv, -110, -200);
    } else body(ctx);
    ctx.restore();
    if (st.name === 'die' || o.noPlate) return;   // noPlate: hình quái trong kho tài nguyên (không tên)
    // Keep the scene readable in crowded towns and monster fields.
    // Distant actors still render; only their floating two-line labels disappear.
    const viewer = G.Main && G.Main.state && G.Main.state.player;
    if (viewer && e.isBot && Math.max(Math.abs(e.pos.x - viewer.pos.x), Math.abs(e.pos.y - viewer.pos.y)) > 5) return;   // quái luôn hiện tên (kể cả ở xa); đám đông người chơi xa thì ẩn bớt
    // overhead
    const top = R.nameTop(e, !!sprite);
    const np = R.nameplate(e);
    ctx.save(); ctx.translate(p.x, p.y - top); ctx.textAlign = 'center'; ctx.font = '11px Tahoma, "Segoe UI", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.lineJoin = 'round';
    if (e.isNpc) { const b = Math.sin(t * 3) * 3; ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(0, -22 + b); ctx.lineTo(6, -16 + b); ctx.lineTo(0, -10 + b); ctx.lineTo(-6, -16 + b); ctx.closePath(); ctx.fill(); }
    else if (e.isBot && G.PvP.state && G.PvP.state.active) { ctx.fillStyle = FAC[e.faction][0]; ctx.fillRect(-1, -22, 1.5, 14); ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(10, -19); ctx.lineTo(0, -15); ctx.fill(); }
    ctx.strokeText(np.sub, 0, -4); ctx.fillStyle = np.color; ctx.fillText(np.sub, 0, -4);
    if (!e.isNpc) { ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(-22, 0, 44, 4); ctx.fillStyle = np.color === '#ff5a4a' || e.isBoss ? '#e04a3a' : '#3fd04a'; ctx.fillRect(-21, 1, 42 * np.hpRatio, 2); }
    if (G.Status && (e.isMonster || e.isPlayer || e.remote) && G.Status.any(e)) { const L = G.Status.list(e); ctx.font = '12px sans-serif'; L.forEach((x, i) => ctx.fillText(x.icon, (i - (L.length - 1) / 2) * 14, -19)); ctx.font = '11px Tahoma, "Segoe UI", sans-serif'; }   // biểu tượng hiệu ứng trên đầu
    ctx.fillStyle = e.isPlayer ? '#ffb347' : (e.isNpc ? '#ffd24a' : '#f0a860'); ctx.strokeText(np.text, 0, 16); ctx.fillText(np.text, 0, 16);
    ctx.restore();
  };

  // Lớp bóng chung: vẽ đặc hình mọi vật (cảnh + nhân vật) xiên theo nắng vào một tấm riêng, tô một màu, rồi phủ lên nền một lần với độ mờ cố định:
  // bóng chồng nhau không đậm thêm, bóng nằm trên nền nhưng dưới mọi vật thể.
  let sbuf = null;
  R.SHADOW_ALPHA = 0.32;
  R.drawShadows = function (g, cam, list) {
    // lớp bóng vẽ ở nửa độ phân giải (bóng vốn mờ): ít điểm ảnh phải xóa, tô, dán mỗi khung hình
    if (typeof document === 'undefined' || !g.getTransform) return; const cv = g.canvas; if (!sbuf) sbuf = document.createElement('canvas');
    const SW = Math.ceil(cv.width / 2), SH = Math.ceil(cv.height / 2); if (sbuf.width !== SW || sbuf.height !== SH) { sbuf.width = SW; sbuf.height = SH; }
    const s = sbuf.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.globalAlpha = 1; s.clearRect(0, 0, SW, SH); s.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]).multiply(g.getTransform()));
    for (const e of list) { if (e.scenery) { if (G.Map.sceneryShadow && e.first !== false) G.Map.sceneryShadow(s, e.scenery, cam); } else if (!e.isPet) R.drawEntity(s, e, cam, { shadow: true }); }
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalAlpha = 1; s.globalCompositeOperation = 'source-in'; s.fillStyle = '#101608'; s.fillRect(0, 0, SW, SH); s.globalCompositeOperation = 'source-over';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = R.SHADOW_ALPHA; g.drawImage(sbuf, 0, 0, SW, SH, 0, 0, SW * 2, SH * 2); g.restore();
  };
  let dropStack = {};
  R.beginDrops = () => { dropStack = {}; };   // mỗi khung hình: đếm số món chồng cùng ô để xếp tên lên nhau
  R.drawDrop = function (ctx, d, cam) {
    const p = G.Map.toScreen(d.tile.x, d.tile.y, cam), t = T0(), b = Math.sin(t * 4 + d.tile.x) * 3, it = G.Data.Items[d.item];
    ctx.save(); ctx.fillStyle = 'rgba(255,220,80,.35)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 12, 6, 0, 0, 7); ctx.fill();
    if (!G.ArtIcons.draw(ctx, it, p.x, p.y - 4, 24)) {
      ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(it ? it.icon : '📦', p.x, p.y + 2);
    }
    const k = d.tile.x + ',' + d.tile.y, n = dropStack[k] = (dropStack[k] || 0) + 1, name = it ? it.name + (d.qty > 1 ? ' ×' + d.qty : '') : '?', GEAR = G.Data.GearTypes, y = p.y - 36 - (n - 1) * 13;
    ctx.font = 'bold 11px Tahoma, "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.strokeText(name, p.x, y);
    ctx.fillStyle = it && it.set ? '#ffa94d' : it && GEAR.includes(it.type) ? '#7fe3ff' : '#f4f1e0'; ctx.fillText(name, p.x, y);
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
    // tiến độ bị cướp (vòng đỏ) hoặc thời gian cờ đang "nguội" sau khi bị cướp
    if (b.progress > 0.01) { ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(-22, 8, 44, 6); ctx.fillStyle = '#ff5a3c'; ctx.fillRect(-21, 9, 42 * Math.min(1, b.progress), 4); }
    else if (b.cd > 0) { ctx.globalAlpha = 0.7; ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(-22, 8, 44, 6); ctx.fillStyle = '#8aa'; ctx.fillRect(-21, 9, 42 * Math.min(1, b.cd / 20), 4); ctx.globalAlpha = 1; }
    ctx.restore();
  };
})();

