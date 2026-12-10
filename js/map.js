(function () {
  const G = globalThis.Game;
  const { TILE_W, TILE_H } = G.Const;
  const HW = TILE_W / 2, HH = TILE_H / 2;
  const M = { current: null, time: 0 };
  const Cam = { x: 0, y: 0, w: 800, h: 600,
    resize(w, h) { this.w = w; this.h = h; },
    follow(t, dt) { const tx = (t.x - t.y) * HW, ty = (t.x + t.y + 1) * HH; if (dt === undefined) { this.x = tx; this.y = ty; } else { const k = 1 - Math.pow(0.001, dt); this.x += (tx - this.x) * k; this.y += (ty - this.y) * k; } } };
  G.Camera = Cam; G.Map = M;

  M.load = function (id) { M.current = G.Data.Maps[id]; M.minimapCache = null; return M.current; };
  M.isWalkable = (x, y) => { const m = M.current; return !!m && x >= 0 && y >= 0 && x < m.w && y < m.h && m.tiles[y][x] !== 3; };
  M.toScreen = (tx, ty, cam) => ({ x: (tx - ty) * HW - cam.x + cam.w / 2, y: (tx + ty + 1) * HH - cam.y + cam.h / 2 });
  M.toTile = (sx, sy, cam) => {
    const wx = sx + cam.x - cam.w / 2, wy = sy + cam.y - cam.h / 2;
    return { x: Math.floor((wx / HW + wy / HH) / 2), y: Math.floor((wy / HH - wx / HW) / 2) };
  };

  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const oct = (a, b) => { const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  M.findPath = function (from, to) {
    const m = M.current; if (!m) return [];
    const goal = { x: G.Util.clamp(Math.floor(to.x), 0, m.w - 1), y: G.Util.clamp(Math.floor(to.y), 0, m.h - 1) };
    if (from.x === goal.x && from.y === goal.y) return [];
    const k = (x, y) => y * m.w + x;
    const g = new Map(), parent = new Map(), closed = new Set();
    const open = []; // binary heap of [f, x, y]
    const push = e => { open.push(e); let i = open.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } };
    const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, s = i; if (l < open.length && open[l][0] < open[s][0]) s = l; if (r < open.length && open[r][0] < open[s][0]) s = r; if (s === i) break; [open[s], open[i]] = [open[i], open[s]]; i = s; } } return top; };
    g.set(k(from.x, from.y), 0); push([oct(from, goal), from.x, from.y]);
    let best = { x: from.x, y: from.y, h: oct(from, goal) }, found = false, exp = 0;
    while (open.length && exp++ < 8000) {
      const [, x, y] = pop(); const ck = k(x, y);
      if (closed.has(ck)) continue; closed.add(ck);
      const h = oct({ x, y }, goal);
      if (h < best.h) best = { x, y, h };
      if (x === goal.x && y === goal.y) { found = true; break; }
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (!M.isWalkable(nx, ny)) continue;
        if (dx && dy && !(M.isWalkable(x + dx, y) && M.isWalkable(x, y + dy))) continue;
        const nk = k(nx, ny); if (closed.has(nk)) continue;
        const ng = g.get(ck) + (dx && dy ? 1.414 : 1);
        if (ng < (g.has(nk) ? g.get(nk) : Infinity)) { g.set(nk, ng); parent.set(nk, ck); push([ng + oct({ x: nx, y: ny }, goal), nx, ny]); }
      }
    }
    const end = found ? goal : best;
    const path = []; let c = k(end.x, end.y); const start = k(from.x, from.y);
    while (c !== start && c !== undefined) { path.push({ x: c % m.w, y: Math.floor(c / m.w) }); c = parent.get(c); }
    return path.reverse();
  };

  const COL = { 0: ['#4f7a35', '#5a8a3c'], 1: ['#8a6c45', '#7d6140'], 2: ['#6c6c70', '#78787c'], 3: ['#2f5f8f', '#386d9e'], 4: ['#7a5a35', '#6b4d2c'] };
  const SAND = { 0: ['#d8bf82', '#e0c78c'], 1: ['#b8955a', '#ad8a52'], 2: ['#6c6c70', '#78787c'], 3: ['#3f9aa8', '#4aa8b6'], 4: ['#7a5a35', '#6b4d2c'] };
  const LAVA = { 0: ['#4a3a38', '#54423e'], 1: ['#2e2422', '#382a28'], 2: ['#6c6c70', '#78787c'], 3: ['#e0541a', '#f06a22'], 4: ['#7a5a35', '#6b4d2c'] };
  const SNOW = { 0: ['#dfe8f0', '#e8eff6'], 1: ['#9fb0c0', '#92a4b6'], 2: ['#6c6c70', '#78787c'], 3: ['#5a90b8', '#6aa0c8'], 4: ['#7a5a35', '#6b4d2c'] };
  const hash = (x, y) => { let h = (x * 73856093) ^ (y * 19349663); h = (h ^ (h >> 13)) >>> 0; return (h % 1000) / 1000; };
  M.draw = function (ctx, cam) {
    const m = M.current; if (!m) return; M.time = performance && performance.now ? performance.now() / 1000 : 0;
    const c = [M.toTile(0, 0, cam), M.toTile(cam.w, 0, cam), M.toTile(0, cam.h, cam), M.toTile(cam.w, cam.h, cam)];
    const x0 = Math.max(0, Math.min(...c.map(t => t.x)) - 2), x1 = Math.min(m.w - 1, Math.max(...c.map(t => t.x)) + 2);
    const y0 = Math.max(0, Math.min(...c.map(t => t.y)) - 2), y1 = Math.min(m.h - 1, Math.max(...c.map(t => t.y)) + 2);
    for (let s = x0 + y0; s <= x1 + y1; s++) for (let ty = y0; ty <= y1; ty++) {
      const tx = s - ty; if (tx < x0 || tx > x1) continue;
      const t = m.tiles[ty][tx], p = M.toScreen(tx, ty, cam), r = hash(tx, ty);
      const COLT = m.theme === 'snow' ? SNOW : m.theme === 'sand' ? SAND : m.theme === 'lava' ? LAVA : COL; let col = COLT[t][r < 0.5 ? 0 : 1];
      if (t === 3) { const bl = (x, y) => y < 0 || x < 0 || y >= m.h || x >= m.w || m.tiles[y][x] === 3; const n = bl(tx - 1, ty) + bl(tx + 1, ty) + bl(tx, ty - 1) + bl(tx, ty + 1); col = m.safe ? COLT[2][0] : (n >= 2 && tx > 0 && ty > 0 && tx < m.w - 1 && ty < m.h - 1 ? COLT[3][r < 0.5 ? 0 : 1] : COLT[0][r < 0.5 ? 0 : 1]); }
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p.x, p.y - HH); ctx.lineTo(p.x + HW, p.y); ctx.lineTo(p.x, p.y + HH); ctx.lineTo(p.x - HW, p.y); ctx.closePath(); ctx.fill();
      if (t === 2) { ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke(); }
      if (t === 0 && r > 0.82) { ctx.fillStyle = m.theme === 'snow' ? '#ffffff' : m.theme === 'sand' ? '#c9a24a' : m.theme === 'lava' ? '#ff7a1a' : '#6fa04a'; ctx.fillRect(p.x - 2, p.y - 3, 2, 5); ctx.fillRect(p.x + 3, p.y, 2, 4); }
      if (t === 3) {
        const blocked = (x, y) => y < 0 || x < 0 || y >= m.h || x >= m.w || m.tiles[y][x] === 3;
        const nb = blocked(tx - 1, ty) + blocked(tx + 1, ty) + blocked(tx, ty - 1) + blocked(tx, ty + 1);
        if (m.safe) {
          ctx.fillStyle = '#4a4038'; ctx.fillRect(p.x - 13, p.y - 24, 26, 26); ctx.fillStyle = '#6b5a4a'; ctx.fillRect(p.x - 13, p.y - 24, 13, 26);
          ctx.fillStyle = '#7a2e22'; ctx.beginPath(); ctx.moveTo(p.x - 20, p.y - 22); ctx.lineTo(p.x, p.y - 38); ctx.lineTo(p.x + 20, p.y - 22); ctx.lineTo(p.x, p.y - 16); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#e8c34a'; ctx.fillRect(p.x - 2, p.y - 12, 5, 8);
        } else if (nb >= 2 && tx > 0 && ty > 0 && tx < m.w - 1 && ty < m.h - 1) {
          ctx.fillStyle = 'rgba(255,255,255,' + (0.14 + 0.1 * Math.sin(M.time * 2 + tx + ty)) + ')'; ctx.fillRect(p.x - 8, p.y - 2 + Math.sin(M.time + tx) * 2, 14, 2);
        } else {
          ctx.fillStyle = '#4b3220'; ctx.fillRect(p.x - 2, p.y - 12, 4, 12);
          if (m.theme === 'snow') { ctx.fillStyle = '#244a3a'; ctx.beginPath(); ctx.moveTo(p.x - 13, p.y - 8); ctx.lineTo(p.x, p.y - 38); ctx.lineTo(p.x + 13, p.y - 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 24); ctx.lineTo(p.x, p.y - 38); ctx.lineTo(p.x + 8, p.y - 24); ctx.lineTo(p.x, p.y - 27); ctx.closePath(); ctx.fill(); }
          else if (m.theme === 'sand') { ctx.fillStyle = '#4a8a3a'; ctx.fillRect(p.x - 3, p.y - 26, 6, 26); ctx.fillRect(p.x - 10, p.y - 20, 4, 3); ctx.fillRect(p.x - 10, p.y - 24, 3, 6); ctx.fillRect(p.x + 6, p.y - 16, 4, 3); ctx.fillRect(p.x + 7, p.y - 20, 3, 6); ctx.fillStyle = '#6aaa52'; ctx.fillRect(p.x - 1, p.y - 26, 2, 24); }
          else if (m.theme === 'lava') { ctx.fillStyle = '#1c1412'; ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 2); ctx.lineTo(p.x - 3, p.y - 30); ctx.lineTo(p.x + 3, p.y - 14); ctx.lineTo(p.x + 11, p.y - 2); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ff6a1a'; ctx.fillRect(p.x - 2, p.y - 18, 2, 10); }
          else { ctx.fillStyle = r < 0.5 ? '#2f6a2a' : '#3a7a30'; ctx.beginPath(); ctx.arc(p.x, p.y - 22, 13, 0, 7); ctx.fill(); ctx.fillStyle = '#4a8a3a'; ctx.beginPath(); ctx.arc(p.x - 5, p.y - 26, 8, 0, 7); ctx.fill(); }
        }
      }
      if (t === 4) { ctx.strokeStyle = '#3d2a14'; ctx.beginPath(); ctx.moveTo(p.x - HW / 2, p.y - HH / 2); ctx.lineTo(p.x + HW / 2, p.y + HH / 2); ctx.stroke(); }
    }
  };
  // ---- bản đồ nhỏ: vẽ như bản đồ thật (hình thoi isometric), tối màu như Võ Lâm Truyền Kỳ, mũi tên đỏ là người chơi ----
  M.minimapGeom = function (m, w, h) {
    const span = m.w + m.h, s = Math.min((w - 8) / span, (h - 8) / (span / 2)), cx = w / 2, cy = h / 2, dx = (m.w - m.h) / 2, dy = span / 4;
    return { s, project: (x, y) => ({ x: cx + (x - y - dx) * s, y: cy + ((x + y) / 2 - dy) * s }) };
  };
  const PAL = {
    snow: ['#b4c4d2', '#8496a8', '#939ba6', '#2c6190', '#7a5a38', '#3a5f4e'], sand: ['#c2a068', '#a07c48', '#938a7c', '#2f8896', '#7a5a38', '#5a7c34'],
    lava: ['#4e3c38', '#33262a', '#6a5e58', '#b0401a', '#6a4a30', '#241915'], field: ['#4f7a35', '#8a6c45', '#8c8a84', '#2c6190', '#7a5a38', '#2d5a2a'],
  };
  const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function buildMinimap(m, w, h) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), g = M.minimapGeom(m, w, h), pal = PAL[m.theme] || PAL.field, hs = g.s / 2 + 0.9;
    const blocked = (x, y) => x < 0 || y < 0 || x >= m.w || y >= m.h || m.tiles[y][x] === 3 || m.tiles[y][x] === 4;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = m.tiles[y][x]; let col = pal[t] || pal[0];
      if (t === 3) { const n = blocked(x - 1, y) + blocked(x + 1, y) + blocked(x, y - 1) + blocked(x, y + 1), edge = x < 2 || y < 2 || x >= m.w - 2 || y >= m.h - 2; col = edge ? pal[5] : n >= 3 ? pal[3] : pal[5]; }  // dải liền kề = sông/hồ, ô lẻ = cây/đá, rìa = núi
      const q = g.project(x + 0.5, y + 0.5), k = 0.96 + hash2(x, y) * 0.08;
      c.fillStyle = col; c.beginPath(); c.moveTo(q.x, q.y - hs / 2 * 1.0); c.lineTo(q.x + hs, q.y); c.lineTo(q.x, q.y + hs / 2 * 1.0); c.lineTo(q.x - hs, q.y); c.closePath(); c.fill();
      if (k !== 1) { c.fillStyle = k > 1 ? 'rgba(255,255,255,' + (k - 1) * 0.5 + ')' : 'rgba(0,0,0,' + (1 - k) * 0.9 + ')'; c.fill(); }
      if (t === 3 && col === pal[5] && !(x < 2 || y < 2 || x >= m.w - 2 || y >= m.h - 2)) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(q.x, q.y - hs * 0.25, Math.max(1, hs * 0.5), 0, 7); c.fill(); } // chấm tối cho cây/đá
    }
    const tl = g.project(0, 0), tr = g.project(m.w, 0), br = g.project(m.w, m.h), bl = g.project(0, m.h);
    c.strokeStyle = 'rgba(214,170,80,.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(tl.x, tl.y); c.lineTo(tr.x, tr.y); c.lineTo(br.x, br.y); c.lineTo(bl.x, bl.y); c.closePath(); c.stroke();
    return cv;
  }
  M.drawMinimap = function (ctx, w, h, markers) {
    const m = M.current; if (!m) return;
    if ((!M.minimapCache || M.minimapCache.width !== w || M.minimapCache.height !== h) && typeof document !== 'undefined') M.minimapCache = buildMinimap(m, w, h);
    const g = M.minimapGeom(m, w, h);
    const bg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.62); bg.addColorStop(0, '#15110c'); bg.addColorStop(1, '#030201'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    if (M.minimapCache) ctx.drawImage(M.minimapCache, 0, 0);
    for (const k of markers || []) {
      const q = g.project(k.x + 0.5, k.y + 0.5), r = Math.max(1.6, (k.size || 3) / 2 + 0.4);
      if (k.kind === 'arrow') {   // người chơi: mũi tên đỏ viền trắng, quay theo hướng nhìn (đổi sang hệ chiếu của bản đồ)
        const a = Math.atan2((Math.cos(k.f || 0) + Math.sin(k.f || 0)) / 2, Math.cos(k.f || 0) - Math.sin(k.f || 0)); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4.5, -4.2); ctx.lineTo(-1.8, 0); ctx.lineTo(-4.5, 4.2); ctx.closePath(); ctx.fillStyle = '#e8281c'; ctx.fill(); ctx.lineWidth = 1.3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore(); continue;
      }
      if (k.kind === 'ring') { ctx.strokeStyle = k.color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(q.x, q.y, r + 1, (r + 1) / 2 + 0.6, 0, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(100,170,255,.35)'; ctx.fill(); continue; }
      ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fillStyle = k.color; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.stroke();
    }
    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.6); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.4)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  };
})();
