(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const CUR = ['luong', 'xu', 'kimBinh'];
  const X = G.Economy = {};
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  X.CUR = CUR;
  X.CURNAME = { luong: 'Ng.lượng', xu: 'Xu', kimBinh: 'Kim Bính' };
  X.balance = (p, c) => p.wallet[c] || 0;
  X.earn = (p, c, n) => { if (!CUR.includes(c) || !(n > 0)) return; p.wallet[c] = (p.wallet[c] || 0) + Math.floor(n); G.Events.emit('walletChanged', { cur: c }); };
  X.spend = (p, c, n) => {
    if (!CUR.includes(c) || !(n > 0) || X.balance(p, c) < n) return false;
    p.wallet[c] -= n; G.Events.emit('walletChanged', { cur: c }); return true;
  };
  X.priceOf = (entry) => entry.price != null ? entry.price : G.Data.Items[entry.item].price;
  X.buy = function (p, shopId, itemId, qty = 1) {
    const shop = G.Data.Shops[shopId], e = shop && shop.stock.find(s => s.item === itemId);
    if (!e || qty < 1) return { ok: false, reason: 'unknown' };
    const total = X.priceOf(e) * qty;
    if (!X.spend(p, e.cur, total)) return { ok: false, reason: 'funds' };
    if (!G.Inventory.add(p, itemId, qty)) { X.earn(p, e.cur, total); return { ok: false, reason: 'bagFull' }; }
    G.Travel.touch(p, G.Map.current && G.Map.current.id); return { ok: true, paid: total, cur: e.cur };
  };
  X.sell = function (p, index, qty = 1) {
    const s = p.inventory[index]; if (!s || s.qty < qty || qty < 1 || G.Data.Items[s.id].noSell) return { ok: false, gained: 0 };
    const gained = Math.floor(G.Data.Items[s.id].price * 0.25 * qty);
    G.Inventory.remove(p, index, qty); X.earn(p, 'luong', gained); G.Travel.touch(p, G.Map.current && G.Map.current.id); return { ok: true, gained };
  };

  let nextId = 1;
  X.Market = {
    listings: [], timer: 0,
    appraise(it, slot) { const f = slot && slot.dur != null && it.durability ? slot.dur / it.durability : 1; return Math.max(1, Math.round(it.price * 0.6 * f)); },
    list(p, index, price, cur, qty = 1) {
      const s = p.inventory[index];
      if (!s || !CUR.includes(cur) || !(price > 0) || qty < 1 || s.qty < qty || G.Data.Items[s.id].noSell) return { ok: false, reason: 'invalid' };
      if (X.Market.listings.length >= 30) return { ok: false, reason: 'full' };
      const l = { id: nextId++, seller: p.name, sellerRef: p, item: s.id, qty, dur: s.dur, price: Math.floor(price), cur };
      G.Inventory.remove(p, index, qty); G.Travel.touch(p, G.Map.current && G.Map.current.id); X.Market.listings.push(l); G.Events.emit('marketChanged', {}); return { ok: true, id: l.id };
    },
    buy(p, id) {
      const L = X.Market.listings, i = L.findIndex(l => l.id === id); if (i < 0) return { ok: false, reason: 'gone' };
      const l = L[i]; if (l.sellerRef === p) return { ok: false, reason: 'own' };
      if (!X.spend(p, l.cur, l.price)) return { ok: false, reason: 'funds' };
      if (!G.Inventory.add(p, l.item, l.qty, l.dur)) { X.earn(p, l.cur, l.price); return { ok: false, reason: 'bagFull' }; }
      L.splice(i, 1); if (l.sellerRef) X.earn(l.sellerRef, l.cur, Math.floor(l.price * 0.95));
      G.Events.emit('marketChanged', {}); return { ok: true };
    },
    cancel(p, id) {
      const L = X.Market.listings, i = L.findIndex(l => l.id === id); if (i < 0) return { ok: false, reason: 'gone' };
      const l = L[i]; if (l.sellerRef !== p) return { ok: false, reason: 'notyours' };
      if (!G.Inventory.add(p, l.item, l.qty, l.dur)) return { ok: false, reason: 'bagFull' };
      L.splice(i, 1); G.Events.emit('marketChanged', {}); return { ok: true };
    },
    tickBots(dt, player) {
      const M = X.Market; M.timer -= dt; if (M.timer > 0) return; M.timer = 4 + U.rand() * 6;
      const L = M.listings, names = ['TieuPham', 'LaoMap', 'StoneCold', 'BumVyy', 'KiemKhach', 'DaoHoaNhi'];
      if (U.rand() < 0.55 && L.length < 30) {
        const pool = Object.values(G.Data.Items).filter(i => i.type !== 'chest');
        const it = U.pick(pool);
        L.push({ id: nextId++, seller: U.pick(names), sellerRef: null, item: it.id, qty: it.stack > 1 ? U.randInt(1, 10) : 1, dur: it.durability, price: Math.max(1, Math.round(it.price * (0.8 + U.rand() * 0.8))), cur: 'luong' });
      } else if (L.length) {
        const mine = player ? L.filter(l => l.sellerRef === player) : [];
        const target = mine.length && U.chance(0.3) ? mine[0] : U.pick(L.filter(l => l.sellerRef !== player).concat(mine.length ? [] : L));
        if (target) {
          L.splice(L.indexOf(target), 1);
          if (target.sellerRef) { X.earn(target.sellerRef, target.cur, Math.floor(target.price * 0.95)); say(`${U.pick(names)} đã mua ${G.Data.Items[target.item].name} của bạn.`, '#ffd24a'); }
        }
      }
      G.Events.emit('marketChanged', {});
    },
  };
})();
