(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const I = G.Inventory = {};
  const items = () => G.Data.Items;
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const SLOT_OF = { weapon: 'weapon', helmet: 'helmet', armor: 'armor', boots: 'boots', necklace: 'necklace', mount: 'mount' };

  I.attrs = p => ({ strength: 5 + p.level * 3, internal: 5 + p.level * 2 });
  I.findItem = (p, id) => p.inventory.findIndex(s => s && s.id === id);
  I.count = (p, id) => p.inventory.reduce((n, s) => n + (s && s.id === id ? s.qty : 0), 0);

  I.add = function (p, id, qty = 1, dur) {
    const it = items()[id]; if (!it || qty < 1) return false;
    const stack = it.stack || 1; let cap = 0;
    for (const s of p.inventory) cap += s === null ? stack : (s.id === id ? stack - s.qty : 0);
    if (cap < qty) { G.Events.emit('bagFull', { id }); return false; }
    let left = qty;
    for (const s of p.inventory) if (s && s.id === id && s.qty < stack && left > 0) { const t = Math.min(stack - s.qty, left); s.qty += t; left -= t; }
    for (let i = 0; i < p.inventory.length && left > 0; i++) if (p.inventory[i] === null) { const t = Math.min(stack, left); p.inventory[i] = { id, qty: t }; if (it.durability) p.inventory[i].dur = dur != null ? dur : it.durability; left -= t; }
    G.Events.emit('inventoryChanged', {});
    return true;
  };
  I.remove = function (p, index, qty = 1) {
    const s = p.inventory[index]; if (!s || s.qty < qty) return false;
    s.qty -= qty; if (s.qty <= 0) p.inventory[index] = null;
    G.Events.emit('inventoryChanged', {}); return true;
  };
  function slotFor(p, it) {
    if (it.type === 'ring') return !p.equipment.ring1 ? 'ring1' : !p.equipment.ring2 ? 'ring2' : 'ring1';
    return SLOT_OF[it.type] || null;
  }
  I.equip = function (p, index) {
    const s = p.inventory[index]; if (!s) return { ok: false, reason: 'type' };
    const it = items()[s.id], slot = slotFor(p, it); if (!slot) return { ok: false, reason: 'type' };
    const a = I.attrs(p);
    if (p.level < (it.reqLevel || 1)) return { ok: false, reason: 'level' };
    if (a.strength < (it.reqStrength || 0)) return { ok: false, reason: 'strength' };
    if (a.internal < (it.reqInternal || 0)) return { ok: false, reason: 'internal' };
    const old = p.equipment[slot];
    p.equipment[slot] = { id: s.id, dur: s.dur != null ? s.dur : it.durability };
    p.inventory[index] = old ? { id: old.id, qty: 1, dur: old.dur } : null;
    G.Events.emit('inventoryChanged', {}); G.Events.emit('equipChanged', {});
    return { ok: true, slot };
  };
  I.unequip = function (p, slot) {
    const e = p.equipment[slot]; if (!e) return false;
    const i = p.inventory.indexOf(null); if (i < 0) { G.Events.emit('bagFull', {}); return false; }
    p.inventory[i] = { id: e.id, qty: 1, dur: e.dur }; p.equipment[slot] = null;
    if (slot === 'mount') p.mounted = false;
    p.hp = Math.min(p.hp, p.maxHp()); p.mp = Math.min(p.mp, p.maxMp());
    G.Events.emit('inventoryChanged', {}); G.Events.emit('equipChanged', {}); return true;
  };
  I.bonus = function (p) {
    const b = { dmgMin: 0, dmgMax: 0, def: 0, hp: 0, mp: 0, accuracy: 0, stun: 0, element: null };
    for (const [slot, e] of Object.entries(p.equipment)) {
      if (!e || e.dur <= 0 || slot === 'mount') continue;
      const it = items()[e.id];
      b.dmgMin += it.dmgMin || 0; b.dmgMax += it.dmgMax || 0; b.def += it.def || 0; b.hp += it.hpBonus || 0; b.mp += it.mpBonus || 0; b.accuracy += it.accuracy || 0; b.stun += it.stun || 0;
      if (slot === 'weapon') b.element = it.element;
    }
    return b;
  };
  I.wear = function (p) { const w = p.equipment.weapon; if (w && w.dur > 0) w.dur = Math.max(0, w.dur - 0.05); };
  I.tooltip = function (it, slot) {
    const L = [], dur = slot && slot.dur != null ? slot.dur : it.durability;
    if (it.element) L.push('Thuộc tính Ngũ hành: ' + G.Data.Elements[it.element]);
    if (it.dmgMin !== undefined) { L.push('Sát thương nhỏ nhất: ' + it.dmgMin + ' điểm'); L.push('Sát thương lớn nhất: ' + it.dmgMax + ' điểm'); }
    if (it.accuracy) L.push('Tỉ lệ công kích chính xác: +' + Math.round(it.accuracy * 100) + '%');
    if (it.def) L.push('Phòng thủ: +' + it.def);
    if (it.hpBonus) L.push('Sinh lực tối đa: +' + it.hpBonus + ' điểm');
    if (it.mpBonus) L.push('Nội lực tối đa: +' + it.mpBonus + ' điểm');
    if (it.stun) L.push('Thời gian choáng: -' + Math.round(it.stun * 100) + '%');
    if (it.durability) L.push('Độ bền: ' + Math.ceil(dur) + '/' + it.durability);
    if (it.reqLevel) L.push('Yêu cầu cấp: ' + it.reqLevel);
    if (it.reqStrength) L.push('Yêu cầu sức mạnh: ' + it.reqStrength + ' điểm');
    if (it.reqInternal) L.push('Yêu cầu nội lực: ' + it.reqInternal + ' điểm');
    if (it.desc) L.push(it.desc);
    return { title: it.name, lines: L };
  };
  I.useItem = function (p, index) {
    const s = p.inventory[index]; if (!s) return { ok: false, reason: 'empty' };
    const it = items()[s.id];
    if (it.type === 'potion') {
      if (it.heal.hp) p.hp = Math.min(p.maxHp(), p.hp + it.heal.hp);
      if (it.heal.mp) p.mp = Math.min(p.maxMp(), p.mp + it.heal.mp);
      I.remove(p, index, 1); return { ok: true };
    }
    if (it.type === 'chest') {
      const pool = Object.values(items()).filter(x => ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'].includes(x.type) && (x.reqLevel || 1) <= 40);
      const r = U.rand(); let id, qty = 1;
      if (r < 0.5) { id = 'huyen_tinh'; qty = U.randInt(2, 6); } else if (r < 0.75) { id = U.pick(['hp_potion', 'mp_potion']); qty = U.randInt(5, 15); } else if (r < 0.97) id = U.pick(pool).id; else id = 'ngua_xich_tho';
      if (p.inventory.indexOf(null) < 0) { G.Events.emit('bagFull', {}); say('Túi đầy, không thể mở rương.', '#ffd24a'); return { ok: false, reason: 'bagFull' }; }
      I.remove(p, index, 1);
      I.add(p, id, qty);
      p.wallet.luong += U.randInt(300, 1500);
      say('Mở rương nhận được ' + items()[id].name + ' x' + qty + '.', '#ffd24a'); return { ok: true, item: id, qty };
    }
    return I.equip(p, index);
  };

  G.Mount = {
    toggle(p) { if (!p.equipment.mount) { p.mounted = false; return false; } p.mounted = !p.mounted; return p.mounted; },
    speedMultiplier: p => (p.mounted && p.equipment.mount) ? 1.6 : 1,
  };
})();
