(function () {
  const G = globalThis.Game;
  const T = G.Travel = { COOLDOWN: 3000, now: () => Date.now(), last: -1e9 };
  const maps = () => G.Data.Maps, items = () => G.Data.Items;
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  T.REASON = {
    noItem: 'Bạn không có Hồi Thành Phù.', noToken: 'Bạn cần có Thông Thiên Lệnh trong túi (mua ở Tạp Hóa bằng Kim Bính).', unknown: 'Không có nơi này trên bản đồ.', here: 'Bạn đang ở đó rồi.',
    instance: 'Nơi này chỉ vào được qua sự kiện riêng, không dùng lệnh bài được.', busy: 'Đang ở phó bản/chiến trường, hãy rời trận trước đã.', cooldown: 'Dịch chuyển liên tục quá nhanh, chờ một chút.',
    level: 'Chưa đủ cấp để vào nơi này.', sect: 'Nơi này chỉ dành cho đệ tử môn phái tương ứng.', limit: 'Hôm nay bạn đã hết lượt vào phó bản.', active: 'Bạn đang trong một phó bản.',
  };
  const isInstance = id => { const m = maps()[id]; return !!m && (!!m.battleground || id === G.Dungeon.MAP); };
  T.reset = () => { T.last = -1e9; };
  T.towns = () => Object.values(maps()).filter(m => m.town).map(m => m.id);
  T.lastTown = p => (p && maps()[p.lastTown] && maps()[p.lastTown].town ? p.lastTown : 'duongchau');
  T.touch = (p, mapId) => { if (p && maps()[mapId] && maps()[mapId].town) p.lastTown = mapId; };
  // điều kiện vào bản đồ (ngoài lệnh bài): m.req = { level, sect }; phó bản có luật riêng của nó
  T.entryCheck = function (p, id) {
    const m = maps()[id]; if (!m) return { ok: false, reason: 'unknown' };
    if (m.battleground) return { ok: false, reason: 'instance' };
    if (id === G.Dungeon.MAP) { const c = G.Dungeon.canEnter(p); return c.ok ? { ok: true, dungeon: true } : { ok: false, reason: c.reason, need: c.reason === 'level' ? G.Dungeon.MIN_LEVEL : undefined }; }
    return T.gate(p, id);
  };
  // luật vào bản đồ thường (cấp, môn phái): dùng cho cả đi qua cổng lẫn lệnh bài
  T.gate = function (p, id) {
    const m = maps()[id], r = (m && m.req) || {};
    if (r.level && p.level < r.level) return { ok: false, reason: 'level', need: r.level };
    if (r.sect && p.sect !== r.sect) return { ok: false, reason: 'sect', need: r.sect };
    return { ok: true };
  };
  const cool = () => T.now() - T.last < T.COOLDOWN;
  const fail = (reason, extra) => Object.assign({ ok: false, reason }, extra);
  // đang đứng ngoài khu an toàn của chính bản đồ có thôn/thành/sơn môn giữa bãi quái: về thành là về lại giữa khu an toàn, không phải 'đang ở đó rồi'
  const outsideZone = (p, id) => { const z = maps()[id] && maps()[id].safeZone, t = p && p.tile; return !!(z && t && (t.x < z.x0 || t.x > z.x1 || t.y < z.y0 || t.y > z.y1)); };
  T.useScroll = function (p, here) {
    if (G.Inventory.count(p, 'hoi_thanh_phu') < 1) return fail('noItem');
    if (isInstance(here)) return fail('busy');
    const to = T.lastTown(p); if (to === here && !outsideZone(p, here)) return fail('here');
    if (cool()) return fail('cooldown');
    G.Inventory.remove(p, G.Inventory.findItem(p, 'hoi_thanh_phu'), 1); T.last = T.now(); return { ok: true, to };
  };
  T.tele = function (p, to, here) {
    if (G.Inventory.count(p, 'thong_thien_lenh') < 1) return fail('noToken');
    if (!maps()[to]) return fail('unknown');
    if (isInstance(here)) return fail('busy');
    if (to === here && !outsideZone(p, here)) return fail('here');
    const c = T.entryCheck(p, to); if (!c.ok) return fail(c.reason, { need: c.need });
    if (cool()) return fail('cooldown');
    T.last = T.now(); return { ok: true, to, dungeon: !!c.dungeon };
  };
  const mlv = m => { const l = (m.monsterSpawns || []).map(s => (G.Data.Monsters[s.monster] || {}).level).filter(Boolean); if (m.boss && G.Data.Bosses[m.boss]) l.push(G.Data.Bosses[m.boss].level); return l.length ? [Math.min(...l), Math.max(...l)] : null; };
  const KIND = m => (m.town ? 'town' : m.id === G.Dungeon.MAP ? 'dungeon' : 'field');
  T.destinations = function (p) {
    return Object.values(maps()).filter(m => !m.battleground).map(m => {
      const c = T.entryCheck(p, m.id); return { id: m.id, name: m.name, kind: KIND(m), lv: mlv(m) || (m.id === G.Dungeon.MAP ? [G.Dungeon.MIN_LEVEL, 99] : [1, 1]), ok: c.ok, reason: c.ok ? null : c.reason, need: c.need };
    }).sort((a, b) => (a.kind === 'town' ? -1 : 0) - (b.kind === 'town' ? -1 : 0));
  };
  T.say = reason => say(T.REASON[reason] || 'Không dịch chuyển được.', '#ffd24a');
})();
