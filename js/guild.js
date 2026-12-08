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
  const MAPLV = { duongchau: 20, huongthuy: 15, bacthaonguyen: 35 };
  Gd.spawnBots = function (n = 22, mapId) {
    const m = G.Data.Maps[mapId], base = MAPLV[mapId] || 20, names = Gd.NAMES.slice();
    for (let i = names.length - 1; i > 0; i--) { const j = U.randInt(0, i); [names[i], names[j]] = [names[j], names[i]]; }
    const bots = [], used = {};
    for (let i = 0; i < n; i++) {
      const gi = i % 4, guild = gi < 3 ? Gd.GUILDS[gi] : null;
      let rank = null;
      if (guild) { const k = used[guild.name] = (used[guild.name] || 0) + 1; rank = k === 1 ? 'Chủ Bang' : k === 2 ? 'Phó Bang' : U.pick(Gd.RANKS.slice(2)); }
      let tile = null;
      for (let tries = 0; tries < 80 && !tile; tries++) { const t = { x: m.spawn.x + U.randInt(-12, 12), y: m.spawn.y + U.randInt(-12, 12) }; const ok = m.tiles[t.y] && m.tiles[t.y][t.x] !== undefined && m.tiles[t.y][t.x] !== 3; if (ok) tile = t; }
      const name = names[i % names.length] + (i >= names.length ? i : '');
      bots.push(new G.Entities.Bot({ name, level: U.clamp(base + U.randInt(-8, 12), 5, 80), faction: guild ? guild.faction : (U.chance(0.5) ? 'Tong' : 'Kim'), guild: guild ? guild.name : null, rank, tile: tile || m.spawn }));
    }
    return bots;
  };
  Gd.party = function (player, bots) {
    const pool = player.guild ? bots.filter(b => b.guild === player.guild) : bots.filter(b => b.faction === player.faction);
    return pool.slice(0, 5);
  };
})();
