(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const C = G.Combat = {};
  C.state = { auto: false, autoLoot: false, waypoints: [], wpIndex: 0, range: 500, retargetSec: 3, randomTarget: false, returnToTownOnDeath: false, target: null, atkCd: 0, retargetTimer: 0, deadWait: 0, repath: 0, lootWarn: 0, ignore: {}, skipJunk: false, autoDismantle: false, autoMerge: false, useSkills: true };
  const BEATS = { kim: 'moc', moc: 'tho', tho: 'thuy', thuy: 'hoa', hoa: 'kim' };
  C.elementMultiplier = (a, d) => !a || !d ? 1 : BEATS[a] === d ? 1.3 : BEATS[d] === a ? 0.7 : 1;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };

  function stats(e) {
    if (e.dmgMin !== undefined) return e;
    if (e.isPlayer) {
      const b = G.Inventory && G.Inventory.bonus ? G.Inventory.bonus(e) : {};
      const sb = G.Stats ? G.Stats.bonus(e) : { dmgPct: 0, acc: 0 }, base = { dmgMin: 3 + e.level * 2, dmgMax: 6 + e.level * 3 }, mul = (1 + sb.dmgPct + e.sectPassive().dmgPct + e.petBonus().dmgPct + (e.buffs || []).reduce((a, x) => a + (x.atk || 0), 0)) * G.Balance.sectMul(e.sect);
      return { dmgMin: Math.round((base.dmgMin + (b.dmgMin || 0)) * mul), dmgMax: Math.round((base.dmgMax + (b.dmgMax || 0)) * mul), accuracy: (b.accuracy || 0) + sb.acc, element: b.element || null, def: b.def || 0 };
    }
    if (e.def && e.def.dmg) return { dmgMin: Math.round(e.def.dmg * 0.8), dmgMax: Math.round(e.def.dmg * 1.2), element: e.element, accuracy: 0 };
    return { dmgMin: 2 + (e.level || 1) * 2, dmgMax: 5 + (e.level || 1) * 3, element: null, accuracy: 0 };
  }
  C.playerStats = stats;
  C.calcDamage = function (att, def, skill) {
    const s = stats(att);
    const gapAcc = att.isPlayer && def && def.level ? G.Balance.accGap(att.level - def.level) : 0, hit = U.rand() < U.clamp(0.75 + (s.accuracy || 0) + gapAcc, 0.3, 1);
    if (!hit) return { hit: false, crit: false, amount: 0 };
    const crit = U.rand() < 0.1 + (att.isPlayer && G.Stats ? G.Stats.bonus(att).crit : 0) + ((skill && skill.crit) || 0);
    const el = (skill && skill.element) || s.element || null;
    const basic = !skill && att.isPlayer && def && !def.isPlayer && def.level;   // đánh thường của người chơi vào quái
    const amount = Math.max(1, Math.round((basic ? Math.max(U.randInt(s.dmgMin, s.dmgMax), G.Balance.basicFloor(att.level)) : U.randInt(s.dmgMin, s.dmgMax)) * ((skill && skill.dmgMult) || 1) * C.elementMultiplier(el, def.element) * (crit ? 1.5 : 1) * (att.isPlayer && def.level ? G.Balance.dmgOutMult(att.level - def.level) : 1) * (G.Status && att.isPlayer ? G.Status.dmgTakenMul(def) : 1)));
    return { hit, crit, amount };
  };
  const rangeTiles = () => C.state.range / G.Const.TILE_W;
  C.pickTarget = function (player, monsters) {
    const ign = C.state.ignore || {};
    const inr = monsters.filter(m => m.state !== 'dead' && !ign[m.def && m.def.id] && dist(m.tile, player.tile) <= rangeTiles());
    if (!inr.length) return null;
    if (C.state.randomTarget) return U.pick(inr);
    return inr.reduce((a, b) => dist(a.tile, player.tile) <= dist(b.tile, player.tile) ? a : b);
  };

  // opt = { by, share }: đồng đội hạ quái (người chơi nhận `share` phần). Người chơi tự hạ thì được cộng thêm theo số đồng đội ở gần.
  C.killMonster = function (ctx, m, opt) {
    const def = m.def, p = ctx.player, by = opt && opt.by;
    if (m.isBoss) { if (C.state.target === m) C.state.target = null; G.Events.emit('monsterKilled', { monster: m, exp: 0 }); return; }
    const diff = p.level - def.level, mult = G.Balance.expMult(diff), share = by ? (opt.share || 0.5) : 1, pm = !by && G.Party ? G.Party.expMult(ctx) : 1;
    const exp = Math.round(def.exp * mult * share * pm), luong = Math.round(def.luong * share);
    p.gainExp(exp); G.Economy ? G.Economy.earn(p, 'luong', luong) : (p.wallet.luong += luong);
    for (const d of def.drops) if (U.rand() < d.rate) ctx.drops.push({ id: Math.random().toString(36).slice(2), item: d.item, qty: 1, tile: { x: m.tile.x + U.randInt(-1, 1), y: m.tile.y + U.randInt(-1, 1) }, ttl: 60 });
    say(by ? `${by} hạ ${def.name}: bạn được chia ${exp} EXP.` : `Bạn nhận được ${exp} điểm EXP.` + (pm > 1 ? ` (tổ đội +${Math.round((pm - 1) * 100)}%)` : ''), by ? '#7be0c8' : '#ff6a5a');
    if (C.state.target === m) C.state.target = null;
    G.Events.emit('monsterKilled', { monster: m, exp, by: by || null });
  };
  C.dealDamage = function (ctx, m, r, skill) {
    G.Events.emit('damage', { target: m, amount: r.amount, crit: r.crit, hit: r.hit, skill, source: ctx.player });
    if (m.isBot) { if (r.hit && G.PvP) G.PvP.applyHit(ctx.player, m, r.amount); return; } // bot địch trong chiến trường: tính điểm qua G.PvP
    if (r.hit) { if (G.Inventory && G.Inventory.wear) G.Inventory.wear(ctx.player); if (m.takeDamage(r.amount)) C.killMonster(ctx, m); }
  };
  // Phòng thủ giảm sát thương theo hiệu suất giảm dần: bằng 6 lần đòn đánh thì giảm một nửa, tối đa 80% (không bao giờ miễn nhiễm)
  C.MIT_K = 6;
  C.mitigation = (def, raw) => Math.min(0.8, Math.max(0, def) / (Math.max(0, def) + C.MIT_K * Math.max(1, raw)));
  C.damagePlayer = function (ctx, raw, element, mlevel, m) {   // mlevel: cấp quái đánh (quái cao cấp hơn đánh đau hơn, thấp cấp hơn đánh nhẹ hơn)
    const p = ctx.player, b = G.Inventory && G.Inventory.bonus ? G.Inventory.bonus(p) : {};
    const dodge = Math.min(0.5, (p.buffs || []).reduce((a, x) => a + (x.dodge || 0), 0)); if (dodge > 0 && U.rand() < dodge) { G.Events.emit('damage', { target: p, amount: 0, crit: false, hit: false }); return; }   // né tránh
    const hit = raw * C.elementMultiplier(element, null) * (mlevel ? G.Balance.dmgInMult(p.level - mlevel) : 1);
    const guard = Math.min(0.6, (p.buffs || []).reduce((a, x) => a + (x.def || 0), 0)), dmg = Math.max(1, Math.round(hit * (1 - C.mitigation(b.def || 0, hit)) * (1 - guard)));
    let left = dmg; if (p.shield > 0) { const soak = Math.min(p.shield, left); p.shield -= soak; left -= soak; }
    p.hp -= left; G.Events.emit('damage', { target: p, amount: dmg, crit: false, hit: true });
    if (p.hp <= 0) { C.onPlayerDeath(ctx); return; }
    if (m && G.Status) {
      const rf = Math.min(0.8, (p.buffs || []).reduce((a, x) => a + (x.reflect || 0), 0));   // phản sát thương
      if (rf > 0 && m.state !== 'dead') { const back = Math.max(1, Math.round(dmg * rf)); G.Events.emit('damage', { target: m, amount: back, crit: false, hit: true, skill: null, source: p }); if (m.takeDamage(back)) C.killMonster(ctx, m); }
      if (m.state !== 'dead') G.Status.onMonsterHit(p, m, dmg);   // đặc tính theo hệ của quái
    }
  };
  C.onPlayerDeath = function (ctx) {
    const p = ctx.player, s = C.state;
    p.exp = Math.max(0, p.exp - Math.floor(p.exp * 0.1));
    p.path = []; s.target = null; s.deadWait = 2; if (G.Status) G.Status.cleanse(p);
    const home = G.Travel ? G.Travel.lastTown(p) : 'duongchau';   // hồi sinh ở thành bạn đã gửi rương/giao dịch gần nhất
    if (ctx.changeMap) ctx.changeMap(home); else { G.Map.load(home); if (ctx.monsters) ctx.monsters.length = 0; }
    p.mapId = home; p.teleport(G.Data.Maps[home].spawn);
    p.hp = Math.round(p.maxHp() / 2); p.mp = Math.round(p.maxMp() / 2);
    say(`Bạn đã trọng thương, được đưa về ${G.Data.Maps[home].name}. Mất 10% kinh nghiệm.`, '#ff6a5a');
    G.Events.emit('playerDied', {});
  };
  C.updateMonsters = function (dt, ctx) {
    C.ctx = ctx;
    if (G.Map.current && G.Map.current.safe) return;
    const pt = ctx.player.tile, calm = G.Map.safeAt(pt);   // người chơi đứng trong khu an toàn: quái ngoài bãi không đánh, không đuổi
    for (const m of ctx.monsters.slice()) {
      if (m.state !== 'dead' && !m.poison && !m.isBoss && !(G.Status && G.Status.any(m)) && Math.max(Math.abs(m.tile.x - pt.x), Math.abs(m.tile.y - pt.y)) > 44) continue;   // bãi quái rộng hàng trăm con: quái ở xa đứng yên cho nhẹ máy
      if (m.poison && m.state !== 'dead') {
        const step = Math.min(dt, m.poison.t); m.poison.t -= step; m.poison.acc = (m.poison.acc || 0) + step; let dead = false;
        while (m.poison.acc >= 1 - 1e-6 && !dead) { m.poison.acc -= 1; G.Events.emit('damage', { target: m, amount: Math.round(m.poison.dps), hit: true, crit: false, skill: null }); if (m.takeDamage(Math.round(m.poison.dps))) { C.killMonster(ctx, m); dead = true; } }
        if (dead || m.poison.t <= 1e-9) m.poison = null;
      }
      if (G.Status && m.state !== 'dead' && m.st) G.Status.tick(m, dt, (e, n) => { G.Events.emit('damage', { target: e, amount: n, hit: true, crit: false, skill: null, source: ctx.player }); if (e.takeDamage(n)) { C.killMonster(ctx, e); return true; } return false; });
      const r = m.update(dt, calm ? null : pt); if (r && r.attack) C.damagePlayer(ctx, r.attack * (G.Status ? G.Status.dmgDealtMul(m) : 1), m.element, m.level, m);
      if (m.minion && m.state === 'dead') { const i = ctx.monsters.indexOf(m); if (i >= 0) ctx.monsters.splice(i, 1); } }
  };
  const GEAR = { weapon: 1, helmet: 1, armor: 1, belt: 1, boots: 1, bracer: 1, necklace: 1, pendant: 1, ring: 1 };
  const isJunk = d => { const it = G.Data.Items[d.item]; return !!it && it.price * d.qty < 40; };
  // Món đáng giữ: chưa sở hữu bản nào mà (thuộc một bộ, hoặc mặc được (≤ cấp+5) và mạnh hơn món đang mặc ở ô đó).
  // `owned` = số bản khác đã có (mặc hoặc trong túi); bỏ trống thì tự đếm.
  const power = it => it ? (it.type === 'weapon' ? (it.dmgMin + it.dmgMax) / 2 : it.def || 0) : 0;
  const slotsOf = it => it.type === 'ring' ? ['ring1', 'ring2'] : [it.type];
  C.worthKeeping = function (p, it, owned) {
    if (owned == null) owned = Object.values(p.equipment || {}).filter(e => e && e.id === it.id).length + (G.Inventory ? G.Inventory.count(p, it.id) : 0);
    if (owned > 0) return false;
    if (it.set) return true;
    if ((it.reqLevel || 1) > p.level + 5) return false;
    const cur = Math.min(...slotsOf(it).map(k => { const e = p.equipment && p.equipment[k]; return e ? power(G.Data.Items[e.id]) : 0; }));
    return power(it) > cur;
  };
  C.pickup = function (ctx, drop) {
    const it0 = G.Data.Items[drop.item];
    if (C.state.autoDismantle && it0 && GEAR[it0.type] && !C.worthKeeping(ctx.player, it0)) {
      const gain = Math.floor(it0.price * 0.25 * drop.qty);
      if (G.Economy) G.Economy.earn(ctx.player, 'luong', gain); else ctx.player.wallet.luong += gain;
      ctx.drops.splice(ctx.drops.indexOf(drop), 1); say(`Tự rã ${it0.name}, nhận ${gain} Ngân Lượng.`, '#ffd24a'); G.Events.emit('itemPicked', { item: drop.item, qty: drop.qty, dismantled: true, gain }); return true;
    }
    const ok = G.Inventory ? G.Inventory.add(ctx.player, drop.item, drop.qty) : true;
    if (ok) { ctx.drops.splice(ctx.drops.indexOf(drop), 1); const it = G.Data.Items[drop.item]; say(`Bạn nhặt được ${it ? it.name : drop.item}.`, '#ffd24a'); G.Events.emit('itemPicked', { item: drop.item, qty: drop.qty }); return true; }
    return false;
  };
  C.autoManage = function (p) {
    const inv = G.Inventory; if (!inv || !C.state.autoMerge) return;
    while (inv.count(p, 'manh_sach_ren') >= 10) {
      const i = inv.findItem(p, 'manh_sach_ren'); inv.remove(p, i, 10);
      if (!inv.add(p, 'ruong_dong_sat', 1)) { inv.add(p, 'manh_sach_ren', 10); break; }
      say('Tự ghép 10 Mảnh Sách Rèn thành Rương Đồng Sắt.', '#ffd24a');
    }
  };
  // tầm đánh thường: binh khí đánh xa (phi đao, phi tiêu, nỏ) và dây lụa bắn / quất từ xa, còn lại phải áp sát
  C.reach = p => { const w = p.equipment && p.equipment.weapon, it = w && G.Data.Items[w.id], wt = it && G.Data.WeaponTypes && G.Data.WeaponTypes[it.wtype]; return wt && wt.range > 2 && wt.style !== 'staff' ? wt.range : 1; };
  const approach = (p, t, s) => {
    if (!p.path.length || s.repath <= 0) { s.repath = 0.4; const path = G.Map.findPath(p.tile, t); p.setPath(path.length > 1 ? path.slice(0, -1) : path); }
  };
  C.tick = function (dt, ctx) {
    C.ctx = ctx;
    const s = C.state, p = ctx.player;
    s.atkCd -= dt; s.repath -= dt; s.lootWarn -= dt; s.retargetTimer -= dt; s.potCd = (s.potCd || 0) - dt;
    for (let i = ctx.drops.length - 1; i >= 0; i--) { ctx.drops[i].ttl -= dt; if (ctx.drops[i].ttl <= 0) ctx.drops.splice(i, 1); }
    if (s.deadWait > 0) { s.deadWait -= dt; return; }
    if (G.Status) G.Status.tick(p, dt, (e, n, id) => { const d = Math.min(n, e.hp - 1); if (d > 0) { e.hp -= d; G.Events.emit('damage', { target: e, amount: d, crit: false, hit: true }); } return false; });   // độc/đốt/chảy máu không giết người chơi
    if (G.Map.current && (G.Map.current.safe || G.Map.safeAt(p.tile))) { s.target = null; return; }
    // uống thuốc khi đang tự đánh hoặc đang chạy Hành Trình: máu dưới hpPct (mặc định 35%), nội lực dưới mpPct (mặc định tắt)
    if ((s.auto || (G.Auto && G.Auto.cfg.on)) && s.potCd <= 0 && G.Inventory && G.Inventory.findItem) {
      const hpPct = s.hpPct == null ? 0.35 : s.hpPct, mpPct = s.mpPct || 0;
      const id = p.hp < p.maxHp() * hpPct ? 'hp_potion' : (mpPct && p.mp < p.maxMp() * mpPct ? 'mp_potion' : null);
      const i = id ? G.Inventory.findItem(p, id) : -1; if (i >= 0) { G.Inventory.useItem(p, i); s.potCd = 3; }
    }
    if (G.Status && G.Status.cantAct(p)) { p.path = []; return; }   // choáng / đóng băng: không đánh, không đi, không tung chiêu
    if (s.target && (s.target.state === 'dead' || dist(s.target.tile, p.tile) > rangeTiles() + 3)) s.target = null;
    if (s.auto && !s.target) s.target = C.pickTarget(p, ctx.monsters);
    if (s.auto && s.target && s.randomTarget && s.retargetTimer <= 0) { s.retargetTimer = s.retargetSec; s.target = C.pickTarget(p, ctx.monsters) || s.target; }
    if (s.autoLoot) {
      for (const d of ctx.drops.slice()) if (cheb(d.tile, p.tile) <= 2 && !(s.skipJunk && isJunk(d)) && !C.pickup(ctx, d) && s.lootWarn <= 0) { s.lootWarn = 5; say('Túi đầy, không thể nhặt thêm vật phẩm.', '#ffd24a'); }
    }
    if (s.autoMerge) C.autoManage(p);
    const t = s.target;
    if (t) {
      const d = cheb(p.tile, t.tile);
      let used = false;
      if (s.useSkills !== false && G.Skills && G.Skills.autoUse) { const r = G.Skills.autoUse(p, t); used = !!(r && r.ok); if (used) { p.path = []; s.atkCd = Math.max(s.atkCd, 0.5); } }
      if (!used) {
        if (d <= C.reach(p)) { p.path = []; if (s.atkCd <= 0) { s.atkCd = 0.9; C.dealDamage(ctx, t, C.calcDamage(p, t), null); } }
        else approach(p, t.tile, s);
      }
      return;
    }
    if (!s.auto) return;
    if (s.autoLoot && ctx.drops.length) {
      const near = ctx.drops.filter(d => !(s.skipJunk && isJunk(d)) && cheb(d.tile, p.tile) <= 8).sort((a, b) => dist(a.tile, p.tile) - dist(b.tile, p.tile))[0];
      if (near) { approach(p, near.tile, s); return; }
    }
    if (!s.waypoints.length) { // không có waypoint: tự đi tìm con quái còn sống gần nhất trên bản đồ
      const ign = s.ignore || {}, inDungeon = !!(G.Map.current && G.Map.current.dungeon), live = ctx.monsters.filter(m => m.state !== 'dead' && (!m.isBoss || inDungeon) && !m.isWorldBoss && !ign[m.def && m.def.id]); // trong phó bản, trùm là mục tiêu cuối nên tự đi tìm; boss thế giới thì không
      if (live.length) { const near = live.reduce((a, b) => dist(a.tile, p.tile) <= dist(b.tile, p.tile) ? a : b); approach(p, near.tile, s); }
      return;
    }
    if (s.waypoints.length) {
      let wp = s.waypoints[s.wpIndex % s.waypoints.length];
      if (cheb(p.tile, wp) <= 1) { s.wpIndex = (s.wpIndex + 1) % s.waypoints.length; wp = s.waypoints[s.wpIndex]; p.path = []; }
      if (!p.path.length || s.repath <= 0) { s.repath = 1; p.setPath(G.Map.findPath(p.tile, wp)); }
    }
  };
})();
