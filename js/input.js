(function () {
  const G = globalThis.Game;
  const I = G.Input = { KEY: 'vltk_demo_keys' };
  // hành động → phím mặc định. WASD/mũi tên dành cho di chuyển nên không gán được.
  const DEFAULTS = { inventory: 'KeyI', character: 'KeyC', skills: 'KeyK', guide: 'KeyM', assist: 'KeyJ', shop: 'KeyB', market: 'KeyT', guild: 'KeyG', pet: 'KeyO', achieve: 'KeyY', auto: 'KeyH', mount: 'KeyZ', siege: 'KeyP', autopilot: 'KeyU', tele: 'KeyL', scroll: 'F3', hp: 'F1', mp: 'F2', leap: 'KeyX' };
  I.LABELS = { inventory: 'Vật phẩm', character: 'Nhân vật', skills: 'Kỹ năng', guide: 'Bản đồ đề xuất', assist: 'Trợ thủ', shop: 'Cửa hàng', market: 'Chợ', guild: 'Bang hội', pet: 'Thú cưng', achieve: 'Thành tựu', auto: 'Tự động đánh', mount: 'Cưỡi ngựa', siege: 'Chiến trường', autopilot: 'Tự Động Hành Trình', tele: 'Thông Thiên Lệnh', scroll: 'Dùng Hồi Thành Phù', hp: 'Dùng Kim Sang Dược', mp: 'Dùng Hồi Khí Tán', leap: 'Phi thân (khinh công)' };
  const MOVE = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'] };
  const RESERVED = new Set(['Enter', 'Escape', 'Space', 'Tab', ...Object.values(MOVE).flat()]);
  I.isReserved = c => RESERVED.has(c) || /^Digit[0-9]$/.test(c) || /^Numpad/.test(c);
  const validCode = c => typeof c === 'string' && /^(Key[A-Z]|F([1-9]|1[0-2])|Backquote|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash)$/.test(c);
  let map = Object.assign({}, DEFAULTS);
  I.reset = () => { map = Object.assign({}, DEFAULTS); };
  I.bindings = () => Object.assign({}, map);
  I.actionFor = code => Object.keys(map).find(a => map[a] === code) || null;
  I.rebind = function (action, code) {
    if (!(action in DEFAULTS)) return { ok: false, reason: 'action' };
    if (!validCode(code) || I.isReserved(code)) return { ok: false, reason: 'code' };
    const other = I.actionFor(code); let swapped = null;
    if (other && other !== action) { map[other] = map[action]; swapped = other; }
    map[action] = code; return { ok: true, swapped };
  };
  const store = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
  I.save = function (storage) { try { const s = storage || store(); if (!s) return false; s.setItem(I.KEY, JSON.stringify(map)); return true; } catch (e) { return false; } };
  I.load = function (storage) {
    try {
      const s = storage || store(), raw = s && s.getItem(I.KEY); if (!raw) return;
      const o = JSON.parse(raw), next = Object.assign({}, DEFAULTS), used = new Set();
      for (const a of Object.keys(DEFAULTS)) if (validCode(o[a]) && !I.isReserved(o[a]) && !used.has(o[a])) { next[a] = o[a]; used.add(o[a]); }
      // phím mặc định của hành động bị bỏ qua có thể trùng phím người dùng đã gán: trả về mặc định chưa dùng
      const seen = new Set(); for (const a of Object.keys(next)) { if (seen.has(next[a])) next[a] = DEFAULTS[a]; seen.add(next[a]); }
      map = next;
    } catch (e) { map = Object.assign({}, DEFAULTS); }
  };
  // ---- di chuyển bằng phím / cần cảm ứng ----
  I.moveVec = function (down) {
    const has = a => MOVE[a].some(c => down.has(c));
    return { x: (has('right') ? 1 : 0) - (has('left') ? 1 : 0), y: (has('down') ? 1 : 0) - (has('up') ? 1 : 0) };
  };
  // hướng màn hình → bước theo ô: phải = (+1,-1), xuống = (+1,+1), cộng lại rồi lấy dấu
  I.tileStep = function (v) { const tx = v.x + v.y, ty = v.y - v.x; return { x: Math.sign(tx), y: Math.sign(ty) }; };
  I.walkTarget = function (p, step) {
    if (!step || (!step.x && !step.y)) return null;
    const ok = (dx, dy) => (dx || dy) && G.Map.isWalkable(p.tile.x + dx, p.tile.y + dy) && (!dx || !dy || (G.Map.isWalkable(p.tile.x + dx, p.tile.y) && G.Map.isWalkable(p.tile.x, p.tile.y + dy)));
    for (const [dx, dy] of [[step.x, step.y], [step.x, 0], [0, step.y]]) if (ok(dx, dy)) return { x: p.tile.x + dx, y: p.tile.y + dy };
    return null;
  };
  I.DEAD = 0.18;
  I.stickVec = function (dx, dy, radius) {
    const d = Math.hypot(dx, dy), r = d / radius; if (r < I.DEAD) return { x: 0, y: 0 };
    const k = Math.min(1, r) / d; return { x: dx * k, y: dy * k };
  };
  // chia vòng tròn thành 8 hướng
  I.snap8 = function (v) {
    if (!v.x && !v.y) return { x: 0, y: 0 };
    const a = Math.atan2(v.y, v.x), i = Math.round(a / (Math.PI / 4)), dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    const d = dirs[((i % 8) + 8) % 8]; return { x: d[0], y: d[1] };
  };
})();
