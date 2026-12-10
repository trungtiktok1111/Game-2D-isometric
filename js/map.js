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
  M.drawMinimap = function (ctx, w, h, markers, cam) {
    const m = M.current; if (!m) return;
    if (!M.minimapCache && typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = m.w; cv.height = m.h; const c = cv.getContext('2d');
      const cl = m.theme === 'snow' ? ['#dfe8f0', '#9fb0c0', '#8a8a90', '#5a90b8', '#7a5a35'] : m.theme === 'sand' ? ['#d8bf82', '#b8955a', '#8a8a90', '#3f9aa8', '#7a5a35'] : m.theme === 'lava' ? ['#4a3a38', '#2e2422', '#8a8a90', '#e0541a', '#7a5a35'] : ['#4f7a35', '#8a6c45', '#8a8a90', '#2f5f8f', '#7a5a35'];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { c.fillStyle = cl[m.tiles[y][x]]; c.fillRect(x, y, 1, 1); }
      M.minimapCache = cv;
    }
    const s = Math.min(w / m.w, h / m.h);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    if (M.minimapCache) { ctx.imageSmoothingEnabled = false; ctx.drawImage(M.minimapCache, 0, 0, m.w * s, m.h * s); }
    for (const k of markers || []) { ctx.fillStyle = k.color; ctx.fillRect(k.x * s - 1, k.y * s - 1, k.size || 3, k.size || 3); }
  };
})();
