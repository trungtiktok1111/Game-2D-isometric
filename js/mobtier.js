(function () {
  // Quái theo bậc, đặt từ kho tài nguyên của chế độ chỉnh sửa bản đồ (js/mapedit.js: thao tác add với o.mob):
  //   thuong: quái thường, tên trắng · boss: CÙNG con quái đó, tên xanh lục, máu ×6, sát thương ×2,5 · tg: Boss thế giới, quái riêng, tên vàng kim, máu ×60, sát thương ×5 (so với quái thường cùng cấp),
  //   dùng chiêu của một môn phái cùng hệ ngũ hành, hồi sinh 1 giờ (nhớ cả khi rời bản đồ / tải lại trang), xuất hiện và bị hạ đều báo cho cả server.
  const G = globalThis.Game, U = G.Util;
  const T = G.MobTier = { KEY: 'vltk_world_boss_v1' };
  T.TIERS = {
    thuong: { label: 'Quái thường', hp: 1, dmg: 1, reward: 1, respawn: 10, color: '#ffffff', title: 'Quái', scale: 1 },
    boss: { label: 'Boss', hp: 6, dmg: 2.5, reward: 6, respawn: 300, color: '#4be04b', title: 'Boss', scale: 1.35 },
    tg: { label: 'Boss thế giới', hp: 60, dmg: 5, reward: 60, respawn: 3600, color: '#ffd24a', title: 'Boss Thế Giới', scale: 2.2 },
  };
  T.band = L => L > 90 ? '91+' : (Math.floor((Math.max(1, L) - 1) / 10) * 10 + 1) + '–' + (Math.floor((Math.max(1, L) - 1) / 10) * 10 + 10);
  T.BANDS = ['1–10', '11–20', '21–30', '31–40', '41–50', '51–60', '61–70', '71–80', '81–90', '91+'];

  // ---- Boss thế giới: mỗi hệ ngũ hành hai con, mỗi con theo một môn phái cùng hệ ----
  const W = [
    ['kim_giap_thien_tuong', 'Kim Giáp Thiên Tướng', 45, 'kim', 'thieulam', { robe: '#5a4a1a', trim: '#ffd24a', hair: '#000', hat: 3, weapon: 'staff', glow: '#ffe07a' }],
    ['van_kiem_ma_ton', 'Vạn Kiếm Ma Tôn', 85, 'kim', 'hoason', { robe: '#2a2a30', trim: '#e8e0c0', hair: '#c0c0c0', hat: 2, weapon: 'sword', glow: '#f0f0ff' }],
    ['thanh_moc_doc_vuong', 'Thanh Mộc Độc Vương', 40, 'moc', 'ngudoc', { robe: '#1e3a14', trim: '#7ac943', hair: '#0a140a', hat: 1, weapon: 'blade', glow: '#9aff5a' }],
    ['vo_anh_am_quan', 'Vô Ảnh Ám Quân', 80, 'moc', 'duongmon', { robe: '#10261a', trim: '#44b86a', hair: '#000', hat: 3, weapon: 'blade', glow: '#5aff9a' }],
    ['han_bang_tien_co', 'Hàn Băng Tiên Cơ', 50, 'thuy', 'nga_mi', { robe: '#d8e8f8', trim: '#6fb0e8', hair: '#1a1a2a', hat: 0, weapon: 'sword', glow: '#9ad8ff' }],
    ['u_minh_thuy_mau', 'U Minh Thủy Mẫu', 90, 'thuy', 'como', { robe: '#1a2040', trim: '#b9a3e3', hair: '#e0e0f0', hat: 0, weapon: 'sword', glow: '#7a9aff' }],
    ['liet_hoa_ma_quan', 'Liệt Hỏa Ma Quân', 55, 'hoa', 'minhgiao', { robe: '#4a0a08', trim: '#ff6a1a', hair: '#ff3a1a', hat: 2, weapon: 'blade', glow: '#ff8a1a' }],
    ['xich_diem_cai_vuong', 'Xích Diệm Cái Vương', 90, 'hoa', 'caibang', { robe: '#5a3a1a', trim: '#e0541a', hair: '#2a1a0a', hat: 1, weapon: 'staff', glow: '#ff6a2a' }],
    ['hoang_sa_thach_vuong', 'Hoàng Sa Thạch Vương', 35, 'tho', 'vodang', { robe: '#6a5230', trim: '#d8b060', hair: '#3a2a1a', hat: 3, weapon: 'sword', glow: '#f0c860' }],
    ['con_lon_loi_than', 'Côn Lôn Lôi Thần', 75, 'tho', 'conlon', { robe: '#203a4a', trim: '#6fc3e8', hair: '#f0f0f0', hat: 2, weapon: 'blade', glow: '#a0e8ff' }],
  ];
  G.Data.WorldBosses = Object.fromEntries(W.map(([id, name, level, element, sect, lk], i) => [id, { id, name, level, element, sect,
    look: Object.assign({ skin: '#b0836a', hairStyle: 2, boots: '#1a0a0a', shoulder: true, necklace: true, seed: 20 + i }, lk) }]));

  // chiêu tấn công của môn phái (bỏ chiêu hỗ trợ), cao nhất mà cấp boss dùng được, tối đa 4
  T.skillsOf = w => { const s = G.Data.Sects[w.sect]; if (!s) return []; return s.skills.map(id => G.Data.Skills[id]).filter(k => k && k.weapon !== 'chung' && k.dmgMult && k.tier <= w.level).sort((a, b) => b.tier - a.tier).slice(0, 4); };
  const cap = (r, k, hi) => Math.round(Math.min(hi, r * k) * 1000) / 1000;
  T.def = function (id, tier) {
    const K = T.TIERS[tier]; if (!K) return null;
    if (tier === 'tg') {
      const w = G.Data.WorldBosses[id]; if (!w) return null; const m = G.Balance.monster(w.level);
      const near = Object.values(G.Data.Monsters).sort((a, b) => Math.abs(a.level - w.level) - Math.abs(b.level - w.level))[0];
      const gear = (near ? near.drops : []).filter(d => (G.Data.Items[d.item] || {}).slot).map(d => ({ item: d.item, rate: cap(d.rate, 15, 0.6) }));
      return Object.assign({}, w, { tier, hp: m.hp * K.hp, dmg: Math.round(m.dmg * K.dmg), exp: m.exp * K.reward, luong: m.luong * K.reward, aggroRange: 8, speed: 1.4,
        drops: [{ item: 'ruong_hong_anh', rate: 1 }, { item: 'huyen_tinh', rate: 1 }, { item: 'ngoc_lo_hoan_lau', rate: 0.8 }].filter(d => G.Data.Items[d.item]).concat(gear) });
    }
    const b = G.Data.Monsters[id]; if (!b) return null; if (tier === 'thuong') return Object.assign({}, b, { tier });
    const chest = b.level < 50 ? 'ruong_dong_sat' : 'ruong_hong_anh';
    return Object.assign({}, b, { tier, hp: b.hp * K.hp, dmg: Math.round(b.dmg * K.dmg), exp: b.exp * K.reward, luong: b.luong * K.reward, aggroRange: b.aggroRange + 1,
      drops: b.drops.map(d => ({ item: d.item, rate: cap(d.rate, 3, 0.9) })).concat(G.Data.Items[chest] ? [{ item: chest, rate: 0.5 }] : []) });
  };
  T.nameOf = (id, tier) => { const d = tier === 'tg' ? G.Data.WorldBosses[id] : G.Data.Monsters[id]; return d ? d.name : id; };

  // ---- giờ hồi sinh Boss thế giới: nhớ theo bản đồ + chỗ đặt, lưu trong trình duyệt ----
  let store = null, dead = {};
  T.now = () => Date.now();
  T.reset = function (opt) {
    store = opt && 'storage' in opt ? opt.storage : (() => { try { return globalThis.localStorage || null; } catch (e) { return null; } })(); dead = {};
    try { const raw = store && store.getItem(T.KEY); if (raw) { const o = JSON.parse(raw); if (o && typeof o === 'object') dead = o; } } catch (e) { dead = {}; }
  };
  const persist = () => { try { if (store) store.setItem(T.KEY, JSON.stringify(dead)); } catch (e) { /* bỏ qua */ } };
  const mapName = id => ((G.Data.Maps || {})[id] || {}).name || id;
  T.announce = function (text) { if (G.Chat && G.Chat.system) G.Chat.system(text, '#ffd24a'); if (G.HUD && G.HUD.toast) G.HUD.toast(text, '#ffd24a'); };

  // dựng quái từ một chỗ đặt (e: { mob, tier, n, r, x, y, eid }); walk(x, y): ô đi được
  T.spawn = function (e, mapId, walk) {
    const def = T.def(e.mob, e.tier), K = T.TIERS[e.tier]; if (!def || !K) return [];
    walk = walk || ((x, y) => G.Map.isWalkable(x, y));
    const n = e.tier === 'thuong' ? Math.max(1, Math.min(40, Math.floor(e.n || 1))) : 1, r = e.tier === 'thuong' ? Math.max(0, Math.min(20, Math.floor(e.r || 0))) : 0, out = [], key = mapId + '|' + e.eid;
    for (let i = 0; i < n; i++) {
      let at = { x: e.x, y: e.y };
      for (let k = 0; k < 20 && r; k++) { const x = e.x + U.randInt(-r, r), y = e.y + U.randInt(-r, r); if (walk(x, y)) { at = { x, y }; break; } }
      const m = new G.Entities.Monster(def, at.x, at.y); m.tier = e.tier; m.respawnSec = K.respawn; m.edKey = key; if (e.tier === 'tg') m.isWorldBoss = true;
      out.push(m);
    }
    const d = e.tier === 'tg' && dead[key];
    if (d) { const left = (d.t - T.now()) / 1000; if (left > 0) { const m = out[0]; m.hp = 0; m.state = 'dead'; m.respawnIn = left; } }
    return out;
  };
  T.killed = function (m, mapId, by) {
    if (!m || !m.isWorldBoss || !m.edKey) return;
    dead[m.edKey] = { t: T.now() + T.TIERS.tg.respawn * 1000, name: m.name, map: mapId }; persist();
    T.announce(`[Thế giới] ${by || 'Một cao thủ'} đã hạ gục Boss thế giới ${m.name} tại ${mapName(mapId)}! Hồi sinh sau 1 giờ.`);
  };
  T.checkTimers = function () {
    const now = T.now(); let ch = false;
    for (const [k, d] of Object.entries(dead)) if (!d || now >= d.t) { delete dead[k]; ch = true; if (d) T.announce(`[Thế giới] Boss thế giới ${d.name} đã xuất hiện tại ${mapName(d.map)}!`); }
    if (ch) persist();
  };

  // ---- Boss thế giới ra chiêu môn phái: vận công 0,8 giây (tên chiêu hiện trên đầu) rồi đánh lan quanh chỗ người chơi đứng lúc vận công ----
  const FXS = { kim: ['bleed'], moc: ['poison'], thuy: ['freeze'], hoa: ['burn'], tho: ['stun'] };
  T.CAST_CD = 5; T.WINDUP = 0.8;
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  function cast(m, ctx, dt) {
    const p = ctx.player; if (!p || p.hp <= 0) { m.cast = null; return; }
    if (m.cast) {
      m.cast.t -= dt; if (m.cast.t > 0) return; const s = m.cast.s, at = m.cast.at; m.cast = null;
      if (G.FX && G.FX.cast && G.FX.planForSkill) G.FX.cast(G.FX.planForSkill(s), m.pos, { x: at.x, y: at.y });
      if (cheb(p.tile, at) <= Math.max(2, s.aoe || 0) + 1) {
        const ST = G.Status; G.Combat.damagePlayer(ctx, m.def.dmg * 1.2 * (ST ? ST.dmgDealtMul(m) : 1), s.element || m.element, m.level, m);
        if (ST) for (const id of FXS[m.element] || []) ST.inflict(p, id, m.def.dmg * 0.3, true);
      }
      return;
    }
    m.castCd = (m.castCd == null ? 2 : m.castCd) - dt;
    if (m.castCd > 0 || !(m.provoked || cheb(m.tile, p.tile) <= m.def.aggroRange) || cheb(m.tile, p.tile) > 9) return;
    if (G.Status && G.Status.silenced && G.Status.silenced(m)) return;
    const list = T.skillsOf(m.def); if (!list.length) return;
    m.castN = (m.castN || 0) + 1; const s = list[m.castN % list.length];
    m.cast = { s, t: T.WINDUP, at: { x: p.tile.x, y: p.tile.y } }; m.castCd = T.CAST_CD;
    if (G.Render && G.Render.floatText) G.Render.floatText(m.pos.x, m.pos.y - 1.5, s.name, '#ffd24a', true);
  }
  let clock = 0;
  T.tick = function (dt, ctx) {
    clock -= dt; if (clock <= 0) { clock = 2; T.checkTimers(); }
    for (const m of (ctx && ctx.monsters) || []) if (m.isWorldBoss && m.state !== 'dead' && !(m.stunned > 0)) cast(m, ctx, dt);
  };
  G.Events.on('monsterKilled', e => { const m = e && e.monster; if (!m || !m.isWorldBoss) return; const S = G.Main && G.Main.state; T.killed(m, (S && S.mapId) || '', e.by || (S && S.player && S.player.name)); });
  T.reset();
})();
