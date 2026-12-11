(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const Gd = G.Guild = {};
  Gd.RANKS = ['Chủ Bang', 'Phó Bang', 'Trưởng Lão', 'Đường Chủ', 'Bang Chúng'];
  Gd.GUILDS = [
    { name: 'Thiên Địa Hội', faction: 'Tong', color: '#6ec6ff' },
    { name: 'Cửu Trùng Các', faction: 'Tong', color: '#ffd24a' },
    { name: 'Hắc Long Bang', faction: 'Kim', color: '#ff7a6a' },
  ];
  Gd.NAMES = ['TieuPham', 'LaoMap', 'StoneCold', 'BumVyy', 'KiemKhach', 'DaoHoaNhi', 'AnhChanBo', 'HbsGaming', 'MeoSua', 'DungCatHay', 'NgaMiBuff', 'TieuLyPhiDao', 'NeymarJunior', 'QuyHaNhatDao', 'DejaCu', 'SodaSgXxX', 'ThinhKoi', 'ChuTieuLo', 'AuDuongPhong', 'BachYenVu', 'HoaThanhVan', 'LiuNhuYen', 'DocCoCauBai', 'TayMonOk', 'VoDanhThi', 'LamBichThuy', 'CuongPhongNhi', 'KhoaiLangThang'];
  Gd.titleFor = e => (e && e.guild) ? `${e.guild} · ${e.rank || 'Bang Chúng'}` : '';
  Gd.colorFor = e => { const g = Gd.GUILDS.find(x => x.name === (e && e.guild)); return g ? g.color : '#cfcfcf'; };
  // Cấp bot theo bản đồ: quanh dải cấp quái của map đó; thành thị thì đủ mọi cấp
  Gd.levelRange = function (mapId) {
    const m = G.Data.Maps[mapId]; if (!m || m.safe || m.town || !(m.monsterSpawns || []).length) return [10, 70];
    const ml = m.monsterSpawns.map(s => G.Data.Monsters[s.monster].level); return [Math.min(...ml) - 3, Math.max(...ml) + 3];
  };
  Gd.spawnBots = function (n = 22, mapId, avoid) {
    const m = G.Data.Maps[mapId], [lo, hi] = Gd.levelRange(mapId), names = Gd.NAMES.filter(x => !(avoid || []).includes(x));
    for (let i = names.length - 1; i > 0; i--) { const j = U.randInt(0, i); [names[i], names[j]] = [names[j], names[i]]; }
    const bots = [], used = {};
    for (let i = 0; i < n; i++) {
      const gi = i % 4, guild = gi < 3 ? Gd.GUILDS[gi] : null;
      let rank = null;
      if (guild) { const k = used[guild.name] = (used[guild.name] || 0) + 1; rank = k === 1 ? 'Chủ Bang' : k === 2 ? 'Phó Bang' : U.pick(Gd.RANKS.slice(2)); }
      let tile = null;
      for (let tries = 0; tries < 80 && !tile; tries++) { const t = { x: m.spawn.x + U.randInt(-12, 12), y: m.spawn.y + U.randInt(-12, 12) }; const ok = m.tiles[t.y] && m.tiles[t.y][t.x] !== undefined && m.tiles[t.y][t.x] !== 3; if (ok) tile = t; }
      const name = names[i % names.length] + (i >= names.length ? i : '');
      bots.push(new G.Entities.Bot({ name, level: U.clamp(U.randInt(lo, hi), 5, 99), faction: guild ? guild.faction : (U.chance(0.5) ? 'Tong' : 'Kim'), guild: guild ? guild.name : null, rank, tile: tile || m.spawn }));
    }
    return bots;
  };
  Gd.party = function (player, bots) {
    if (player.party && player.party.formed) return bots.filter(b => b.isParty); // tổ đội thật đã lập (kể cả rỗng)
    const pool = player.guild ? bots.filter(b => b.guild === player.guild) : bots.filter(b => b.faction === player.faction);
    return pool.slice(0, 5);
  };
  // ---- chiều sâu: gia nhập / rời bang, cống hiến, thăng chức, lợi ích ----
  // Người chơi leo từ Bang Chúng tới Phó Bang bằng điểm cống hiến; Chủ Bang dành cho NPC.
  Gd.RANK_STEPS = [
    { rank: 'Bang Chúng', need: 0, exp: 0.05, stipend: 2000 },
    { rank: 'Đường Chủ', need: 300, exp: 0.07, stipend: 5000 },
    { rank: 'Trưởng Lão', need: 1500, exp: 0.10, stipend: 12000 },
    { rank: 'Phó Bang', need: 5000, exp: 0.12, stipend: 30000 },
  ];
  Gd.me = null;
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const step = rank => Gd.RANK_STEPS.find(s => s.rank === rank) || Gd.RANK_STEPS[0];
  Gd.rankFor = c => { let r = Gd.RANK_STEPS[0].rank; for (const s of Gd.RANK_STEPS) if (c >= s.need) r = s.rank; return r; };
  Gd.nextStep = p => Gd.RANK_STEPS.find(s => s.need > (p.guildContrib || 0)) || null;
  Gd.join = function (p, name) {
    const g = Gd.GUILDS.find(x => x.name === name); if (!g) return { ok: false, reason: 'unknown' };
    if (p.guild === g.name) return { ok: false, reason: 'same' };
    p.guild = g.name; p.rank = Gd.RANK_STEPS[0].rank; p.faction = g.faction; p.guildContrib = 0; p.guildPaid = '';
    say('Bạn đã gia nhập ' + g.name + '.', '#ffd24a'); return { ok: true };
  };
  Gd.leave = function (p) {
    if (!p.guild) return { ok: false, reason: 'none' };
    const old = p.guild; p.guild = null; p.rank = null; p.guildContrib = 0; p.guildPaid = '';
    say('Bạn đã rời ' + old + '.', '#ffd24a'); return { ok: true, left: old };
  };
  Gd.addContrib = function (p, n) {
    if (!p || !p.guild || !(n > 0)) return 0;
    const before = p.rank; p.guildContrib = (p.guildContrib || 0) + Math.floor(n);
    const r = Gd.rankFor(p.guildContrib); if (Gd.RANK_STEPS.findIndex(s => s.rank === r) > Gd.RANK_STEPS.findIndex(s => s.rank === before)) { p.rank = r; say(`Chúc mừng! Bạn được thăng chức ${r} của ${p.guild}.`, '#7be07b'); G.Events.emit('guildPromoted', { rank: r }); }
    return Math.floor(n);
  };
  Gd.expMult = p => (p && p.guild ? 1 + step(p.rank).exp : 1);
  Gd.stipendReady = p => !!(p && p.guild) && p.guildPaid !== G.Quests.today();
  Gd.claimStipend = function (p) {
    if (!p.guild) return { ok: false, reason: 'noguild' };
    if (!Gd.stipendReady(p)) return { ok: false, reason: 'claimed' };
    const luong = step(p.rank).stipend; G.Economy.earn(p, 'luong', luong); p.guildPaid = G.Quests.today();
    say(`Nhận bổng lộc bang hội: +${luong} Ngân Lượng.`, '#7be07b'); return { ok: true, luong };
  };
  // cống hiến từ hoạt động của chính người chơi
  const ev = G.Events;
  ev.on('monsterKilled', e => { if (Gd.me && e && e.monster && !e.monster.isBoss) Gd.addContrib(Gd.me, 1); });
  ev.on('bossKilled', e => { const p = Gd.me; if (p && e && e.contributions && e.contributions[p.name] > 0) Gd.addContrib(p, 40); });
  ev.on('dungeonCleared', () => Gd.addContrib(Gd.me, 30));
  ev.on('siegeEnded', e => { const p = Gd.me; if (p && e) Gd.addContrib(p, e.winner === p.faction ? 60 : 20); });
  ev.on('questChanged', e => { const p = Gd.me; if (p && e && e.done && G.Data.Quests[e.id] && G.Data.Quests[e.id].daily) Gd.addContrib(p, 20); });
})();
