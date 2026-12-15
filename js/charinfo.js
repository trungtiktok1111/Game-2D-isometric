(function () {
  // Hồ sơ nhân vật (người chơi, bot, đồng đội): cấp, bang, môn phái, vị trí và trang bị.
  // Bot không có túi đồ thật nên trang bị được sinh ổn định từ tên + cấp: cùng một người luôn mặc đúng bộ đó.
  const G = globalThis.Game, D = G.Data, E = G.Entities;
  const CI = G.CharInfo = {};
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const TYPE = { weapon: 'weapon', helmet: 'helmet', armor: 'armor', belt: 'belt', boots: 'boots', bracer: 'bracer', necklace: 'necklace', pendant: 'pendant', ring1: 'ring', ring2: 'ring', mount: 'mount' };
  CI.LABEL = { weapon: 'Vũ khí', helmet: 'Mũ', armor: 'Trang phục', belt: 'Thắt lưng', boots: 'Giày', bracer: 'Hộ uyển', necklace: 'Dây chuyền', pendant: 'Ngọc bội', ring1: 'Nhẫn trên', ring2: 'Nhẫn dưới', mount: 'Ngựa' };
  CI.hash = hash;
  let byType = null;
  const pool = type => {
    if (!byType) { byType = {}; for (const it of Object.values(D.Items)) (byType[it.type] = byType[it.type] || []).push(it); for (const k in byType) byType[k].sort((a, b) => b.reqLevel - a.reqLevel || (a.id < b.id ? -1 : 1)); }
    return byType[type] || [];
  };
  CI.gear = function (name, level) {
    const out = {};
    for (const slot of E.SLOTS) {
      out[slot] = null;
      if (slot === 'mount') { if (level >= 30 && hash(name + 'm') % 3 === 0) out.mount = { id: hash(name + 'n') % 2 ? 'ngua_bach_long' : 'ngua_xich_tho', plus: 0 }; continue; }
      if (slot === 'ring2' && level < 30) continue;
      const c = pool(TYPE[slot]).filter(i => i.reqLevel <= level); if (!c.length) continue;
      const it = c[hash(name + slot) % Math.min(3, c.length)], canPlus = ['weapon', 'armor', 'helmet', 'boots'].includes(slot);
      out[slot] = { id: it.id, plus: canPlus ? hash(name + slot + '+') % (Math.min(9, Math.floor(level / 8)) + 1) : 0, dur: it.durability }; if (!it.element) out[slot].el = G.NguHanh.ELEMENTS[hash(name + slot + 'el') % 5];   // hệ cố định theo tên → xem lại vẫn y nguyên
    }
    return out;
  };
  CI.power = function (eq, level) {
    let s = (level || 1) * 10;
    for (const slot of E.SLOTS) { const e = eq && eq[slot]; if (!e) continue; const it = D.Items[e.id]; if (!it) continue; s += ((it.def || 0) + ((it.dmgMin || 0) + (it.dmgMax || 0)) + (it.hpBonus || 0) / 4) * (1 + 0.08 * (e.plus || 0)); }
    return Math.round(s);
  };
  CI.sectOf = (name, level) => { if (level < 10) return null; const ids = Object.keys(D.Sects); return ids[hash(name + 's') % ids.length]; };
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const mname = id => (D.Maps[id] && D.Maps[id].name) || '—';
  CI.whereHere = (S, tile) => ({ mapId: S.mapId, mapName: mname(S.mapId), tile: { x: tile.x, y: tile.y }, here: true, dist: S.player ? cheb(S.player.tile, tile) : 0, status: 'Cùng bản đồ với bạn' });
  const FACTION = { Tong: 'Phe Tống', Kim: 'Phe Kim' };
  CI.factionName = f => FACTION[f] || '—';
  const base = (kind, o, S) => {
    const sect = o.sect !== undefined ? o.sect : CI.sectOf(o.name, o.level);
    return Object.assign({ kind, name: o.name, level: o.level, faction: o.faction, guild: o.guild || null, rank: o.rank || null, sect, sectName: sect && D.Sects[sect] ? D.Sects[sect].name : null, hp: o.hp, maxHp: o.maxHp }, {});
  };
  // tên (không phân biệt hoa thường) -> hồ sơ; null nếu rỗng
  CI.profile = function (name, S) { const pr = profile0(name, S); if (pr) { pr.mapId = pr.where ? pr.where.mapId : null; pr.tile = pr.where ? pr.where.tile : null; } return pr; };
  function profile0(name, S) {
    const q = String(name == null ? '' : name).trim().toLowerCase(); if (!q) return null; const p = S && S.player; if (!p) return null;
    if (p.name.toLowerCase() === q) {
      const pr = base('player', { name: p.name, level: p.level, faction: p.faction, guild: p.guild, rank: p.rank, sect: p.sect || null, hp: p.hp, maxHp: p.maxHp ? p.maxHp() : p.hp }, S);
      pr.equipment = p.equipment; pr.power = CI.power(p.equipment, p.level); pr.where = CI.whereHere(S, p.tile); pr.where.status = 'Chính là bạn'; return pr;
    }
    const mem = G.Party && G.Party.find(p, q);
    if (mem) {
      const pr = base('party', mem, S); pr.equipment = CI.gear(mem.name, mem.level); pr.power = CI.power(pr.equipment, mem.level); pr.where = G.Party.where(p, mem, S); pr.member = mem;
      const ent = (S.bots || []).find(b => b.isParty && b.name === mem.name); if (ent) { pr.hp = ent.hp; pr.maxHp = ent.maxHp; } return pr;
    }
    const b = (S.bots || []).find(x => x.name.toLowerCase() === q);
    if (b) { const pr = base('bot', b, S); pr.equipment = CI.gear(b.name, b.level); pr.power = CI.power(pr.equipment, b.level); pr.where = CI.whereHere(S, b.tile); return pr; }
    // không thấy trong bản đồ này: dựng hồ sơ ổn định từ tên
    const h = hash(name), g = h % 4 < 3 ? G.Guild.GUILDS[h % 3] : null, level = 10 + (h >> 3) % 61;
    const pr = base('unknown', { name: String(name).trim(), level, faction: g ? g.faction : (h % 2 ? 'Tong' : 'Kim'), guild: g ? g.name : null, rank: g ? 'Bang Chúng' : null, hp: 100 + level * 20, maxHp: 100 + level * 20 }, S);
    pr.equipment = CI.gear(pr.name, level); pr.power = CI.power(pr.equipment, level); pr.where = null; return pr;
  }
  // các dòng trang bị để hiển thị
  CI.rows = pr => E.SLOTS.map(slot => { const e = pr.equipment && pr.equipment[slot], it = e && D.Items[e.id]; return { slot, label: CI.LABEL[slot], item: e || null, name: it ? it.name : '' }; });
})();
