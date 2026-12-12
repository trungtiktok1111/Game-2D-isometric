// Hiệu ứng trạng thái dùng chung cho người chơi, quái và boss: choáng, đóng băng, làm chậm, trói chân, câm lặng (không dùng được kỹ năng),
// trúng độc, thiêu đốt, chảy máu (cộng dồn), phá giáp (chịu thêm sát thương), suy nhược (đánh yếu đi); đẩy lùi / kéo; đặc tính theo hệ của quái.
// Trạng thái nằm ở `e.st[id] = { t, pct, dps, stacks }`; quái còn giữ hai trường cũ `stunned` và `poison` (đã có từ trước) để tương thích.
(function () {
  const G = globalThis.Game, U = G.Util, S = G.Status = {};
  S.DEF = {
    stun: { icon: '💫', name: 'Choáng' }, freeze: { icon: '❄️', name: 'Đóng băng' }, slow: { icon: '🐌', name: 'Chậm' }, root: { icon: '⛓️', name: 'Trói chân' }, silence: { icon: '🤐', name: 'Câm lặng' },
    poison: { icon: '☠️', name: 'Trúng độc' }, burn: { icon: '🔥', name: 'Thiêu đốt' }, bleed: { icon: '🩸', name: 'Chảy máu' }, defDown: { icon: '💔', name: 'Phá giáp' }, atkDown: { icon: '⬇️', name: 'Suy nhược' } };
  S.IDS = Object.keys(S.DEF);
  const CC = { stun: 1, freeze: 1, slow: 1, root: 1 }, DOT = { poison: 1, burn: 1, bleed: 1 };
  const STUN_IMMUNE = 3, BOSS_CC = 0.4, MAX_STACK = 3, FREEZE_BONUS = 0.15;
  const IDX = {}; S.IDS.forEach((k, i) => { IDX[k] = i; });
  S.has = (e, id) => !!e && (e.remote ? ((e.stMask | 0) >> IDX[id]) & 1 : 0) || !!e && !e.remote && ((!!e.st && !!e.st[id] && e.st[id].t > 0) || (id === 'stun' && e.stunned > 0) || (id === 'poison' && !!e.poison && e.poison.t > 0));
  S.any = e => !!e && (e.remote ? (e.stMask | 0) > 0 : false) || !!e && !e.remote && ((!!e.st && Object.keys(e.st).length > 0) || e.stunned > 0 || !!e.poison);
  S.cantAct = e => S.has(e, 'stun') || S.has(e, 'freeze');
  S.cantMove = e => S.cantAct(e) || S.has(e, 'root');
  S.silenced = e => S.has(e, 'silence');
  S.speedMul = e => S.has(e, 'slow') ? Math.max(0.25, 1 - e.st.slow.pct) : 1;
  S.dmgTakenMul = e => (S.has(e, 'freeze') ? 1 + FREEZE_BONUS : 1) * (S.has(e, 'defDown') ? 1 + e.st.defDown.pct : 1);
  S.dmgDealtMul = e => S.has(e, 'atkDown') ? Math.max(0.3, 1 - e.st.atkDown.pct) : 1;
  S.apply = function (e, id, o) {
    if (!e || !S.DEF[id]) return false; o = o || {}; let t = o.t || 3, pct = o.pct;
    if (CC[id]) {
      if (e.isPlayer) { const b = G.Inventory && G.Inventory.bonus ? G.Inventory.bonus(e) : {}; t *= 1 - U.clamp(b.stun || 0, 0, 0.8); }
      if (e.isBoss) { t *= BOSS_CC; if (pct != null) pct *= 0.5; }
      if ((id === 'stun' || id === 'freeze') && e.stunImm > 0) return false;
    }
    if (e.isMonster && id === 'poison') { e.poison = { dps: o.dps || 1, t, acc: 0 }; G.Events.emit('statusApplied', { target: e, id }); return true; }
    const st = e.st || (e.st = {}), old = st[id] && st[id].t > 0 ? st[id] : null;
    if (id === 'bleed') st.bleed = { t, dps: o.dps || 1, stacks: Math.min(MAX_STACK, (old ? old.stacks : 0) + 1), acc: old ? old.acc : 0 };
    else if (DOT[id]) st[id] = { t: old ? Math.max(old.t, t) : t, dps: Math.max(old ? old.dps : 0, o.dps || 1), stacks: 1, acc: old ? old.acc : 0 };
    else st[id] = { t: old ? Math.max(old.t, t) : t, pct: pct != null ? Math.max(pct, old ? old.pct || 0 : 0) : undefined };
    if (e.isMonster && (id === 'stun' || id === 'freeze')) e.stunned = Math.max(e.stunned || 0, t);
    G.Events.emit('statusApplied', { target: e, id }); return true;
  };
  // nhịp thời gian: trừ giờ, đốt/độc/chảy máu mỗi giây gây `dps × tầng`; `dot(e, lượng, id)` trả true nếu mục tiêu chết
  S.tick = function (e, dt, dot) {
    if (e.stunImm > 0) e.stunImm = Math.max(0, e.stunImm - dt);
    if (!e.st) return;
    for (const id of Object.keys(e.st)) {
      const x = e.st[id], step = Math.min(dt, x.t); x.t -= dt; let dead = false;
      if (DOT[id] && dot) { x.acc = (x.acc || 0) + step; while (x.acc >= 1 - 1e-6 && !dead) { x.acc -= 1; dead = !!dot(e, Math.round(x.dps * (x.stacks || 1)), id); } }
      if (x.t <= 1e-9 || dead) { delete e.st[id]; if ((id === 'stun' || id === 'freeze') && e.isPlayer) e.stunImm = STUN_IMMUNE; }
      if (dead) break;
    }
  };
  // đồng bộ online: mỗi hiệu ứng một bit (theo thứ tự S.IDS); người chơi khác chỉ cần biết đang dính hiệu ứng nào để vẽ biểu tượng
  S.MASK_MAX = (1 << S.IDS.length) - 1;
  S.mask = e => { let m = 0; for (const id of S.IDS) if (S.has(e, id)) m |= 1 << IDX[id]; return m; };
  S.setMask = (e, n) => { e.stMask = Number.isInteger(n) && n >= 0 && n <= S.MASK_MAX ? n : 0; };
  S.cleanse = function (e) { if (!e) return; e.st = {}; if (e.isMonster) { e.stunned = 0; e.poison = null; } };
  S.cleanseBad = e => S.cleanse(e);
  S.list = function (e) {
    const out = []; for (const id of S.IDS) { if (S.has(e, id)) { const x = (e.st && e.st[id]) || (id === 'stun' && e.stunned > 0 ? { t: e.stunned } : e.poison && id === 'poison' ? e.poison : { t: 1 }); out.push({ id, icon: S.DEF[id].icon, name: S.DEF[id].name, t: Math.max(0, x.t) }); } }
    return out;
  };
  // ---- đẩy lùi / kéo: dịch quái dọc đường thẳng, dừng khi gặp ô không đi được ----
  const dirOf = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; };
  const place = (m, x, y) => { x = Math.round(x); y = Math.round(y); if (G.Map.isWalkable(x, y)) { m.teleport({ x, y }); return true; } return false; };
  S.knock = function (m, from, n) {
    const d = dirOf(m.tile, from), dd = d.x === 0 && d.y === 0 ? { x: 1, y: 0 } : d; let cx = m.tile.x, cy = m.tile.y;
    for (let i = 1; i <= n; i++) { const nx = Math.round(m.tile.x + dd.x * i), ny = Math.round(m.tile.y + dd.y * i); if (!G.Map.isWalkable(nx, ny)) break; cx = nx; cy = ny; }
    if (cx !== m.tile.x || cy !== m.tile.y) { m.teleport({ x: cx, y: cy }); G.Events.emit('statusApplied', { target: m, id: 'knock' }); }
  };
  S.pull = function (m, to) {
    const d = dirOf(to, m.tile); let cx = m.tile.x, cy = m.tile.y;
    for (let i = 1; i < 30; i++) { const nx = Math.round(m.tile.x + d.x * i), ny = Math.round(m.tile.y + d.y * i); if (Math.max(Math.abs(nx - to.x), Math.abs(ny - to.y)) < 1) break; if (!G.Map.isWalkable(nx, ny)) break; cx = nx; cy = ny; if (Math.max(Math.abs(cx - to.x), Math.abs(cy - to.y)) <= 1) break; }
    if (cx !== m.tile.x || cy !== m.tile.y) { m.teleport({ x: cx, y: cy }); G.Events.emit('statusApplied', { target: m, id: 'pull' }); }
  };
  // ---- đặc tính theo hệ của quái: mỗi đòn trúng có xác suất gây hiệu ứng lên người chơi (boss gấp 2,5 lần, trúng chiêu lớn thì chắc chắn) ----
  S.TRAIT = { kim: ['bleed', 0.1], moc: ['poison', 0.1], thuy: ['slow', 0.12], hoa: ['burn', 0.1], tho: ['stun', 0.04] };
  S.inflict = function (target, id, hit, boss) {
    const o = { bleed: { dps: 0.08 * hit, t: 5 }, poison: { dps: 0.06 * hit, t: 6 }, burn: { dps: 0.1 * hit, t: 4 }, slow: { pct: 0.35, t: 4 }, stun: { t: boss ? 2 : 1.2 }, freeze: { t: 1.5 }, silence: { t: 3 }, root: { t: 2 } }[id];
    const was = S.has(target, id), ok = S.apply(target, id, Object.assign({}, o)); if (ok && !was && target.isPlayer && G.Chat && G.Chat.system) G.Chat.system(`Bạn bị ${S.DEF[id].name.toLowerCase()}!`, '#ff9a5a'); return ok;
  };
  S.onMonsterHit = function (p, m, hit) {
    if (S.silenced(m)) return; const tr = S.TRAIT[m.element]; if (!tr) return;
    if (U.rand() < tr[1] * (m.isBoss ? 2.5 : 1)) S.inflict(p, tr[0], hit, m.isBoss);
  };
  // mô tả hiệu ứng của một kỹ năng (cho tooltip)
  S.describe = function (s) {
    const f = s.fx || {}, L = [];
    if (s.stun) L.push(`Choáng ${s.stun}s`); if (s.poison) L.push(`Trúng độc ${s.poison.t}s`);
    if (f.freeze) L.push(`Đóng băng ${f.freeze.t}s (chịu thêm ${Math.round(FREEZE_BONUS * 100)}% sát thương)`); if (f.slow) L.push(`Làm chậm ${Math.round(f.slow.pct * 100)}% trong ${f.slow.t}s`);
    if (f.root) L.push(`Trói chân ${f.root.t}s`); if (f.burn) L.push(`Thiêu đốt ${f.burn.t}s`); if (f.bleed) L.push(`Chảy máu ${f.bleed.t}s (cộng dồn tối đa ${MAX_STACK} lần)`);
    if (f.silence) L.push(`Câm lặng ${f.silence.t}s (boss không dùng được chiêu đặc biệt)`); if (f.defDown) L.push(`Phá giáp: mục tiêu chịu thêm ${Math.round(f.defDown.pct * 100)}% sát thương ${f.defDown.t}s`);
    if (f.atkDown) L.push(`Suy nhược: mục tiêu đánh yếu ${Math.round(f.atkDown.pct * 100)}% trong ${f.atkDown.t}s`); if (f.knock) L.push(`Đẩy lùi ${f.knock} ô`); if (f.pull) L.push('Kéo mục tiêu về phía bạn');
    if (f.cleanse) L.push('Giải trừ mọi hiệu ứng xấu trên người'); if (f.reflect) L.push(`Phản ${Math.round(f.reflect * 100)}% sát thương nhận vào`); if (f.dodge) L.push(`Né tránh ${Math.round(f.dodge * 100)}% đòn đánh`);
    return L;
  };
})();
