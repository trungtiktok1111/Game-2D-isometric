(function () {
  const G = globalThis.Game;
  const { TILE_W, TILE_H } = G.Const;
  const HW = TILE_W / 2, HH = TILE_H / 2, Q = 4;   // Q: số vi ô mỗi chiều trong một ô (vi ô 16×8 px)
  // ảnh cảnh kiểu cũ (kinh thành, rừng): loại → tên file trong assets/environment
  G.Data.SceneryArt = { shop: 'jiangnan_shop', pavilion: 'jiangnan_pavilion', bamboo: 'bamboo_cluster', tree: 'broadleaf_tree', rock: 'moss_boulder', pine: 'snow_pine', ruin: 'desert_ruin', spire: 'lava_spire' };
  const M = { current: null, time: 0, Q };
  const Cam = { x: 0, y: 0, w: 800, h: 600,
    resize(w, h) { this.w = w; this.h = h; },
    follow(t, dt) { const tx = (t.x - t.y) * HW, ty = (t.x + t.y + 1) * HH; if (dt === undefined) { this.x = tx; this.y = ty; } else { const k = 1 - Math.pow(0.001, dt); this.x += (tx - this.x) * k; this.y += (ty - this.y) * k; } } };
  G.Camera = Cam; G.Map = M;

  M.sceneDepth = o => o.x + o.y + (o.kind === 'shop' || o.kind === 'pavilion' ? .75 : 0);
  M.load = function (id) { M.current = G.Data.Maps[id]; M.minimapCache = null; return M.current; };
  // Khu an toàn: cả bản đồ (m.safe) hoặc một vùng chữ nhật bên trong (m.safeZone: thôn/thành/sơn môn nằm giữa bãi quái); t = ô {x,y}
  // khu vực (vành) của bãi sơn môn tại ô (x,y): chỉ số 0..7 hoặc -1 nếu ở trong khu dân cư / bản đồ không chia khu
  M.areaIndex = (m, x, y) => {
    const z = m && m.safeZone; if (!z || !m.areas) return -1;
    const d = Math.max(z.x0 - x, x - z.x1, z.y0 - y, y - z.y1, 0); if (d <= 0) return -1;
    for (let i = 0; i < m.areas.length; i++) if (d >= m.areas[i].d0 && d < m.areas[i].d1) return i; return -1;
  };
  // tên hiện trên bản đồ nhỏ: sơn môn kèm tên khu vực săn (và dải cấp) nơi đang đứng; thôn/thành kèm 'Bãi săn' khi đã ra ngoài khu an toàn
  M.areaLabel = t => { const m = M.current, a = M.areaAt(t); if (a) return m.name + ' · ' + a.name + ' (Lv' + a.lo + '–' + a.hi + ')'; return m.safeZone && t && !M.safeAt(t) ? m.name + ' · Bãi săn' : m.name; };
  M.areaAt = t => { const m = M.current, i = t ? M.areaIndex(m, t.x, t.y) : -1; return i >= 0 ? m.areas[i] : null; };
  M.safeAt = t => { const m = M.current; if (!m || !t) return false; const z = m.safeZone; return z ? G.Places.inSafe(z, t.x, t.y) : !!m.safe; };
  M.isWalkable = (x, y) => { const m = M.current; return !!m && x >= 0 && y >= 0 && x < m.w && y < m.h && m.tiles[y][x] !== 3 && !(m.ground && [3,5].includes(m.ground[y][x]) && m.tiles[y][x]!==4); };
  const ARC = M.ARC = { thick: 9, rail: 10, ramp: 1 };
  M.bridgeArc = d => { const L = (d[4] === 'u' ? d[2] - d[0] : d[3] - d[1]) + 1, peak = Math.min(60, 16 + 10 * L); return { L, peak, clear: peak - ARC.thick }; };
  const arcSpan = M.arcSpan = d => { const u = d[4] === 'u'; return { u, s0: (u ? d[0] : d[1]) - 0.5 - ARC.ramp, s1: (u ? d[2] : d[3]) + 0.5 + ARC.ramp, w0: (u ? d[1] : d[0]) - 0.5, w1: (u ? d[3] : d[2]) + 0.5 }; };
  const arcH = M.arcH = (A, S, s) => s <= S.s0 || s >= S.s1 ? 0 : A.peak * Math.sin(Math.PI * (s - S.s0) / (S.s1 - S.s0));
  // độ nâng mặt cầu tại vị trí (x, y) (ô thực, tâm ô là số nguyên): 0 ngoài cầu
  M.deckLift = function (m, x, y) {
    for (const d of m.decks || []) { const S = arcSpan(d), s = S.u ? x : y, w = S.u ? y : x;
      if (s > S.s0 && s < S.s1 && w >= S.w0 && w <= S.w1) return arcH(M.bridgeArc(d), S, s); }
    return 0;
  };
  // trộn nền: rankAt(i, j) = hạng chất liệu ô; trường = tỉ lệ ô có hạng ≥ k quanh điểm (x, y) (tọa độ ô thực, tâm ô số nguyên), nội suy song tuyến giữa bốn tâm ô.
  // Đường viền 0.5 nối trung điểm giữa các tâm ô: bậc thang ô vuông thành đường chéo thẳng, đường rộng một ô giữ đủ bề ngang; hạng cao luôn nằm trong hạng thấp.
  M.groundField = (rankAt, k, x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = rankAt(i, j) >= k, b = rankAt(i + 1, j) >= k, c = rankAt(i, j + 1) >= k, d = rankAt(i + 1, j + 1) >= k;
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v; };
  const hs = (i, j) => { let n = Math.imul(i + 7919, 374761393) ^ Math.imul(j + 104729, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), a = hs(i, j), b = hs(i + 1, j), c = hs(i, j + 1), d = hs(i + 1, j + 1);
    return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V; };
  M.groundNoise = (x, y) => vn(x * 1.7, y * 1.7) * 0.7 + vn(x * 4.1 + 31, y * 4.1 + 17) * 0.3;   // gợn mép nền tự nhiên, trong [-1, 1]
  M.groundAlpha = (f, n) => { const t = (f + 0.12 * n - 0.43) / 0.14; return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };   // mép mềm ~1/7 ô
  // mặt nước: khoảng cách (ô) từ mỗi ô nước tới bờ gần nhất trong vùng x0..x1 × y0..y1 (ô đất = 0, ô nước sát bờ = 1, tối đa cap); quét hai lượt kiểu chamfer 8 hướng
  M.shoreDist = function (wet, x0, y0, x1, y1, cap) {
    const w = x1 - x0 + 1, h = y1 - y0 + 1, d = new Float32Array(w * h), D2 = Math.SQRT2;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = wet(x0 + i, y0 + j) ? cap : 0;
    const relax = (i, j, di, dj, c) => { const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= w || v >= h) return; const k = j * w + i, q = d[v * w + u] + c; if (q < d[k]) d[k] = q; };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[j * w + i]) { relax(i, j, -1, 0, 1); relax(i, j, 0, -1, 1); relax(i, j, -1, -1, D2); relax(i, j, 1, -1, D2); }
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) if (d[j * w + i]) { relax(i, j, 1, 0, 1); relax(i, j, 0, 1, 1); relax(i, j, 1, 1, D2); relax(i, j, -1, 1, D2); }
    return { d, x0, y0, w, h };
  };
  // màu nước theo độ sâu k (0 = sát bờ, 1 = giữa dòng sâu) và khí hậu vùng
  const WATER = { grass: [[104, 170, 158], [24, 74, 96]], sand: [[110, 196, 182], [26, 104, 122]], snow: [[132, 176, 196], [30, 70, 98]] };
  M.waterTone = (k, theme) => { const [a, b] = WATER[theme] || WATER.grass, t = Math.max(0, Math.min(1, k)), e = t * t * (3 - 2 * t); return [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * e)); };
  // nắng: một hướng chung cho cả thế giới. Mỗi px chiều cao trên màn hình đổ bóng sang phải kx px, lên ky px = dọc trục ô (−y) của góc chiếu isometric 2:1,
  // tức bóng ngả ra sau, chếch phải so với camera. Bóng là hình của chính vật thể (xiên theo phép biến đổi này), phần dưới mốc chân không xiên.
  const SUN = M.SUN = { kx: 0.6, ky: 0.3 };
  M.shadowAt = (bx, by, x, y) => { const h = by - y; return h <= 0 ? { x, y } : { x: x + SUN.kx * h, y: by - SUN.ky * h }; };
  M.shadowBase = (o, b) => b.anchored || !o.fp ? b.by : b.by - Math.max(1, o.fp) * HH;   // nhà: mốc giữa nền chiếm; cây, người: mốc chân
  M.shadowXform = (c, bx, by) => { c.translate(bx, by); c.transform(1, 0, -SUN.kx, SUN.ky, 0, 0); c.translate(-bx, -by); };
  M.toScreen = (tx, ty, cam) => ({ x: (tx - ty) * HW - cam.x + cam.w / 2, y: (tx + ty + 1) * HH - cam.y + cam.h / 2 });
  // khung vẽ của hình: mặc định giữa cạnh dưới đặt trước góc nền; hình có anchor [u, v] (cổng ráp từ mảnh) đặt điểm đó vào tâm ô
  const SNAP = { b: 1, s: 1, f: 1, p: 1 };
  M.propBox = function (o, cam) {
    const a = G.Data.Props[o.kind]; if (!a) return null;
    const sc = (G.Places ? G.Places.scaleOf(o.kind) : 1) * (o.s || 1), w = a.w * sc, h = a.h * sc, c = M.toScreen(o.x, o.y, cam);
    if (a.anchor) return { x: c.x - (o.flip ? 1-a.anchor[0] : a.anchor[0]) * w, y: c.y - a.anchor[1] * h, w, h, cx: c.x, by: c.y, anchored: true };
    const n = Math.max(1, o.fp), cy = c.y + (n - 1) * HH; let by = cy + (o.fp ? (a.tag === 'w' ? n * HH - 4 : w * 0.2) : 4), x = c.x - w / 2, dx = 0;   // tường, tháp: đáy hình ở đỉnh trước khối n×n ô
    // nhà, sạp, tượng: dịch hình (tối đa nửa ô) cho điểm thấp nhất của đáy rơi đúng một đỉnh ô lưới → mép đáy chạy theo đường lưới, ô chặn khít mặt đáy
    const f = SNAP[a.tag] && G.Data.PropFeet && G.Data.PropFeet[o.kind];
    if (f) { let gv = Infinity, lo = -1, hi = -1; for (let i = 0; i < 32; i++) { const v = f[o.flip ? 31 - i : i]; if (v < 0) continue; if (v < gv) { gv = v; lo = hi = i; } else if (v === gv) hi = i; }
      if (lo >= 0) { const rs = v => Math.sign(v) * Math.round(Math.abs(v)), rx = x + ((lo + hi) / 2 + 0.5) * w / 32 - c.x, ry = by - gv / 1000 * h - (c.y - HH), u = rx / HW, t = ry / HH; let e = rs(u), k = Math.round(t);   // làm tròn đối xứng: hình lật ngang dịch đối xứng
        if ((e + k) & 1) { if (Math.abs(u - e) > Math.abs(t - k)) e += u > e ? 1 : -1; else k += t > k ? 1 : -1; }
        dx = e * HW - rx; by += k * HH - ry; x += dx; } }
    return { x, y: by - h, w, h, cx: c.x + dx, by };
  };
  // Mặt đế theo hình. Đường đáy (G.Data.PropFeet: điểm thấp nhất còn đặc của 32 dải dọc) là viền trước của mặt đế; viền sau lấy đối xứng
  // tâm qua trung điểm hai mút trái/phải (đúng với mọi nền hình bình hành a×b của góc chiếu isometric). Ô có tâm nằm giữa hai viền thì bị chặn.
  // Chỉ lấy phần chạm đất (thân, rễ, chân, nền nhà: dải có đáy không cao hơn chữ V dốc ±½ qua điểm thấp nhất), bỏ mái hiên và tán lá chìa ra: người đi dưới được.
  // Hình vẽ cũng chia dải dọc (rộng ≥ 16px), mỗi dải xếp lớp theo đáy của chính nó (M.propSlices) để người đứng sát mép trước được vẽ đè lên vật.
  const BASE = new Map(), Z = { x: 0, y: 0, w: 0, h: 0 }, NS = 32, SLICE_PX = 16, SOLID = { b: 1, s: 1, w: 1, f: 1 }, DEEP = 0.3;
  M.propScenery = p => ({ x: p.x, y: p.y, kind: p.k, fp: p.fp, flip: p.flip, prop: true, s: p.s, ground: p.ground, pass: p.pass, collisionState: p.collisionState });
  function baseOf(o) {
    const f = G.Data.PropFeet && G.Data.PropFeet[o.kind], a = G.Data.Props[o.kind]; if (!f || !a) return null;
    const ck = [o.kind, o.s || 1, o.flip ? 1 : 0, o.fp || 0].join('|'); if (BASE.has(ck)) return BASE.get(ck);
    const b = M.propBox(Object.assign({}, o, { x: 0, y: 0 }), Z), sw = b.w / NS, by = b.y + b.h, g = i => f[o.flip ? NS - 1 - i : i];
    const on = []; for (let i = 0; i < NS; i++) if (g(i) >= 0) on.push(i);
    let r = null;
    if (on.length) {
      const raw = new Float64Array(NS).fill(NaN); for (const i of on) raw[i] = by - g(i) / 1000 * b.h;
      const fill = (arr, lo, hi) => { let last = -1; for (let i = lo; i <= hi; i++) if (!isNaN(arr[i])) { if (last >= 0) for (let k = last + 1; k < i; k++) arr[k] = arr[last] + (arr[i] - arr[last]) * (k - last) / (i - last); last = i; } return arr; };
      fill(raw, on[0], on[on.length - 1]);
      let c0 = on[0], c1 = on[on.length - 1];
      {   // phần chạm đất: dải có đáy không cao hơn chữ V dốc ±½ qua điểm thấp nhất quá 8px (bỏ mái hiên, tán lá chìa ra hai bên)
        const lo = Math.max(...on.map(i => raw[i])), low = on.filter(i => raw[i] === lo), xb = (low[0] + low[low.length - 1] + 1) / 2 * sw;
        const near = i => !isNaN(raw[i]) && raw[i] >= lo - Math.abs((i + 0.5) * sw - xb) * 0.5 - 8;
        const nr = on.filter(near); c0 = nr[0]; c1 = nr[nr.length - 1];   // mọi dải chạm đất, kể cả chân trụ hai bên cổng vòm
        for (let i = c0; i <= c1; i++) if (!near(i)) raw[i] = NaN; fill(raw, c0, c1);   // chỗ hở giữa (lỗ vòm, gầm sàn) nối thẳng qua các điểm chạm đất hai bên
      }
      const xL = b.x + c0 * sw, xR = b.x + (c1 + 1) * sw, Cx = (xL + xR) / 2, Cy = (raw[c0] + raw[c1]) / 2;
      const tp = G.Data.PropTop && G.Data.PropTop[o.kind], roof = i => { const v = tp ? tp[o.flip ? NS - 1 - i : i] : -1; return v >= 0 ? by - v / 1000 * b.h : b.y; };
      const strip = X => Math.floor((X - b.x) / sw);
      // đáy trước hình chữ V rõ (nhà hộp nhìn chéo: đối xứng tâm ra đúng mặt đáy hình thoi): không lùi thêm (hai đầu mút không lòi ô ra ngoài đáy); đáy phẳng (đền, tường) thì lùi DEEP chiều cao
      let vd = 0; for (let i = c0; i <= c1; i++) { const X = b.x + (i + 0.5) * sw, F = raw[i], m = Math.min(xR - 0.01, Math.max(xL, 2 * Cx - X)), q = raw[Math.min(c1, Math.max(c0, Math.floor((m - b.x) / sw)))]; if (!isNaN(F) && !isNaN(q)) vd = Math.max(vd, F - (2 * Cy - q)); }
      const deep = SOLID[a.tag] ? (a.tag !== 'w' && vd >= (xR - xL) / 4 ? 0 : DEEP * b.h) : 0;
      const front0 = X => { const i = strip(X); return i < c0 || i > c1 ? NaN : raw[i]; };
      // viền sau: đối xứng tâm của viền trước (mặt đáy hình thoi); nhà, sạp, tường, cảnh lớn lùi ít nhất min(DEEP chiều cao hình, 1/8 bề ngang đáy): nhà cao tầng không chặn đất sau lưng dưới mái (nét vẽ gói không đúng tỉ lệ 2:1 nên đối xứng hay mỏng quá), nhưng không cao hơn đỉnh hình
      const back0 = X => { const F = front0(X); return Math.max(roof(strip(X)) + 8, Math.min(2 * Cy - front0(Math.min(xR - 0.01, Math.max(xL, 2 * Cx - X))), F - deep)); };
      // nhà, sạp, cảnh lớn, tượng: đáy là hai cạnh thấp nhất của hình (góc trái → đỉnh dưới cùng → góc phải), kẻ hai cạnh song song khép thành hình bình hành
      // đáy có đoạn phẳng (nền vát góc): lấy cả đoạn phẳng B1→B2, hai cạnh bên kéo dài gặp nhau ở góc P, đỉnh sau T = L + R − P
      let lo = -Infinity; for (let i = c0; i <= c1; i++) if (!isNaN(raw[i]) && raw[i] > lo) lo = raw[i];
      const tol = Math.max(2, b.h * 0.015); let l0 = -1, l1 = -1; for (let i = c0; i <= c1; i++) if (raw[i] >= lo - tol) { if (l0 < 0) l0 = i; l1 = i; }
      const yL = raw[c0], yR = raw[c1]; let x1 = b.x + (l0 + 0.5) * sw, x2 = b.x + (l1 + 0.5) * sw, y1b = raw[l0], y2b = raw[l1];
      if (x2 - x1 < (xR - xL) * 0.1) { x1 = x2 = b.x + (l0 + l1 + 1) / 2 * sw; y1b = y2b = lo; }
      const para = (SOLID[a.tag] && a.tag !== 'w' || a.tag === 'p') && x1 - xL >= (xR - xL) * 0.12 && xR - x2 >= (xR - xL) * 0.12;
      const sL = (y1b - yL) / Math.max(1e-6, x1 - xL), sR = (yR - y2b) / Math.max(1e-6, xR - x2), px = sL - sR > 1e-6 ? (y2b - yL + sL * xL - sR * x2) / (sL - sR) : (x1 + x2) / 2, py = yL + sL * (px - xL);
      const xT = xL + xR - px, yT = yL + yR - py, lin = (X, x0, y0, xx, yy) => xx === x0 ? y0 : y0 + (yy - y0) * (X - x0) / (xx - x0);
      const front = para ? X => X < xL || X >= xR ? NaN : X <= x1 ? lin(X, xL, yL, x1, y1b) : X <= x2 ? lin(X, x1, y1b, x2, y2b) : lin(X, x2, y2b, xR, yR) : front0;
      const back = para ? X => X <= xT ? lin(X, xL, yL, xT, yT) : lin(X, xT, yT, xR, yR) : back0;
      const cells = []; let y0 = Infinity, y1 = -Infinity; for (let i = c0; i <= c1; i++) { const X = b.x + (i + 0.5) * sw; y1 = Math.max(y1, raw[i]); y0 = Math.min(y0, back(X)); } if (para) y0 = Math.min(y0, yT);
      // nhà, sạp, tượng, đèn đá: ô nào từ một phần ba diện tích trở lên nằm trên mặt đáy thì chặn (phần đáy không còn chỗ hở để đi xuyên); hình được dịch khớp lưới nên ô ở mép không lòi xa; hình khác (cây, tường): tâm ô nằm trong là đủ
      const inB = (X, Y) => X >= xL && X < xR && Y <= front(X) && Y >= back(X), K = 6;
      const frac = (X0, Y0) => { let n = 0; for (let p = 0; p < K; p++) for (let q = 0; q < K; q++) { const u = (p + 0.5) / K - 0.5, v = (q + 0.5) / K - 0.5; if (inB(X0 + (u - v) * HW, Y0 + (u + v) * HH)) n++; } return n / (K * K); };
      const AREA = (SOLID[a.tag] && a.tag !== 'w') || a.tag === 'p';
      for (let d = Math.ceil(y0 / HH - 2); d <= Math.floor(y1 / HH); d++) for (let e = Math.floor(xL / HW) - 1; e <= Math.ceil(xR / HW) + 1; e++) {
        if ((d + e) & 1) continue; const X = e * HW, Y = (d + 1) * HH;
        if (AREA ? frac(X, Y) >= (a.tag === 'p' ? 0.25 : 0.5) : (X >= xL && X < xR && Y <= front(X) && Y >= back(X))) cells.push([(d + e) / 2, (d - e) / 2]);
      }
      if (AREA && !cells.length) { let best = null, bf = 0; for (let d = Math.ceil(y0 / HH - 2); d <= Math.floor(y1 / HH); d++) for (let e = Math.floor(xL / HW) - 1; e <= Math.ceil(xR / HW) + 1; e++) { if ((d + e) & 1) continue; const f = frac(e * HW, (d + 1) * HH); if (f > bf) { bf = f; best = [(d + e) / 2, (d - e) / 2]; } } if (best) cells.push(best); }   // đế nhỏ hơn nửa ô: chặn ô chứa nhiều đế nhất
      // dải vẽ: độ sâu = đáy cao nhất (xa nhất) trong dải; ngoài phần chạm đất (tán lá, mái hiên) lấy đáy của mép chạm đất gần nhất
      const k = Math.max(1, Math.round(SLICE_PX / sw)), slices = [];
      for (let i = 0; i < NS; i += k) {
        let y = Infinity; for (let t = i; t < Math.min(NS, i + k); t++) { const q = Math.min(c1, Math.max(c0, t)), v = raw[q]; if (!isNaN(v)) y = Math.min(y, v); }
        slices.push({ i0: i, i1: Math.min(NS, i + k), x0: b.x + i * sw, x1: b.x + Math.min(NS, i + k) * sw, depth: (isFinite(y) ? y : by) / HH - 1 });
      }
      // vi ô (¼ ô mỗi chiều, 16×8 px): chặn vi ô có tâm nằm trên mặt đáy — mép chặn lệch mép đáy không quá nửa vi ô
      const micro = [], tu = (X, Y) => (X / HW + Y / HH - 1) / 2, tv = (X, Y) => (Y / HH - 1 - X / HW) / 2, cs = [[xL, y0], [xR, y0], [xL, y1], [xR, y1]];
      const i0 = Math.floor((Math.min(...cs.map(c => tu(...c))) + 0.5) * Q) - 1, i1 = Math.ceil((Math.max(...cs.map(c => tu(...c))) + 0.5) * Q) + 1, j0 = Math.floor((Math.min(...cs.map(c => tv(...c))) + 0.5) * Q) - 1, j1 = Math.ceil((Math.max(...cs.map(c => tv(...c))) + 0.5) * Q) + 1;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const u = (i + 0.5) / Q - 0.5, v = (j + 0.5) / Q - 0.5; if (inB((u - v) * HW, (u + v + 1) * HH)) micro.push([i, j]); }
      r = { cells, micro, raw, bx: b.x, sw, slices, shape: { xL, xR, front, back } };
    }
    BASE.set(ck, r); return r;
  }
  // Authored ground geometry overrides the raster estimate; an intentionally empty state is valid.
  // Shape coordinates are tile units relative to the placement anchor, after the asset's standard size.
  G.Data.PropCollision = G.Data.PropCollision || {};
  // Calibrated on the actual gate sprites (two separate ground contacts, not the roof or the passage).
  // Coordinates are normalized to the sprite. Kept separate from the authored tile-unit shapes.
  const GATE_FEET = {
    ht_cong_thanh_v: [[[0,.87],[.19,.98],[.36,.88],[.36,.77],[.19,.69],[0,.78]],[[.64,.59],[.83,.69],[1,.59],[1,.49],[.82,.39],[.64,.49]]],
    ht_cong_thanh_u: [[[0,.59],[.17,.69],[.36,.59],[.36,.49],[.18,.39],[0,.49]],[[.64,.88],[.81,.98],[1,.87],[1,.78],[.81,.69],[.64,.77]]],
    m22_son_mon: [[[.01,.89],[.17,.98],[.46,.91],[.46,.85],[.27,.77],[.01,.85]],[[.57,.81],[.72,.90],[.98,.79],[.98,.72],[.81,.67],[.57,.75]]],
    vs_son_mon: [[[.03,.91],[.12,.99],[.43,.92],[.43,.85],[.30,.81],[.03,.88]],[[.62,.77],[.74,.86],[.99,.78],[.99,.69],[.84,.63],[.62,.70]]],
    m23_cong_ben: [[[.03,.88],[.18,.98],[.43,.91],[.43,.79],[.20,.73],[.03,.79]],[[.63,.75],[.72,.87],[.98,.78],[.98,.71],[.82,.65],[.63,.66]]],
    kn_cong_do: [[[.01,.90],[.13,.99],[.43,.90],[.43,.79],[.29,.73],[.01,.84]],[[.60,.70],[.72,.80],[.98,.70],[.98,.62],[.82,.55],[.60,.63]]],
    m18_ngoai_mon_song: [[[0,.91],[.12,.99],[.46,.91],[.46,.84],[.33,.77],[0,.84]],[[.62,.72],[.73,.80],[.99,.68],[.99,.62],[.84,.53],[.62,.65]]],
    m19_cong_thi_tran: [[[0,.91],[.13,.99],[.43,.94],[.43,.84],[.28,.80],[0,.85]],[[.64,.77],[.75,.85],[.99,.75],[.99,.66],[.83,.60],[.64,.69]]],
    kit_tt_cong_x: [[[.05,.94],[.13,1],[.48,1],[.48,.89],[.34,.83],[.05,.87]],[[.65,.90],[.73,.97],[.95,.84],[.95,.77],[.82,.70],[.65,.80]]],
    kit_tt_cong_y: [[[.04,.79],[.13,.86],[.35,.98],[.35,.89],[.19,.76],[.04,.71]],[[.54,.91],[.67,1],[.95,1],[.95,.91],[.78,.81],[.54,.83]]]
  };
  M.gateFeet = GATE_FEET;
  const collisionCache = new Map();
  M.collisionMicro = o => {
    if(!o.prop)return null;const d = G.Data.PropCollision[o.kind], gate=GATE_FEET[o.kind]; if ((!d || d.status !== 'verified')&&!gate) return null;
    const box=gate && M.propBox({...o,x:0,y:0},Z);
    const shapes = d && d.status==='verified' ? (d.states && d.states[o.collisionState || d.defaultState] || d.shapes) : gate.map(points=>({type:'polygon',points:points.map(([u,v])=>{const X=box.x+(o.flip?1-u:u)*box.w,Y=box.y+v*box.h;return [(X/HW+Y/HH-1)/2,(Y/HH-1-X/HW)/2];})}));

    if (!Array.isArray(shapes)) return null;
    const authored=d&&d.status==='verified', scale = authored ? (o.s || 1) : 1, cacheKey=JSON.stringify([o.kind,scale,!!o.flip,o.fp,shapes]);
    if(collisionCache.has(cacheKey)) return collisionCache.get(cacheKey);
    const out=new Map(), tr=(x,y)=>authored&&o.flip?[y*scale,x*scale]:[x*scale,y*scale];
    const clip=(points,axis,v,side)=>{const r=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],A=(a[axis]-v)*side,B=(b[axis]-v)*side;if(A>=0)r.push(a);if((A<0&&B>0)||(A>0&&B<0)){const t=A/(A-B);r.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return r;};
    for(const shape of shapes){
      let bounds, hit;
      if(shape.type==='circle'||shape.type==='ellipse'){
        const [x,y]=tr(shape.x,shape.y),r=shape.type==='circle'?shape.r:shape.rx,t=shape.type==='circle'?shape.r:shape.ry,rx=(o.flip?t:r)*scale,ry=(o.flip?r:t)*scale;
        if(!(rx>0&&ry>0))continue; bounds=[x-rx,y-ry,x+rx,y+ry];
        hit=(a,b,c,e)=>((Math.max(a-x,0,x-c)/rx)**2+(Math.max(b-y,0,y-e)/ry)**2)<1;
      }else{
        const {x,y,w,h}=shape, p=shape.type==='rect'?[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]:shape.type==='polygon'?shape.points:null;
        if(!Array.isArray(p)||p.length<3)continue;const pts=p.map(([u,v])=>tr(u,v));
        bounds=[Math.min(...pts.map(v=>v[0])),Math.min(...pts.map(v=>v[1])),Math.max(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[1]))];
        hit=(a,b,c,e)=>{const q=clip(clip(clip(clip(pts,0,a,1),0,c,-1),1,b,1),1,e,-1);let area=0;for(let k=0;k<q.length;k++){const v=q[k],w=q[(k+1)%q.length];area+=v[0]*w[1]-v[1]*w[0];}return Math.abs(area)>1e-10;};
      }
      if(!bounds.every(Number.isFinite))continue;
      for(let i=Math.floor((bounds[0]+.5)*Q);i<Math.ceil((bounds[2]+.5)*Q);i++)for(let j=Math.floor((bounds[1]+.5)*Q);j<Math.ceil((bounds[3]+.5)*Q);j++){const x=i/Q-.5,y=j/Q-.5;if(hit(x,y,x+1/Q,y+1/Q))out.set(i+','+j,[i,j]);}
    }
    const r=[...out.values()];collisionCache.set(cacheKey,r);if(collisionCache.size>4096)collisionCache.delete(collisionCache.keys().next().value);return r;
  };
  M.baseCells = o => { const r = baseOf(o); return r ? r.cells.map(([i, j]) => [o.x + i, o.y + j]) : []; };
  M.feetCells = M.baseCells;
  M.baseMicro = o => { const r = baseOf(o); return r ? r.micro : null; };   // vi ô chặn (tương đối: vi ô 0..3 là ô của vật)
  M.baseShape = o => { const r = baseOf(o); return r ? r.shape : null; };   // viền trước/sau của mặt đế (tọa độ thế giới khi vật ở ô 0,0): công cụ đo và kiểm thử
  // đáy của hình tại hoành độ X (tọa độ thế giới, camera gốc): dùng cho kiểm thử và xếp lớp
  M.bottomAt = (o, X) => { const r = baseOf(o); if (!r) return NaN; const ox = (o.x - o.y) * HW, oy = (o.x + o.y) * HH, i = Math.max(0, Math.min(NS - 1, Math.floor((X - ox - r.bx) / r.sw))); return r.raw[i] + oy; };
  M.propSlices = o => { const r = baseOf(o); if (!r) return null; const ox = (o.x - o.y) * HW, d = o.x + o.y; return r.slices.map(s => ({ i0: s.i0, i1: s.i1, n: NS, x0: s.x0 + ox, x1: s.x1 + ox, depth: s.depth + d })); };
  M.toTileF = (sx, sy, cam) => { const wx = sx + cam.x - cam.w / 2, wy = sy + cam.y - cam.h / 2; return { x: (wx / HW + wy / HH) / 2 - 0.5, y: (wy / HH - wx / HW) / 2 - 0.5 }; };   // điểm chính xác (có lẻ), tâm ô = số nguyên
  M.toTile = (sx, sy, cam) => {
    const wx = sx + cam.x - cam.w / 2, wy = sy + cam.y - cam.h / 2;
    return { x: Math.floor((wx / HW + wy / HH) / 2), y: Math.floor((wy / HH - wx / HW) / 2) };
  };

  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const oct = (a, b) => { const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  // thành có tường theo dáng thần thú: đường giữa trong và ngoài khu an toàn đi qua cổng gần nhất (trong → cổng → ngoài), mỗi chặng một lần tìm đường
  M.findPath = function (from, to) {
    const m = M.current, z = m && m.safeZone, gs = m && Array.isArray(m.gates) && m.gates.filter(g => g.in && g.out), PL = G.Places;
    if (z && z.cells && gs && gs.length && PL) { const a = PL.inSafe(z, from.x, from.y), b = PL.inSafe(z, Math.floor(to.x), Math.floor(to.y));
      if (a !== b) { const d = (p, q) => Math.hypot(p.x - q[0], p.y - q[1]), cost = u => d(from, a ? u.in : u.out) + d(to, a ? u.out : u.in);
        let first = null; for (const gt of gs.slice().sort((u, v) => cost(u) - cost(v))) {   // thử lần lượt từ cổng gần nhất: thành lớn có thể chia thân thú thành nhiều mảng
          const pts = (a ? [gt.in, gt.out] : [gt.out, gt.in]).map(([x, y]) => ({ x, y })); let cur = from, out = [], ok = true;
          for (const q of pts.concat([to])) { const seg = raw(cur, q), e = seg[seg.length - 1]; out = out.concat(seg); if (!e || e.x !== Math.floor(q.x) || e.y !== Math.floor(q.y)) { ok = false; break; } cur = e; }
          if (ok) return out; first = first || out; }
        return first; } }
    return raw(from, to);
  };
  function raw(from, to) {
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
    while (open.length && exp++ < 30000) {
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
  }

  // ---- vi ô: chặn và đi lại mịn tới 16×8 px. m.subMask: ô → 16 bit (bit = vi ô bị chặn), chỉ cho ô có vật chặn một phần; ô khác theo ô đi lại thường ----
  M.microFreeAt = (m,i,j) => { if(!m)return false;const x=i>>2,y=j>>2;if(x<0||y<0||x>=m.w||y>=m.h)return false;if(m.ground&&[3,5].includes(m.ground[y][x])&&m.tiles[y][x]!==4)return false;const k=y*m.w+x,sm=m.subMask;if(sm&&sm.has(k))return !(sm.get(k)&(1<<((j&3)*4+(i&3))));const w=m.edWalk?m.edWalk[k]:2;return w===2?m.tiles[y][x]!==3:w===1; };
  M.microFree = (i,j) => M.microFreeAt(M.current,i,j);
  const mc = v => (v + 0.5) / Q - 0.5, mi = v => Math.floor((v + 0.5) * Q);
  M.positionFreeOnMap = (m,p) => !!p && Number.isFinite(p.x)&&Number.isFinite(p.y)&&M.microFreeAt(m,mi(p.x),mi(p.y));
  // Exact supercover traversal: no skipped micro-cells, including the two sides of a diagonal corner.
  M.segmentFreeOnMap = (m,a,b) => {
    if(!m||!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return false;
    let x=mi(a.x),y=mi(a.y);const ex=mi(b.x),ey=mi(b.y),dx=(b.x-a.x)*Q,dy=(b.y-a.y)*Q,sx=Math.sign(dx),sy=Math.sign(dy),ax=(a.x+.5)*Q,ay=(a.y+.5)*Q;
    let tx=sx?((sx>0?x+1:x)-ax)/dx:Infinity,ty=sy?((sy>0?y+1:y)-ay)/dy:Infinity;
    if(!M.microFreeAt(m,x,y))return false;
    while(x!==ex||y!==ey){
      const xx=x===ex?Infinity:tx, yy=y===ey?Infinity:ty;
      if(Math.abs(xx-yy)<1e-10){if(!M.microFreeAt(m,x+sx,y)||!M.microFreeAt(m,x,y+sy))return false;x+=sx;y+=sy;tx+=1/Math.abs(dx);ty+=1/Math.abs(dy);}
      else if(xx<yy){x+=sx;tx+=1/Math.abs(dx);}else{y+=sy;ty+=1/Math.abs(dy);}
      if(!M.microFreeAt(m,x,y))return false;
    }return true;
  };
  M.segmentFree=(a,b)=>M.segmentFreeOnMap(M.current,a,b);
  const safePrefix=(from,path)=>{const out=[];let a=from;for(const b of path){if(!M.segmentFree(a,b))break;out.push(b);a=b;}return out;};
  // đường đi theo ô → đường đi theo vi ô trong dải ô quanh nó: đi sát mép vật, không cắt qua vi ô chặn; goal = điểm bấm chính xác (tọa độ ô, có lẻ)
  M.refinePath = function (from, path, goal) {
    const m = M.current; if (!m) return path; if (!m.subMask || !m.subMask.size) return safePrefix(from,path);
    const W = m.w, H = m.h, all = [from, ...path]; if (goal) all.push(goal);
    let tx0 = Infinity, ty0 = Infinity, tx1 = -Infinity, ty1 = -Infinity; for (const p of all) { const x = Math.round(p.x), y = Math.round(p.y); tx0 = Math.min(tx0, x); ty0 = Math.min(ty0, y); tx1 = Math.max(tx1, x); ty1 = Math.max(ty1, y); }
    tx0 = Math.max(0, tx0 - 1); ty0 = Math.max(0, ty0 - 1); tx1 = Math.min(W - 1, tx1 + 1); ty1 = Math.min(H - 1, ty1 + 1);
    const TW = tx1 - tx0 + 1, TH = ty1 - ty0 + 1, band = new Uint8Array(TW * TH); let touch = false;   // dải ô quanh đường đi (mỗi ô trên đường và 8 ô kề)
    const add = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx - tx0, b = y + dy - ty0; if (a >= 0 && b >= 0 && a < TW && b < TH && !band[b * TW + a]) { band[b * TW + a] = 1; if (!touch && m.subMask.has((b + ty0) * W + a + tx0)) touch = true; } } };
    let prev = null; for (const p of all) { const x = Math.round(p.x), y = Math.round(p.y); add(x, y); if (prev && Math.max(Math.abs(prev.x - x), Math.abs(prev.y - y)) > 1) { const k = Math.max(Math.abs(prev.x - x), Math.abs(prev.y - y)); for (let t = 1; t < k; t++) add(Math.round(prev.x + (x - prev.x) * t / k), Math.round(prev.y + (y - prev.y) * t / k)); } prev = { x, y }; }
    if (!touch) return safePrefix(from,path);   // đồng trống: giữ đường theo ô, không tốn thêm
    const tgt = goal || path[path.length - 1]; if (!tgt) return safePrefix(from,path);
    const MX = tx0 * Q, MY = ty0 * Q, MW = TW * Q, MH = TH * Q, N = MW * MH, okc = new Int8Array(N), si = mi(from.x), sj = mi(from.y);
    const ok = (i, j) => { if (i === si && j === sj) return true; const a = i - MX, b = j - MY; if (a < 0 || b < 0 || a >= MW || b >= MH) return false; const c = b * MW + a; let v = okc[c]; if (!v) { v = okc[c] = band[(b >> 2) * TW + (a >> 2)] && M.microFree(i, j) ? 1 : -1; } return v > 0; };
    let gi = -1, gj = -1, bd = Infinity; const ti = mi(tgt.x), tj = mi(tgt.y), R = goal ? 8 : 3;
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { const i = ti + di, j = tj + dj; if (!ok(i, j)) continue; const d = Math.hypot(mc(i) - tgt.x, mc(j) - tgt.y); if (d < bd) { bd = d; gi = i; gj = j; } }
    if (gi < 0 || si < MX || sj < MY || si >= MX + MW || sj >= MY + MH) return safePrefix(from,path);
    const key = (i, j) => (j - MY) * MW + (i - MX), g = new Float32Array(N).fill(Infinity), par = new Int32Array(N).fill(-1), closed = new Uint8Array(N), open = [];
    const hh = (i, j) => { const a = Math.abs(i - gi), b = Math.abs(j - gj); return Math.max(a, b) + 0.414 * Math.min(a, b); };
    const push = e => { open.push(e); let x = open.length - 1; while (x > 0) { const q = (x - 1) >> 1; if (open[q][0] <= open[x][0]) break; [open[q], open[x]] = [open[x], open[q]]; x = q; } };
    const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let x = 0; for (;;) { const l = 2 * x + 1, r = l + 1; let s = x; if (l < open.length && open[l][0] < open[s][0]) s = l; if (r < open.length && open[r][0] < open[s][0]) s = r; if (s === x) break; [open[s], open[x]] = [open[x], open[s]]; x = s; } } return top; };
    g[key(si, sj)] = 0; push([hh(si, sj), si, sj]); let found = false, n = 0, best=key(si,sj), bestH=hh(si,sj);
    while (open.length && n++ < 80000) {
      const [, i, j] = pop(), ck = key(i, j); if (closed[ck]) continue; closed[ck] = 1;
      const h=hh(i,j);if(h<bestH){bestH=h;best=ck;} if (i === gi && j === gj) { found = true; break; }
      for (const [dx, dy] of DIRS) { const a = i + dx, b = j + dy; if (!ok(a, b) || (dx && dy && !(ok(i + dx, j) && ok(i, j + dy)))) continue; const nk = key(a, b); if (closed[nk]) continue; const ng = g[ck] + (dx && dy ? 1.414 : 1); if (ng < g[nk]) { g[nk] = ng; par[nk] = ck; push([ng + hh(a, b), a, b]); } }
    }
    if (!found && best===key(si,sj)) return safePrefix(from,path);
    const cells = []; for (let c = found?key(gi, gj):best; c >= 0; c = par[c]) cells.push(c); cells.reverse();
    const pts = cells.map(c => ({ x: mc(MX + c % MW), y: mc(MY + Math.floor(c / MW)) })); pts[0] = { x: from.x, y: from.y };
    if (found && goal && mi(goal.x) === gi && mi(goal.y) === gj) pts[pts.length - 1] = { x: goal.x, y: goal.y };
    const los = M.segmentFree;
    const out = []; for (let a = 0; a < pts.length - 1;) { let b = a + 1; while (b + 1 < pts.length && b - a < 24 && los(pts[a], pts[b + 1])) b++; out.push(pts[b]); a = b; }   // kéo thẳng đường: bỏ các điểm gãy thừa
    return safePrefix(from,out);
  };

  // đi bằng phím: bước tới (tối đa 1 ô) theo hướng ô, trượt dọc mép vật theo vi ô; null nếu quanh đó không có vật chặn một phần (dùng bước theo ô thường)
  M.microStep = function (base, dx, dy) {
    const m = M.current; if (!m || !m.subMask || !m.subMask.size) return null; const bx = Math.round(base.x), by = Math.round(base.y); let near = false;
    for (let j = -2; j <= 2 && !near; j++) for (let i = -2; i <= 2; i++) if (m.subMask.has((by + j) * m.w + bx + i)) { near = true; break; } if (!near) return null;
    const free = M.segmentFree;
    for (const [ux, uy] of [[dx, dy], [dx, 0], [0, dy]]) { if (!ux && !uy) continue; for (let k = Q; k >= 1; k--) { const t = { x: base.x + ux * k / Q, y: base.y + uy * k / Q }; if (free(base, t)) return t; } }
    return false;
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
      if (m.ground && m.ground[ty][tx] === 5) continue;   // ngoài rìa bản đồ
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
      if (t === 4 && !(m.ground && m.ground[ty][tx] === 3)) { ctx.strokeStyle = '#3d2a14'; ctx.beginPath(); ctx.moveTo(p.x - HW / 2, p.y - HH / 2); ctx.lineTo(p.x + HW / 2, p.y + HH / 2); ctx.stroke(); }
    }
  };
  // ---- bản đồ nhỏ kiểu Võ Lâm: cửa sổ nhìn cảnh THẬT (đất, cây, nhà) quanh người chơi, rộng hơn màn hình vài lần ----
  // Cảnh được vẽ một lần cho cả bản đồ ở tỉ lệ nhỏ (bitmap), mỗi lần vẽ chỉ cắt cửa sổ quanh người chơi. Phóng to khung = nhìn thấy nhiều hơn, tỉ lệ giữ nguyên.
  M.MM_S = 0.25;   // tỉ lệ bitmap cảnh (vẽ một lần, rồi thu nhỏ tiếp theo tỉ lệ bản đồ nhỏ)
  M.MM_K = 1 / 3;   // tỉ lệ mặc định khi không truyền k
  // màu chấm trên bản đồ nhỏ theo Võ Lâm: đồng đội xanh lá, người chơi khác (không tổ đội) đỏ, quái tím (boss tím to hơn)
  M.MM_COLORS = { party: '#38e048', player: '#ff3b2a', monster: '#b05cff', boss: '#d02bff' };
  M.mmColor = e => e.isBoss ? M.MM_COLORS.boss : e.isMonster ? M.MM_COLORS.monster : e.isParty ? M.MM_COLORS.party : M.MM_COLORS.player;
  M.MM_VIEW = 1.5;   // khung thường nhìn được 1,5 lần màn game mỗi chiều: người chơi thấy cả phần ngoài màn hình ("phía trước có gì")
  M.MM_BIG = 2;    // khung phóng to = 2 lần khung thường mỗi chiều, cùng tỉ lệ → nhìn rộng 3 lần màn game
  // khung thường ~13% chiều rộng cửa sổ như bản đồ nhỏ Võ Lâm (cùng tỉ lệ cạnh với màn game) → tỉ lệ ≈ 1/11
  M.mmSize = (big, vw, vh) => { const w0 = Math.max(150, Math.min(260, Math.round(vw * 0.13))), h0 = Math.round(w0 * vh / vw), k = big ? M.MM_BIG : 1; return { w: Math.round(w0 * k), h: Math.round(h0 * k) }; };
  M.mmScale = (vw, vh) => M.mmSize(false, vw, vh).w / (M.MM_VIEW * vw);   // px bản đồ nhỏ / px thế giới, suy ra từ cỡ khung và tầm nhìn mong muốn
  const wx = (x, y) => (x - y) * HW, wy = (x, y) => (x + y + 1) * HH;
  M.minimapView = function (w, h, focus, k) {
    k = k || M.MM_K; const fx = wx(focus.x, focus.y), fy = wy(focus.x, focus.y), x0 = fx - w / 2 / k, y0 = fy - h / 2 / k;
    return { k, x0, y0, project: (x, y) => ({ x: (wx(x, y) - x0) * k, y: (wy(x, y) - y0) * k }), viewRect: cam => ({ x: (cam.x - cam.w / 2 - x0) * k, y: (cam.y - cam.h / 2 - y0) * k, w: cam.w * k, h: cam.h * k }) };
  };
  // điểm (qx, qy) trên bản đồ nhỏ → ô bản đồ (đảo ngược phép chiếu của minimapView)
  M.minimapTile = function (w, h, focus, k, qx, qy) { const v = M.minimapView(w, h, focus, k), a = (qx / v.k + v.x0) / HW, b = (qy / v.k + v.y0) / HH - 1; return { x: Math.floor((a + b) / 2), y: Math.floor((b - a) / 2) }; };
  M.sceneStale = (sc, ready) => !sc || (!sc.ready && !!ready);   // cảnh vẽ lúc ảnh chưa tải xong (hình dự phòng) thì vẽ lại khi ảnh đã sẵn sàng
  const artReady = () => !M.assetsReady || M.assetsReady();
  function buildScene(m) {
    const S = Math.min(M.MM_S, 4800 / ((m.w + m.h) * HW)), minX = -m.h * HW, maxX = m.w * HW, maxY = (m.w + m.h) * HH;
    const cv = document.createElement('canvas'); cv.width = Math.ceil((maxX - minX) * S); cv.height = Math.ceil(maxY * S); const c = cv.getContext('2d');
    c.scale(S, S); c.beginPath(); c.moveTo(0 - minX, 0); c.lineTo(m.w * HW - minX, m.w * HH); c.lineTo((m.w - m.h) * HW - minX, (m.w + m.h) * HH); c.lineTo(-m.h * HW - minX, m.h * HH); c.closePath(); c.clip();
    const cam = { x: (minX + maxX) / 2, y: maxY / 2, w: maxX - minX, h: maxY };
    M.draw(c, cam);
    if (M.visibleScenery && M.drawScenery) for (const o of M.visibleScenery(cam).sort((a, b) => M.sceneDepth(a) - M.sceneDepth(b))) M.drawScenery(c, o, cam);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(8,6,3,.16)'; c.fillRect(0, 0, cv.width, cv.height);   // tối nhẹ cho dễ thấy chấm đánh dấu
    return { cv, minX, S, ready: artReady() };
  }
  // ảnh toàn cảnh bản đồ hiện tại (dùng chung với bản đồ nhỏ): { cv, minX, S } — điểm ảnh (bx, by) = thế giới (bx / S + minX, by / S)
  M.sceneBitmap = function () { const m = M.current; if (!m || typeof document === 'undefined') return null; if (M.sceneStale(M.minimapCache, artReady())) M.minimapCache = buildScene(m); return M.minimapCache; };
  M.worldToTile = (X, Y) => { const a = X / HW, b = Y / HH - 1; return { x: Math.floor((a + b) / 2), y: Math.floor((b - a) / 2) }; };
  M.drawMinimap = function (ctx, w, h, markers, focus, k, cam) {
    const m = M.current; if (!m || !focus) return; k = k || M.MM_K;
    if (typeof document !== 'undefined' && M.sceneStale(M.minimapCache, artReady())) M.minimapCache = buildScene(m);
    ctx.fillStyle = '#050403'; ctx.fillRect(0, 0, w, h);
    const v = M.minimapView(w, h, focus, k), sc = M.minimapCache;
    if (sc) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sc.cv, (v.x0 - sc.minX) * sc.S, v.y0 * sc.S, w / k * sc.S, h / k * sc.S, 0, 0, w, h); }
    if (cam) { const r = v.viewRect(cam); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(220,240,120,.85)'; ctx.strokeRect(Math.round(r.x) + 0.5, Math.round(r.y) + 0.5, Math.round(r.w), Math.round(r.h)); ctx.restore(); }   // khung = vùng màn hình game đang thấy
    for (const q0 of markers || []) {
      const q = v.project(q0.x, q0.y); if (q.x < -8 || q.y < -8 || q.x > w + 8 || q.y > h + 8) continue; const r = Math.max(1.6, (q0.size || 3) / 2 + 0.4);
      if (q0.kind === 'arrow') {   // người chơi: mũi tên đỏ viền trắng, quay theo hướng nhìn (đổi sang hệ chiếu của màn hình)
        const a = Math.atan2((Math.cos(q0.f || 0) + Math.sin(q0.f || 0)) / 2, Math.cos(q0.f || 0) - Math.sin(q0.f || 0)); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4.5, -4.2); ctx.lineTo(-1.8, 0); ctx.lineTo(-4.5, 4.2); ctx.closePath(); ctx.fillStyle = '#e8281c'; ctx.fill(); ctx.lineWidth = 1.3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore(); continue;
      }
      if (q0.kind === 'ring') { ctx.strokeStyle = q0.color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(q.x, q.y, r + 1, (r + 1) / 2 + 0.6, 0, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(100,170,255,.35)'; ctx.fill(); continue; }
      ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fillStyle = q0.color; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.stroke();
    }
    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  };
})();
