(function () {
  const G = globalThis.Game;
  const C = G.Create = {};
  C.HAIR = ['#1a1612', '#4a3020', '#8a5a2a', '#c9a247', '#a0a0a8', '#7a2a2a'];
  C.ROBE = ['#ece4cc', '#8fb4d8', '#a8d08a', '#d8a0a0', '#b8a0d8', '#d8c070'];
  C.SKIN = ['#f0d0b0', '#e0b890', '#b88a60', '#8a6040'];
  C.STYLES = 3;
  C.NAME_MIN = 2; C.NAME_MAX = 12;
  C.defaults = () => ({ hair: C.HAIR[0], robe: C.ROBE[0], skin: C.SKIN[0], hairStyle: 0 });
  C.validateName = function (raw) {
    if (typeof raw !== 'string') return { ok: false, reason: 'short' };
    const name = raw.trim().replace(/\s+/g, ' ');
    if (name.length < C.NAME_MIN) return { ok: false, reason: 'short' };
    if (name.length > C.NAME_MAX) return { ok: false, reason: 'long' };
    if (!/^[\p{L}\p{N} ]+$/u.test(name)) return { ok: false, reason: 'chars' };
    if (G.Guild && G.Guild.NAMES.some(n => n.toLowerCase() === name.toLowerCase())) return { ok: false, reason: 'taken' };
    return { ok: true, name };
  };
  C.OUTFITS = ['basic'].concat(Object.keys(G.Data.Sprites || {}));
  C.GENDERS = ['nam', 'nu'];
  C.validateLook = l => !!l && typeof l === 'object' && (l.outfit === undefined || C.OUTFITS.includes(l.outfit)) && (l.gender === undefined || C.GENDERS.includes(l.gender)) && C.HAIR.includes(l.hair) && C.ROBE.includes(l.robe) && C.SKIN.includes(l.skin) && Number.isInteger(l.hairStyle) && l.hairStyle >= 0 && l.hairStyle < C.STYLES;
  C.NAME_MSG = { short: `Tên cần ít nhất ${C.NAME_MIN} ký tự.`, long: `Tên tối đa ${C.NAME_MAX} ký tự.`, chars: 'Tên chỉ gồm chữ, số và khoảng trắng.', taken: 'Tên này đã có người dùng, hãy chọn tên khác.' };
  C.make = function (o) {
    const v = C.validateName(o && o.name); if (!v.ok) return null;
    const p = new G.Entities.Player({ name: v.name, look: C.validateLook(o.look) ? Object.assign({}, o.look) : C.defaults(), faction: o.faction === 'Kim' ? 'Kim' : 'Tong', created: true,
      mapId: 'lang_hoa_binh', lastTown: 'lang_hoa_binh', tile: Object.assign({}, G.Data.Maps.lang_hoa_binh.spawn) });
    G.Inventory.add(p, 'kiem_go', 1); G.Inventory.add(p, 'hp_potion', 5);
    const i = G.Inventory.findItem(p, 'kiem_go'); if (i >= 0) G.Inventory.equip(p, i);
    return p;
  };
})();
