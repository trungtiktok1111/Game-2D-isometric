(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const P = G.PvP = { state: null, lastResult: null };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const freshStats = () => ({ kills: 0, deaths: 0, captures: 0, honor: 0 });
  const fresh = () => ({ active: false, timeLeft: 0, score: { Tong: 0, Kim: 0 }, banners: [], playerFaction: 'Tong', down: 0, captures: { Tong: 0, Kim: 0 }, stats: freshStats() });
  P.reset = () => { P.state = fresh(); P.autoCd = 0; };
  P.reset();
  P.DURATION = 180; P.CAPTURE_TIME = 4; P.CAPTURE_SCORE = 10; P.CAPTURE_CD = 20; P.CAPTURE_RADIUS = 3; P.RESPAWN = 5; P.WAVE = 30; P.HOLD = 4;
  const FNAME = { Tong: 'Tống', Kim: 'Kim' };
  P.factionName = f => FNAME[f] || f;
  function nearestWalkable(x, y) {
    for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (G.Map.isWalkable(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    return G.Map.current.spawn;
  }
  P.start = function (player, bots) {
    if (P.state.active) return false;
    const sp = G.Map.current.spawn;
    P.state = { active: true, timeLeft: P.DURATION, score: { Tong: 0, Kim: 0 }, playerFaction: player.faction, down: 0, captures: { Tong: 0, Kim: 0 }, stats: freshStats(),
      banners: [{ faction: 'Tong', progress: 0, cd: 0, ...nearestWalkable(sp.x - 12, sp.y) }, { faction: 'Kim', progress: 0, cd: 0, ...nearestWalkable(sp.x + 12, sp.y) }] };
    // cân bằng quân số hai phe (đếm cả người chơi); phe gốc của bot được trả lại khi kết thúc
    P._orig = bots.map(b => [b, b.faction]); const cnt = f => bots.filter(b => b.faction === f).length + (player.faction === f ? 1 : 0);
    for (let g = 0; g < 30 && Math.abs(cnt('Tong') - cnt('Kim')) > 1; g++) { const big = cnt('Tong') > cnt('Kim') ? 'Tong' : 'Kim', small = big === 'Tong' ? 'Kim' : 'Tong', pool = bots.filter(b => b.faction === big); const pick = pool.find(b => !b.guild) || pool[0]; pick.faction = small; }
    for (const f of ['Tong', 'Kim']) if (!bots.some(b => b.faction === f) && bots.length) bots[0].faction = f;
    if (bots.length > 1 && !bots.some(b => b.faction === 'Kim' || b.faction === 'Tong')) bots[1].faction = 'Kim';
    for (const b of bots) { b.hp = b.maxHp; b.pvpCd = U.rand(); b.teleport(nearestWalkable(P.banner(b.faction).x + U.randInt(-3, 3), P.banner(b.faction).y + U.randInt(-3, 3))); }
    const home = P.banner(player.faction); player.path = []; player.teleport(nearestWalkable(home.x + (player.faction === 'Tong' ? 3 : -3), home.y)); // người chơi xuất phát ở doanh trại phe mình
    P._player = player; say(`Chiến trường Tống - Kim bắt đầu! Bạn thuộc phe ${FNAME[player.faction]}.`, '#ff4a3a');
    G.Events.emit('siegeStarted', {}); return true;
  };
  P.banner = f => P.state.banners.find(b => b.faction === f) || P.state.banners[0];
  function addScore(faction, n) { P.state.score[faction] += n; G.Events.emit('siegeScore', { score: P.state.score }); }
  const score = faction => addScore(faction, 1);
  // bị bot địch đánh: không bị đưa về thành, chỉ gục vài giây rồi hồi sinh ở cờ phe mình
  function hurtPlayer(player, bot) {
    const raw = U.randInt(bot.level * 3, bot.level * 5), def = G.Inventory && G.Inventory.bonus ? (G.Inventory.bonus(player).def || 0) : 0;
    const dmg = Math.max(1, Math.round(raw * (1 - G.Combat.mitigation(def, raw)))); player.hp -= dmg;
    G.Events.emit('damage', { target: player, amount: dmg, crit: false, hit: true });
    if (player.hp <= 0) { player.hp = 0; player.path = []; P.state.down = P.RESPAWN; P.state.stats.deaths++; say(`Bạn bị hạ gục! Hồi sinh tại cờ phe mình sau ${P.RESPAWN} giây.`, '#ff6a5a'); }
  }
  function respawn(bot) { bot.hp = bot.maxHp; bot.path = []; bot.mission = null; const b = P.banner(bot.faction), back = bot.faction === 'Tong' ? -1 : 1; bot.teleport(nearestWalkable(b.x + back * 5 + U.randInt(-1, 1), b.y + U.randInt(-3, 3))); } // hồi sinh phía sau cờ nhà
  // một đòn trúng bot địch (đánh thường, kỹ năng hay tự đánh): trừ máu, hạ gục thì tính điểm / chiến công và bot hồi sinh ở doanh trại nhà
  P.applyHit = function (player, bot, amount) {
    if (!P.state.active || !bot.isBot || bot.faction === player.faction || bot.hp <= 0) return { ok: false };
    bot.hp -= amount;
    if (bot.hp <= 0) { score(player.faction); player.pk = (player.pk || 0) + 1; P.state.stats.kills++; P.state.stats.honor += 5; player.gainExp(20 + bot.level * 2); respawn(bot); return { ok: true, killed: true }; }
    return { ok: true, killed: false };
  };
  P.attack = function (player, bot) {
    if (!P.state.active || P.state.down > 0 || bot.faction === player.faction || bot.hp <= 0) return { ok: false };
    const r = G.Combat.calcDamage(player, { element: null });
    G.Events.emit('damage', { target: bot, amount: r.amount, crit: r.crit, hit: r.hit, source: player });
    if (!r.hit) return { ok: true, killed: false };
    return P.applyHit(player, bot, r.amount);
  };
  // bot địch còn sống gần nhất trong tầm `range` ô (để chọn mục tiêu cho kỹ năng / click)
  P.pickFoe = function (player, bots, range = 8) {
    let best = null, bd = range + 1;
    for (const b of bots) if (b.faction !== player.faction && b.hp > 0) { const d = cheb(b.tile, player.tile); if (d < bd) { bd = d; best = b; } }
    return best;
  };
  P.tick = function (dt, bots, player) {
    const s = P.state; if (!s.active) return;
    s.timeLeft -= dt;
    // đợt tấn công: các bot đi cướp cờ tập trung ở cờ nhà, rồi cùng xuất phát mỗi P.WAVE giây để đủ quân số át phe giữ cờ
    s.waveT = (s.waveT == null ? 12 : s.waveT) - dt; const launch = s.waveT <= 0; if (launch) s.waveT = P.WAVE;
    const launching = { Tong: launch, Kim: launch };
    const alive = player && s.down <= 0 && player.hp > 0;
    bots.forEach((b, idx) => {
      b.pvpCd = (b.pvpCd || 0) - dt; b.fx = Math.max(0, (b.fx || 0) - dt);
      if (b.path.length) b.step(dt);
      let foe = null, fd = 99;
      for (const o of bots) if (o.faction !== b.faction) { const d = cheb(o.tile, b.tile); if (d < fd) { fd = d; foe = o; } }
      const pd = alive && player.faction !== b.faction ? cheb(player.tile, b.tile) : 99, hitPlayer = pd < fd;
      if (hitPlayer) { foe = player; fd = pd; }
      const own = idx % P.HOLD === 0; if (launching[b.faction] && !own && b.hp > 0) b.mission = 'attack'; // một phần bot giữ cờ nhà, phần còn lại đi cướp cờ địch (vừa đi vừa đánh, không dừng lại giao chiến)
      if (foe && fd <= 2) {
        if (own || hitPlayer) b.path = [];
        if (b.pvpCd <= 0) {
          b.pvpCd = 1 + U.rand(); b.state = 'fight'; b.fx = 0.5; b.facing = Math.atan2(foe.tile.y - b.tile.y, foe.tile.x - b.tile.x);
          if (hitPlayer) hurtPlayer(player, b); else { foe.hp -= U.randInt(b.level * 3, b.level * 5); if (foe.hp <= 0) { score(b.faction); respawn(foe); } }
        }
      } else if (!b.path.length) {
        const enemyB = P.banner(b.faction === 'Tong' ? 'Kim' : 'Tong'); if (b.mission === 'attack' && enemyB.cd > 0) b.mission = null; // cờ vừa bị cướp: quay về
        const home = P.banner(b.faction), fwd = b.faction === 'Tong' ? 1 : -1, eb = own ? home : (b.mission === 'attack' ? enemyB : home);
        const t = (own || hitPlayer) && foe && fd < 6 ? foe.tile : (own || b.mission === 'attack' ? { x: eb.x + U.randInt(-2, 2), y: eb.y + U.randInt(-2, 2) } : { x: home.x + fwd * 4 + U.randInt(-2, 2), y: home.y + U.randInt(-3, 3) });
        const p = G.Map.findPath(b.tile, t); if (p.length) { b.setPath(p.slice(0, 12)); b.state = 'walk'; }
      }
    });
    // người chơi gục: đếm ngược rồi hồi sinh ở cờ nhà
    if (player && s.down > 0) { player.path = []; s.down -= dt; if (s.down <= 0) { s.down = 0; const ob = P.banner(player.faction); player.teleport(nearestWalkable(ob.x + 2, ob.y)); player.hp = player.maxHp(); say('Bạn đã hồi sinh!', '#7be07b'); } }
    else if (player && G.Combat.state.auto) {
      P.autoCd -= dt; let foe = null, fd = 99;
      for (const o of bots) if (o.faction !== player.faction) { const d = cheb(o.tile, player.tile); if (d < fd) { fd = d; foe = o; } }
      const cast = foe && fd <= 8 && P.autoCd <= 0 && G.Combat.state.useSkills !== false && G.Skills && G.Skills.autoUse ? G.Skills.autoUse(player, foe) : null; // tự đánh cũng tung kỹ năng như ngoài bãi quái
      if (cast && cast.ok) { player.path = []; P.autoCd = 0.5; }
      else if (foe && fd <= 8) { if (fd <= 1) { player.path = []; if (P.autoCd <= 0) { P.autoCd = 0.9; P.attack(player, foe); } } else if (!player.path.length) { const p = G.Map.findPath(player.tile, foe.tile); player.setPath(p.slice(0, -1)); } }
    }
    // cướp cờ: địch đứng quanh cờ đủ lâu mà không có người giữ thì cướp được
    for (const bn of s.banners) {
      if (bn.cd > 0) { bn.cd -= dt; bn.progress = 0; continue; }
      const F = bn.faction, Ef = F === 'Tong' ? 'Kim' : 'Tong', near = u => cheb(u.tile, bn) <= P.CAPTURE_RADIUS;
      const units = bots.filter(b => b.hp > 0).map(b => ({ f: b.faction, tile: b.tile, me: false })); if (alive) units.push({ f: player.faction, tile: player.tile, me: true });
      const att = units.filter(u => u.f === Ef && near(u)), def = units.filter(u => u.f === F && near(u));
      // đông hơn thì cướp được, tốc độ theo phần quân số vượt trội; bằng hoặc ít hơn thì cờ tự hồi lại
      if (att.length > def.length) bn.progress = Math.min(1, (bn.progress || 0) + dt / P.CAPTURE_TIME * Math.max(0.6, (att.length - def.length) / att.length)); else bn.progress = Math.max(0, (bn.progress || 0) - dt / P.CAPTURE_TIME * 0.3);
      if (bn.progress >= 1 - 1e-9) {
        bn.progress = 0; bn.cd = P.CAPTURE_CD; addScore(Ef, P.CAPTURE_SCORE); s.captures[Ef]++;
        if (att.some(u => u.me)) { s.stats.captures++; s.stats.honor += 20; }
        say(`Phe ${FNAME[Ef]} đã cướp được cờ phe ${FNAME[F]}! (+${P.CAPTURE_SCORE} điểm)`, '#ffd24a'); G.Events.emit('siegeCaptured', { by: Ef, banner: F });
      }
    }
    if (s.timeLeft <= 0) P.stop();
  };
  P.stop = function (forfeit) { // forfeit: bỏ cuộc giữa chừng (rời chiến trường) thì phe mình thua dù đang dẫn điểm
    const s = P.state, p = P._player;
    const winner = forfeit ? (s.playerFaction === 'Tong' ? 'Kim' : 'Tong') : s.score.Tong === s.score.Kim ? 'draw' : (s.score.Tong > s.score.Kim ? 'Tong' : 'Kim');
    const won = winner === s.playerFaction, mine = s.score[s.playerFaction] || 0;
    const st = Object.assign({}, s.stats), reward = { luong: (won ? 5000 : winner === 'draw' ? 1500 : 800) + mine * 200 + st.honor * 40, kimBinh: won ? 5 : 0, exp: (won ? 500 : 100) + st.honor * 5, items: [] };
    // chiến công cao được thưởng rương / huyền tinh
    const loot = st.honor >= 300 ? [['ruong_hong_anh', 1], ['huyen_tinh', 5]] : st.honor >= 150 ? [['ruong_hong_anh', 1]] : st.honor >= 60 ? [['ruong_dong_sat', 1]] : [];
    if (p) { G.Economy.earn(p, 'luong', reward.luong); if (reward.kimBinh) G.Economy.earn(p, 'kimBinh', reward.kimBinh); p.gainExp(reward.exp); for (const [id, n] of loot) if (G.Inventory.add(p, id, n)) reward.items.push([id, n]); }
    if (p && s.down > 0) { s.down = 0; p.hp = p.maxHp(); }
    for (const [b, f] of P._orig || []) b.faction = f; P._orig = null;
    s.active = false; P.lastResult = { winner, reward, score: Object.assign({}, s.score), stats: st, captures: Object.assign({}, s.captures) };
    say(winner === 'draw' ? 'Chiến trường kết thúc: hòa!' : `Chiến trường kết thúc: phe ${FNAME[winner]} chiến thắng!`, '#ffd24a');
    say(`Chiến công của bạn: hạ ${st.kills} địch, cướp ${st.captures} cờ, gục ${st.deaths} lần — ${st.honor} điểm chiến công, thưởng ${reward.luong} Ngân Lượng${reward.items.length ? ' và ' + reward.items.map(([id, n]) => `${G.Data.Items[id].name} x${n}`).join(', ') : ''}.`, '#ffd24a');
    G.Events.emit('siegeEnded', P.lastResult); return P.lastResult;
  };
})();
