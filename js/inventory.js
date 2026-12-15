(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const I = G.Inventory = {};
  const items = () => G.Data.Items;
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const SLOT_OF = { weapon: 'weapon', helmet: 'helmet', armor: 'armor', belt: 'belt', boots: 'boots', bracer: 'bracer', necklace: 'necklace', pendant: 'pendant', mount: 'mount' };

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
    for (let i = 0; i < p.inventory.length && left > 0; i++) if (p.inventory[i] === null) { const t = Math.min(stack, left); p.inventory[i] = { id, qty: t }; if (it.durability) p.inventory[i].dur = dur != null ? dur : it.durability; G.NguHanh.stamp(p.inventory[i]); left -= t; }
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
  // cường hóa (plus) và ngọc khảm (gem) đi theo món đồ khi mặc/tháo
  function withMods(to, from) { if (from.plus > 0) to.plus = from.plus; if (from.gem) to.gem = from.gem; if (from.el) to.el = from.el; return to; }   // hệ ngũ hành cũng đi theo món
  I.PLUS_STEP = 0.12;
  I.plusMul = plus => 1 + I.PLUS_STEP * (plus > 0 ? plus : 0);
  I.equip = function (p, index) {
    const s = p.inventory[index]; if (!s) return { ok: false, reason: 'type' };
    const it = items()[s.id], slot = slotFor(p, it); if (!slot) return { ok: false, reason: 'type' };
    const a = I.attrs(p);
    if (p.level < (it.reqLevel || 1)) return { ok: false, reason: 'level' };
    if (a.strength < (it.reqStrength || 0)) return { ok: false, reason: 'strength' };
    if (a.internal < (it.reqInternal || 0)) return { ok: false, reason: 'internal' };
    const old = p.equipment[slot];
    p.equipment[slot] = withMods({ id: s.id, dur: s.dur != null ? s.dur : it.durability }, s);
    p.inventory[index] = old ? withMods({ id: old.id, qty: 1, dur: old.dur }, old) : null;
    G.Events.emit('inventoryChanged', {}); G.Events.emit('equipChanged', {});
    return { ok: true, slot };
  };
  I.unequip = function (p, slot) {
    const e = p.equipment[slot]; if (!e) return false;
    const i = p.inventory.indexOf(null); if (i < 0) { G.Events.emit('bagFull', {}); return false; }
    p.inventory[i] = withMods({ id: e.id, qty: 1, dur: e.dur }, e); p.equipment[slot] = null;
    if (slot === 'mount') p.mounted = false;
    p.hp = Math.min(p.hp, p.maxHp()); p.mp = Math.min(p.mp, p.maxMp());
    G.Events.emit('inventoryChanged', {}); G.Events.emit('equipChanged', {}); return true;
  };
  I.bonus = function (p) {
    const b = { dmgMin: 0, dmgMax: 0, def: 0, hp: 0, mp: 0, accuracy: 0, stun: 0, element: null };
    for (const [slot, e] of Object.entries(p.equipment)) {
      if (!e || e.dur <= 0 || slot === 'mount') continue;
      const it = items()[e.id];
      const m = I.plusMul(e.plus);
      b.dmgMin += Math.round((it.dmgMin || 0) * m); b.dmgMax += Math.round((it.dmgMax || 0) * m); b.def += Math.round((it.def || 0) * m); b.hp += Math.round((it.hpBonus || 0) * m); b.mp += Math.round((it.mpBonus || 0) * m); b.accuracy += it.accuracy || 0; b.stun += it.stun || 0;
      const g = e.gem && items()[e.gem] && items()[e.gem].gem;
      if (g) { if (g.stat === 'dmg') { b.dmgMin += g.value; b.dmgMax += g.value; } else if (g.stat === 'acc') b.accuracy += g.value; else b[g.stat] += g.value; }
      if (slot === 'weapon') b.element = G.NguHanh.elementOf(e);
    }
    { const h = G.NguHanh.bonus(p); b.dmgMin += h.dmg; b.dmgMax += h.dmg; b.def += h.def; b.hp += h.hp; b.mp += h.mp; b.accuracy += h.acc; }   // thuộc tính ẩn đã kích hoạt
    for (const a of I.setBonuses(p)) {
      const x = a.bonus; b.def += x.def || 0; b.hp += x.hp || 0; b.mp += x.mp || 0; b.dmgMin += x.dmg || 0; b.dmgMax += x.dmg || 0;
    }
    return b;
  };
  // số món của từng bộ đang mặc (món hỏng không tính) và các mốc thưởng đã đạt
  I.setCounts = function (p) {
    const c = {}; for (const [slot, e] of Object.entries((p && p.equipment) || {})) { if (!e || e.dur <= 0 || slot === 'mount') continue; const it = items()[e.id]; if (it && it.set) c[it.set] = (c[it.set] || 0) + 1; }
    return c;
  };
  I.setBonuses = function (p) {
    const out = [], sets = G.Data.Sets || {}, c = I.setCounts(p);
    for (const [sid, n] of Object.entries(c)) for (const k of [2, 3]) if (n >= k && sets[sid]) out.push({ set: sid, n: k, bonus: sets[sid].bonus[k] });
    return out;
  };
  const setLabel = x => [x.def && `Phòng thủ +${x.def}`, x.hp && `Sinh lực +${x.hp}`, x.mp && `Nội lực +${x.mp}`, x.dmg && `Sát thương +${x.dmg}`].filter(Boolean).join(', ');
  // hao mòn vũ khí: chậm (một buổi cày dài không hỏng), báo khi còn 20% và khi hỏng; sửa ở Thợ Rèn (I.repair)
  I.WEAR = 0.01; I.REPAIR_RATE = 0.1;
  I.wear = function (p) {
    const w = p.equipment.weapon; if (!w || !(w.dur > 0)) return; const it = items()[w.id], max = (it && it.durability) || 0, was = w.dur;
    w.dur = Math.max(0, w.dur - I.WEAR); if (!max) return;
    if (w.dur <= 0) say(`Vũ khí ${it.name} đã hỏng! Mất hết chỉ số, hãy đến Thợ Rèn sửa.`, '#ff6a5a');
    else if (was > max * 0.2 && w.dur <= max * 0.2) say(`Vũ khí ${it.name} sắp hỏng (còn ${Math.ceil(w.dur)}/${max}), hãy đến Thợ Rèn sửa.`, '#ffd24a');
  };
  const worn = p => Object.entries((p && p.equipment) || {}).filter(([k, e]) => e && k !== 'mount' && items()[e.id] && items()[e.id].durability && e.dur != null && e.dur < items()[e.id].durability);
  I.repairCost = p => worn(p).reduce((s, [, e]) => { const it = items()[e.id]; return s + Math.ceil(it.price * I.REPAIR_RATE * (1 - e.dur / it.durability)); }, 0);
  I.repair = function (p) {
    const cost = I.repairCost(p); if (!cost) return { ok: true, cost: 0 };
    if (!G.Economy.spend(p, 'luong', cost)) return { ok: false, reason: 'funds', cost };
    for (const [, e] of worn(p)) e.dur = items()[e.id].durability;
    G.Events.emit('equipChanged', {}); return { ok: true, cost };
  };
  const GEMLAB = { dmg: 'Sát thương', def: 'Phòng thủ', hp: 'Sinh lực', mp: 'Nội lực', acc: 'Chính xác' };
  const gemLine = g => g.stat === 'acc' ? `${GEMLAB.acc} +${Math.round(g.value * 100)}%` : `${GEMLAB[g.stat]} +${g.value}`;
  I.gemLine = gemLine;
  I.tooltip = function (it, slot, who, eqSlot) {
    const L = [], dur = slot && slot.dur != null ? slot.dur : it.durability, m = I.plusMul(slot && slot.plus), R = v => Math.round(v * m);
    if (slot && slot.plus > 0) L.push('Cường hóa +' + slot.plus + ': chỉ số gốc ×' + m.toFixed(2));
    const el = G.NguHanh.elementOf(Object.assign({}, slot, { id: it.id })); if (el) L.push('Thuộc tính Ngũ hành: ' + G.Data.Elements[el]);
    if (it.dmgMin !== undefined) { L.push('Sát thương nhỏ nhất: ' + R(it.dmgMin) + ' điểm'); L.push('Sát thương lớn nhất: ' + R(it.dmgMax) + ' điểm'); }
    if (it.accuracy) L.push('Tỉ lệ công kích chính xác: +' + Math.round(it.accuracy * 100) + '%');
    if (it.def) L.push('Phòng thủ: +' + R(it.def));
    if (it.hpBonus) L.push('Sinh lực tối đa: +' + R(it.hpBonus) + ' điểm');
    if (it.mpBonus) L.push('Nội lực tối đa: +' + R(it.mpBonus) + ' điểm');
    if (it.stun) L.push('Thời gian choáng: -' + Math.round(it.stun * 100) + '%');
    if (it.durability) L.push('Độ bền: ' + Math.ceil(dur) + '/' + it.durability);
    if (it.reqLevel) L.push('Yêu cầu cấp: ' + it.reqLevel);
    if (it.reqStrength) L.push('Yêu cầu sức mạnh: ' + it.reqStrength + ' điểm');
    if (it.reqInternal) L.push('Yêu cầu nội lực: ' + it.reqInternal + ' điểm');
    if (it.gem) L.push(gemLine(it.gem));
    if (it.desc) L.push(it.desc);
    if (G.NguHanh.isGear(it)) {   // hai dòng ẩn: sáng khi món ở ô "mẹ" có hệ tương sinh
      const pl = who || (G.Main && G.Main.state && G.Main.state.player), eq = (pl && pl.equipment) || {};
      const at = eqSlot || Object.keys(eq).find(k => slot && eq[k] === slot) || (it.type === 'ring' ? 'ring1' : it.type);
      L.push('— Ngũ hành kích hoạt —'); for (const x of G.NguHanh.lines(pl, slot || { id: it.id }, at, !!eqSlot || eq[at] === slot)) L.push(x);
    }
    const set = it.set && G.Data.Sets && G.Data.Sets[it.set];
    if (set) {
      const pl = who || (G.Main && G.Main.state && G.Main.state.player), n = (I.setCounts(pl)[it.set]) || 0;
      L.push(`${set.name} (${n}/3)`); for (const k of [2, 3]) L.push(`${n >= k ? '✓' : '·'} (${k}) ${setLabel(set.bonus[k])}`);
    }
    if (slot && slot.gem && items()[slot.gem]) L.push('Khảm: ' + items()[slot.gem].name + ' (' + gemLine(items()[slot.gem].gem) + ')');
    return { title: (slot && slot.plus > 0 ? '+' + slot.plus + ' ' : '') + it.name, lines: L };
  };
  I.useItem = function (p, index) {
    const s = p.inventory[index]; if (!s) return { ok: false, reason: 'empty' };
    const it = items()[s.id];
    if (it.type === 'potion') {
      if (it.heal.hp) p.hp = Math.min(p.maxHp(), p.hp + it.heal.hp + Math.round((it.heal.pct || 0) * p.maxHp()));
      if (it.heal.mp) p.mp = Math.min(p.maxMp(), p.mp + it.heal.mp + Math.round((it.heal.pct || 0) * p.maxMp()));
      I.remove(p, index, 1); return { ok: true };
    }
    if (it.type === 'chest') {
      const pool = Object.values(items()).filter(x => G.Data.GearTypes.includes(x.type) && (x.reqLevel || 1) <= 40);
      const r = U.rand(); let id, qty = 1;
      if (r < 0.5) { id = 'huyen_tinh'; qty = U.randInt(2, 6); } else if (r < 0.75) { id = U.pick(['hp_potion', 'mp_potion']); qty = U.randInt(5, 15); } else if (r < 0.97) id = U.pick(pool).id; else id = 'ngua_xich_tho';
      if (p.inventory.indexOf(null) < 0) { G.Events.emit('bagFull', {}); say('Túi đầy, không thể mở rương.', '#ffd24a'); return { ok: false, reason: 'bagFull' }; }
      I.remove(p, index, 1);
      I.add(p, id, qty);
      p.wallet.luong += U.randInt(300, 1500);
      say('Mở rương nhận được ' + items()[id].name + ' x' + qty + '.', '#ffd24a'); return { ok: true, item: id, qty };
    }
    if (it.type === 'scroll') {
      const r = G.Travel.useScroll(p, p.mapId); if (!r.ok) { G.Travel.say(r.reason); return r; }
      G.Events.emit('travelRequest', { to: r.to, via: 'scroll' }); return r;
    }
    if (it.type === 'token') { G.Events.emit('openTele', {}); return { ok: true, opened: true }; }
    if (it.type === 'egg') {
      const r = G.Pets.hatch(p); if (!r.ok) { say('Đã có thú cưng đi theo, hãy thả nó trong bảng Thú Cưng trước.', '#ffd24a'); return r; }
      I.remove(p, index, 1); return { ok: true, pet: r.pet };
    }
    return I.equip(p, index);
  };

  G.Mount = {
    toggle(p) { if (!p.equipment.mount) { p.mounted = false; return false; } p.mounted = !p.mounted; return p.mounted; },
    speedMultiplier: p => (p.mounted && p.equipment.mount) ? 1.6 : 1,
  };
})();
