(function () {
  // Thể lực (thanh xanh lá) dùng cho khinh công: chạy nước rút (giữ Shift) và Phi Thân (phím X, vọt 4 ô, vượt chướng ngại).
  const G = globalThis.Game, U = G.Util;
  const M = G.Move = { SPRINT_MUL: 1.5, SPRINT_COST: 8, SPRINT_MIN: 15, LEAP_COST: 30, LEAP_DIST: 4, LEAP_SEC: 0.4, LEAP_CD: 1.5, LEAP_H: 38, REGEN_REST: 6, REGEN_WALK: 3 };
  M.tick = function (p, dt, wantSprint) {
    p.leapCd = Math.max(0, (p.leapCd || 0) - dt);
    if (p.leap) {   // đang bay: nội suy vị trí, cao nhất giữa chặng
      const L = p.leap; L.t += dt; const k = Math.min(1, L.t / M.LEAP_SEC);
      p.pos = { x: L.from.x + (L.to.x - L.from.x) * k, y: L.from.y + (L.to.y - L.from.y) * k }; p.leapH = Math.sin(Math.PI * k) * M.LEAP_H; p.path = [];
      if (k >= 1) { const t=G.Map.positionFreeOnMap(G.Map.current,L.to)?L.to:L.from; p.tile = { x: Math.round(t.x), y: Math.round(t.y) }; p.pos = { ...t }; p.leap = null; p.leapH = 0; }
      return;
    }
    const moving = p.path.length > 0;
    if (p.winded && p.stamina >= M.SPRINT_MIN) p.winded = false;
    if (wantSprint && moving && !p.winded && p.stamina > 0) {
      p.sprint = true; p.stamina = Math.max(0, p.stamina - M.SPRINT_COST * dt);
      if (p.stamina <= 0) { p.sprint = false; p.winded = true; }
    } else {
      p.sprint = false; p.stamina = U.clamp(p.stamina + (moving ? M.REGEN_WALK : M.REGEN_REST) * dt, 0, 100);
    }
  };
  // Phi Thân theo hướng ô (dx,dy ∈ -1..1): rơi xuống ô đi được xa nhất trong 4 ô phía trước, bay qua mọi thứ ở giữa
  M.leap = function (p, dx, dy) {
    if (p.dead) return { ok: false, reason: 'dead' };
    if (p.leap) return { ok: false, reason: 'busy' };
    if (G.Status && G.Status.cantMove(p)) return { ok: false, reason: 'status' };   // choáng / băng / trói chân: không phi thân được
    if ((p.leapCd || 0) > 0) return { ok: false, reason: 'cooldown' };
    if (p.stamina < M.LEAP_COST) return { ok: false, reason: 'stamina' };
    if (!dx && !dy) return { ok: false, reason: 'dir' };
    for (let d = M.LEAP_DIST; d >= 2; d--) {
      const x = p.tile.x + dx * d, y = p.tile.y + dy * d;
      if (!G.Map.positionFreeOnMap(G.Map.current,{x,y}) || (dx && dy && !(G.Map.isWalkable(x - dx, y) || G.Map.isWalkable(x, y - dy)))) continue;
      p.stamina -= M.LEAP_COST; p.leapCd = M.LEAP_CD; p.path = []; p.sprint = false; p.facing = Math.atan2(dy, dx);
      p.leap = { from: { ...p.pos }, to: { x, y }, t: 0 }; return { ok: true, to: { x, y } };
    }
    return { ok: false, reason: 'blocked' };
  };
  M.REASON = { status: 'Đang bị khống chế, chưa thể phi thân.', stamina: 'Thể lực không đủ để phi thân.', cooldown: 'Khinh công chưa hồi.', blocked: 'Phía trước không có chỗ đáp xuống.', dir: 'Hãy chọn hướng (giữ phím di chuyển) rồi phi thân.', busy: '', dead: '' };
})();
