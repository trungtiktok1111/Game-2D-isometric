(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const P = G.PvP = { state: null, lastResult: null };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const fresh = () => ({ active: false, timeLeft: 0, score: { Tong: 0, Kim: 0 }, banners: [], playerFaction: 'Tong' });
  P.reset = () => { P.state = fresh(); P.autoCd = 0; };
  P.reset();
  P.DURATION = 180;
  const FNAME = { Tong: 'Tống', Kim: 'Kim' };
  P.factionName = f => FNAME[f] || f;
  function nearestWalkable(x, y) {
    for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (G.Map.isWalkable(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    return G.Map.current.spawn;
  }
  P.start = function (player, bots) {
    if (P.state.active) return false;
    const sp = G.Map.current.spawn;
    P.state = { active: true, timeLeft: P.DURATION, score: { Tong: 0, Kim: 0 }, playerFaction: player.faction,
      banners: [{ faction: 'Tong', ...nearestWalkable(sp.x - 12, sp.y) }, { faction: 'Kim', ...nearestWalkable(sp.x + 12, sp.y) }] };
    for (const f of ['Tong', 'Kim']) if (!bots.some(b => b.faction === f) && bots.length) bots[0].faction = f;
    if (bots.length > 1 && !bots.some(b => b.faction === 'Kim' || b.faction === 'Tong')) bots[1].faction = 'Kim';
    for (const b of bots) { b.hp = b.maxHp; b.pvpCd = U.rand(); b.teleport(nearestWalkable(P.banner(b.faction).x + U.randInt(-3, 3), P.banner(b.faction).y + U.randInt(-3, 3))); }
    P._player = player; say(`Chiến trường Tống - Kim bắt đầu! Bạn thuộc phe ${FNAME[player.faction]}.`, '#ff4a3a');
    G.Events.emit('siegeStarted', {}); return true;
  };
  P.banner = f => P.state.banners.find(b => b.faction === f) || P.state.banners[0];
  function score(faction) { P.state.score[faction]++; G.Events.emit('siegeScore', { score: P.state.score }); }
  function respawn(bot) { bot.hp = bot.maxHp; bot.path = []; const b = P.banner(bot.faction); bot.teleport(nearestWalkable(b.x + U.randInt(-2, 2), b.y + U.randInt(-2, 2))); }
  P.attack = function (player, bot) {
    if (!P.state.active || bot.faction === player.faction || bot.hp <= 0) return { ok: false };
    const r = G.Combat.calcDamage(player, { element: null });
    G.Events.emit('damage', { target: bot, amount: r.amount, crit: r.crit, hit: r.hit, source: player });
    if (!r.hit) return { ok: true, killed: false };
    bot.hp -= r.amount;
    if (bot.hp <= 0) { score(player.faction); player.pk = (player.pk || 0) + 1; player.gainExp(20 + bot.level * 2); respawn(bot); return { ok: true, killed: true }; }
    return { ok: true, killed: false };
  };
  P.tick = function (dt, bots, player) {
    const s = P.state; if (!s.active) return;
    s.timeLeft -= dt;
    for (const b of bots) {
      b.pvpCd = (b.pvpCd || 0) - dt; b.fx = Math.max(0, (b.fx || 0) - dt);
      if (b.path.length) b.step(dt);
      let foe = null, fd = 99;
      for (const o of bots) if (o.faction !== b.faction) { const d = cheb(o.tile, b.tile); if (d < fd) { fd = d; foe = o; } }
      if (foe && fd <= 2) {
        b.path = [];
        if (b.pvpCd <= 0) { b.pvpCd = 1 + U.rand(); b.state = 'fight'; b.fx = 0.5; foe.hp -= U.randInt(b.level * 3, b.level * 5); if (foe.hp <= 0) { score(b.faction); respawn(foe); } }
      } else if (!b.path.length) {
        const eb = P.banner(b.faction === 'Tong' ? 'Kim' : 'Tong'), t = foe && fd < 10 ? foe.tile : { x: eb.x + U.randInt(-4, 4), y: eb.y + U.randInt(-4, 4) };
        const p = G.Map.findPath(b.tile, t); if (p.length) { b.setPath(p.slice(0, 12)); b.state = 'walk'; }
      }
    }
    if (player && G.Combat.state.auto) {
      P.autoCd -= dt; let foe = null, fd = 99;
      for (const o of bots) if (o.faction !== player.faction) { const d = cheb(o.tile, player.tile); if (d < fd) { fd = d; foe = o; } }
      if (foe && fd <= 8) { if (fd <= 1) { player.path = []; if (P.autoCd <= 0) { P.autoCd = 0.9; P.attack(player, foe); } } else if (!player.path.length) { const p = G.Map.findPath(player.tile, foe.tile); player.setPath(p.slice(0, -1)); } }
    }
    if (s.timeLeft <= 0) P.stop();
  };
  P.stop = function () {
    const s = P.state, p = P._player;
    const winner = s.score.Tong === s.score.Kim ? 'draw' : (s.score.Tong > s.score.Kim ? 'Tong' : 'Kim');
    const won = winner === s.playerFaction, mine = s.score[s.playerFaction] || 0;
    const reward = { luong: (won ? 5000 : winner === 'draw' ? 1500 : 800) + mine * 200, kimBinh: won ? 5 : 0, exp: won ? 500 : 100 };
    if (p) { G.Economy.earn(p, 'luong', reward.luong); if (reward.kimBinh) G.Economy.earn(p, 'kimBinh', reward.kimBinh); p.gainExp(reward.exp); }
    s.active = false; P.lastResult = { winner, reward, score: Object.assign({}, s.score) };
    say(winner === 'draw' ? 'Chiến trường kết thúc: hòa!' : `Chiến trường kết thúc: phe ${FNAME[winner]} chiến thắng!`, '#ffd24a');
    G.Events.emit('siegeEnded', P.lastResult); return P.lastResult;
  };
})();
