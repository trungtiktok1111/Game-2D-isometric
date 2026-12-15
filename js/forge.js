(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const F = G.Forge = {};
  const items = () => G.Data.Items;
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  F.MAXPLUS = 10; F.SAFE = 4; F.PROTECT = 3;
  F.SLOTS = ['weapon', 'helmet', 'armor', 'belt', 'boots', 'bracer', 'necklace', 'pendant', 'ring1', 'ring2'];
  const RATES = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.12];
  F.rate = plus => RATES[U.clamp(plus, 0, RATES.length - 1)];
  F.cost = (plus, it) => ({ stone: plus + 1, luong: Math.round((plus + 1) * 150 * (1 + Math.floor(((it && it.reqLevel) || 1) / 10))) });
  F.sockCost = it => 300 * ((it && it.gem && it.gem.tier) || 1);
  F.clean = function (e) {
    if (!e) return e;
    e.plus = Number.isInteger(e.plus) ? U.clamp(e.plus, 0, F.MAXPLUS) : 0; if (!e.plus) delete e.plus;
    if (e.gem && !(items()[e.gem] && items()[e.gem].type === 'gem')) e.gem = null; if (e.gem === undefined) delete e.gem;
    if (e.el !== undefined && !G.NguHanh.ELEMENTS.includes(e.el)) delete e.el; G.NguHanh.stamp(e);   // hệ ngũ hành hợp lệ, món cũ chưa có thì gắn
    return e;
  };
  const get = (p, slot) => {
    if (!F.SLOTS.includes(slot) && slot !== 'mount') return { reason: 'type' };
    const e = p.equipment[slot]; if (!e) return { reason: 'empty' };
    if (slot === 'mount') return { reason: 'type' };
    return { e };
  };
  F.enhance = function (p, slot, opts) {
    const g = get(p, slot); if (!g.e) return { ok: false, reason: g.reason };
    const e = g.e, it = items()[e.id], plus = e.plus || 0, protect = !!(opts && opts.protect);
    if (plus >= F.MAXPLUS) return { ok: false, reason: 'max' };
    const cost = F.cost(plus, it), inv = G.Inventory, needsProtect = protect && plus > F.SAFE;
    if (inv.count(p, 'huyen_tinh') < cost.stone) return { ok: false, reason: 'stone', cost };
    if (G.Economy.balance(p, 'luong') < cost.luong) return { ok: false, reason: 'funds', cost };
    if (needsProtect && inv.count(p, 'manh_sach_ren') < F.PROTECT) return { ok: false, reason: 'scroll', cost };
    G.Economy.spend(p, 'luong', cost.luong); take(p, 'huyen_tinh', cost.stone);
    const success = U.rand() < F.rate(plus); let dropped = false;
    if (success) e.plus = plus + 1;
    else if (plus > F.SAFE) {
      if (needsProtect) take(p, 'manh_sach_ren', F.PROTECT); else { e.plus = plus - 1; dropped = true; }
    }
    if (!e.plus) delete e.plus;
    G.Events.emit('equipChanged', {}); G.Events.emit('inventoryChanged', {}); G.Events.emit('forged', { slot, success, plus: e.plus || 0, item: e.id });
    say(success ? `Cường hóa thành công! ${it.name} lên +${e.plus}.` : (dropped ? `Cường hóa thất bại, ${it.name} tụt xuống +${e.plus || 0}.` : 'Cường hóa thất bại, nguyên liệu bị mất.'), success ? '#7be07b' : '#ff6a5a');
    return { ok: true, success, dropped, plus: e.plus || 0, cost };
  };
  function take(p, id, n) {
    for (let i = 0; i < p.inventory.length && n > 0; i++) { const s = p.inventory[i]; if (s && s.id === id) { const t = Math.min(s.qty, n); G.Inventory.remove(p, i, t); n -= t; } }
  }
  F.socket = function (p, slot, gemId) {
    const g = get(p, slot); if (!g.e) return { ok: false, reason: g.reason };
    const gi = items()[gemId]; if (!gi || gi.type !== 'gem' || G.Inventory.count(p, gemId) < 1) return { ok: false, reason: 'gem' };
    const cost = F.sockCost(gi); if (!G.Economy.spend(p, 'luong', cost)) return { ok: false, reason: 'funds', cost };
    take(p, gemId, 1); const replaced = g.e.gem || null; g.e.gem = gemId;
    G.Events.emit('equipChanged', {}); G.Events.emit('inventoryChanged', {}); G.Events.emit('gemSocketed', { slot, gem: gemId });
    say(`Đã khảm ${gi.name} vào ${items()[g.e.id].name}.`, '#7be07b');
    return { ok: true, replaced, cost };
  };
  F.combine = function (p, gemId) {
    const gi = items()[gemId]; if (!gi || gi.type !== 'gem') return { ok: false, reason: 'gem' };
    if (gi.gem.tier >= 3) return { ok: false, reason: 'top' };
    if (G.Inventory.count(p, gemId) < 3) return { ok: false, reason: 'count' };
    const next = `ngoc_${gi.gem.kind}_${gi.gem.tier + 1}`, snap = JSON.stringify(p.inventory);
    take(p, gemId, 3);
    if (!G.Inventory.add(p, next, 1)) { p.inventory = JSON.parse(snap); G.Events.emit('inventoryChanged', {}); return { ok: false, reason: 'bagFull' }; }
    say(`Ghép được ${items()[next].name}.`, '#7be07b'); return { ok: true, item: next };
  };
})();
