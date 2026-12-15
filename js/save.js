(function () {
  const G = globalThis.Game;
  const S = G.Save = { KEY: 'vltk_demo_save_v1', VERSION: 6 };
  const FIELDS = ['name', 'level', 'exp', 'hp', 'mp', 'stamina', 'skillPoints', 'potential', 'pstats', 'learnedSkills', 'skillBar', 'inventory', 'equipment', 'wallet', 'guild', 'rank', 'guildContrib', 'guildPaid', 'autoCfg', 'party', 'faction', 'milestonesClaimed', 'sect', 'pet', 'stats', 'ach', 'look', 'created', 'dungeon', 'quests', 'pk', 'mapId', 'mounted', 'chest', 'lastTown'];
  const store = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
  // Mỗi bước nâng đúng một phiên bản; thêm bước mới ở cuối khi đổi định dạng.
  const STEPS = {
    5: o => Object.assign(o, { v: 6 }), // v6: 10 ô trang bị (thắt lưng, hộ uyển, ngọc bội) + hệ ngũ hành từng món (gắn khi nạp)
    4: o => { const ls = Object.assign({}, o.learnedSkills); let back = 0; for (const k of Object.keys(ls)) if (!(G.Data.Skills && G.Data.Skills[k])) { back += ls[k] > 0 ? ls[k] : 0; delete ls[k]; } // v5: võ công môn phái chia lộ tuyến theo binh khí — chiêu cũ bị bỏ, hoàn điểm để học lại
      return Object.assign(o, { v: 5, learnedSkills: ls, skillPoints: (o.skillPoints || 0) + back, skillBar: Array.isArray(o.skillBar) ? o.skillBar.map(k => (k && ls[k] ? k : null)) : o.skillBar }); },
    3: o => { const ls = Object.assign({ quyen_0: 1, con_0: 1, dao_0: 1, chung_0: 1 }, o.learnedSkills); return Object.assign(o, { v: 4, learnedSkills: ls, potential: 5 * (o.level || 1), pstats: { str: 0, agi: 0, vit: 0, spi: 0 } }); }, // v4: điểm tiềm năng (5 mỗi cấp, tính bù cho nhân vật cũ) + bốn võ công cơ bản học sẵn
    2: o => Object.assign(o, { v: 3 }), // v3: rương chứa đồ + thành trì gần nhất (hai trường mới được làm sạch khi nạp)
    1: o => Object.assign(o, { v: 2 }), // v2: ngoại hình, phó bản, thú cưng, thành tựu (đã được làm sạch khi nạp)
  };
  S.migrate = function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o) || !Number.isInteger(o.v) || o.v < 1 || o.v > S.VERSION) return null;
    while (o.v < S.VERSION) o = STEPS[o.v](o);
    return o;
  };
  S.serialize = function (p) {
    const o = { v: S.VERSION }; for (const k of FIELDS) o[k] = p[k]; o.tile = { x: p.tile.x, y: p.tile.y };
    return JSON.stringify(o);
  };
  S.save = function (p, storage) {
    try { const s = storage || store(); if (!s) return false; s.setItem(S.KEY, S.serialize(p)); return true; } catch (e) { return false; }
  };
  S.clear = function (storage) { try { (storage || store()).removeItem(S.KEY); } catch (e) { /* storage unavailable */ } };
  S.fromJSON = function (raw) {
    try {
      let o = S.migrate(JSON.parse(raw));
      if (!o || !Number.isInteger(o.level) || o.level < 1 || o.level > G.Const.MAXLV) return null;
      const d = new G.Entities.Player();
      if (!Array.isArray(o.inventory) || o.inventory.length !== G.Const.BAG) o.inventory = d.inventory;
      if (!Array.isArray(o.skillBar) || o.skillBar.length !== 9) o.skillBar = d.skillBar;
      if (!o.equipment || typeof o.equipment !== 'object') o.equipment = d.equipment;
      for (const k of G.Entities.SLOTS) if (!(k in o.equipment)) o.equipment[k] = null;
      for (const k of Object.keys(o.equipment)) G.Forge.clean(o.equipment[k]);
      for (const s of o.inventory) G.Forge.clean(s);
      o.chest = G.Chest.sanitize(o.chest); if (!(G.Data.Maps[o.lastTown] && G.Data.Maps[o.lastTown].town)) o.lastTown = 'duongchau';
      if (!o.wallet || typeof o.wallet !== 'object') o.wallet = d.wallet;
      for (const k of ['luong', 'xu', 'kimBinh']) if (!(o.wallet[k] >= 0)) o.wallet[k] = 0;
      if (o.sect && !G.Data.Sects[o.sect]) o.sect = null;
      { const K = G.Stats.KEYS, cap = G.Stats.PER_LEVEL * o.level, st = {}; let tot = 0; for (const k of K) { const v = Math.floor(o.pstats && o.pstats[k]); st[k] = v > 0 ? v : 0; tot += st[k]; }
        if (tot > cap) { for (const k of K) st[k] = 0; tot = 0; } o.pstats = st; const pt = Math.floor(o.potential); o.potential = pt >= 0 ? Math.min(pt, cap - tot) : cap - tot; }
      if (!o.guild || !G.Guild.GUILDS.some(g => g.name === o.guild)) { o.guild = null; o.rank = null; o.guildContrib = 0; o.guildPaid = ''; } else { o.guildContrib = Number.isFinite(o.guildContrib) && o.guildContrib > 0 ? Math.floor(o.guildContrib) : 0; o.guildPaid = typeof o.guildPaid === 'string' ? o.guildPaid.slice(0, 10) : ''; o.rank = G.Guild.RANK_STEPS.some(s => s.rank === o.rank) ? o.rank : G.Guild.rankFor(o.guildContrib); }
      o.quests = G.Quests.sanitize(o.quests); o.pet = G.Pets.clean(o.pet); Object.assign(o, G.Achievements.sanitize(o));
      o.dungeon = G.Dungeon.sanitize(o.dungeon); o.autoCfg = G.Auto ? G.Auto.sanitize(o.autoCfg) : null; o.party = G.Party ? G.Party.sanitize(o.party) : null;
      const nm = G.Create.validateName(o.name); o.name = nm.ok ? nm.name : (typeof o.name === 'string' && o.name === d.name ? o.name : d.name);
      o.look = G.Create.validateLook(o.look) ? o.look : G.Create.defaults(); o.created = o.created === true;
      if (!G.Data.Maps[o.mapId] || G.Data.Maps[o.mapId].battleground) { o.mapId = 'duongchau'; o.tile = G.Data.Maps.duongchau.spawn; }
      if (!o.tile || !G.Data.Maps[o.mapId] || !(o.tile.x >= 0)) o.tile = G.Data.Maps[o.mapId].spawn;
      const clean = {}; for (const k of FIELDS.concat('tile')) if (o[k] !== undefined) clean[k] = o[k];
      return new G.Entities.Player(clean);
    } catch (e) { return null; }
  };
  S.load = function (storage) {
    try { const s = storage || store(); if (!s) return null; const raw = s.getItem(S.KEY); return raw ? S.fromJSON(raw) : null; } catch (e) { return null; }
  };
  // Xuất/nhập: chuỗi base64 một dòng, an toàn khi sao chép dán.
  const b64 = { enc: s => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64')), dec: s => (typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString('utf8')) };
  S.exportString = p => b64.enc(S.serialize(p));
  S.importString = function (str) {
    if (typeof str !== 'string') return null; const t = str.replace(/\s+/g, ''); if (!/^[A-Za-z0-9+/=]{16,}$/.test(t)) return null;
    try { return S.fromJSON(b64.dec(t)); } catch (e) { return null; }
  };
  S.applyImport = function (str, storage) {
    const p = S.importString(str); if (!p) return false; return S.save(p, storage);
  };
  S.startAutosave = function (getPlayer, everySec) {
    if (typeof setInterval === 'undefined') return null;
    return setInterval(() => { const p = getPlayer(); if (p) S.save(p); }, (everySec || 10) * 1000);
  };
})();
