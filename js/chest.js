(function () {
  const G = globalThis.Game;
  const C = G.Chest = { REACH: 6 };
  const items = () => G.Data.Items;
  C.REASON = { far: 'Chỉ gửi/lấy đồ được ở điểm Rương Chứa Đồ (thôn, thành trì, môn phái).', full: 'Rương đã đầy.', bagFull: 'Túi đầy, không lấy ra được.', invalid: 'Không có món đồ đó.' };
  C.count = (p, id) => p.chest.reduce((n, s) => n + (s && s.id === id ? s.qty : 0), 0);
  // người chơi phải đứng gần một NPC "Rương Chứa Đồ" trên bản đồ hiện tại
  C.nearChest = function (p) {
    const m = G.Map.current; if (!m || p.mapId !== m.id) return false;
    return (m.npcs || []).some(n => n.id === 'ruong_chua_do' && Math.max(Math.abs(n.x - p.tile.x), Math.abs(n.y - p.tile.y)) <= C.REACH);
  };
  const mods = (to, from) => { if (from.dur != null) to.dur = from.dur; if (from.plus > 0) to.plus = from.plus; if (from.gem) to.gem = from.gem; if (from.el) to.el = from.el; return to; };
  const plain = s => s.plus == null && !s.gem;
  // chuyển qty món ở from[i] sang to; trộn chồng chỉ khi món không có cường hóa/ngọc/độ bền riêng
  function move(from, i, to, qty) {
    const s = from[i], it = items()[s.id], stack = it.stack || 1, mergeable = plain(s) && !it.durability; let cap = 0;
    for (const t of to) cap += t === null ? stack : (mergeable && t.id === s.id && plain(t) ? stack - t.qty : 0);
    if (cap < qty) return false;
    let left = qty;
    if (mergeable) for (const t of to) if (t && t.id === s.id && plain(t) && t.qty < stack && left > 0) { const n = Math.min(stack - t.qty, left); t.qty += n; left -= n; }
    for (let k = 0; k < to.length && left > 0; k++) if (to[k] === null) { const n = Math.min(stack, left); to[k] = mods({ id: s.id, qty: n }, s); left -= n; }
    s.qty -= qty; if (s.qty <= 0) from[i] = null; return true;
  }
  C.deposit = function (p, index, qty = 1) {
    const s = p.inventory[index]; if (!s || !(qty >= 1) || s.qty < qty) return { ok: false, reason: 'invalid' };
    if (!C.nearChest(p)) return { ok: false, reason: 'far' };
    if (!move(p.inventory, index, p.chest, qty)) return { ok: false, reason: 'full' };
    G.Travel.touch(p, p.mapId); G.Events.emit('inventoryChanged', {}); G.Events.emit('chestChanged', {}); return { ok: true };
  };
  C.withdraw = function (p, index, qty = 1) {
    const s = p.chest[index]; if (!s || !(qty >= 1) || s.qty < qty) return { ok: false, reason: 'invalid' };
    if (!C.nearChest(p)) return { ok: false, reason: 'far' };
    if (!move(p.chest, index, p.inventory, qty)) return { ok: false, reason: 'bagFull' };
    G.Travel.touch(p, p.mapId); G.Events.emit('inventoryChanged', {}); G.Events.emit('chestChanged', {}); return { ok: true };
  };
  C.sanitize = function (arr) {
    const out = Array(G.Const.CHEST).fill(null); if (!Array.isArray(arr)) return out;
    for (let i = 0; i < out.length && i < arr.length; i++) {
      const s = arr[i], it = s && typeof s === 'object' ? items()[s.id] : null; if (!it || !(s.qty >= 1)) continue;
      const e = { id: s.id, qty: Math.min(it.stack || 1, Math.floor(s.qty)) }; if (Number.isFinite(s.dur) && it.durability) e.dur = Math.max(0, Math.min(it.durability, s.dur));
      if (s.plus != null) e.plus = s.plus; if (s.gem != null) e.gem = s.gem; if (s.el != null) e.el = s.el; out[i] = G.Forge.clean(e);
    }
    return out;
  };
})();
