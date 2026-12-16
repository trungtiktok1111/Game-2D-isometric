(function () {
  // Bộ dựng thành theo dáng ngũ thần thú (900×900 ô). Toàn thân con thú (G.Data.BeastPlans, sinh từ tools/beast_plan.py) là bản đồ:
  // một khu an toàn nhỏ ghép từ các ô lưới 16×16 (tường thành 2 ô men theo mép các ô, nên tường đi theo dáng thân), còn lại là bãi săn Lv10–19
  // chia vùng theo bộ phận thân thú (ô gần điểm bộ phận nào thì thuộc vùng đó). Trong thành: đường vòng chân tường, phố bàn cờ, ngự đạo từ cổng về quảng trường,
  // phủ/điện, chợ, vườn, phường nhà. Ngoài thành: hào (nếu có), cầu đá qua hào, đường đất từ cổng tới từng lối ra và từng bộ phận, rừng/đá theo khí hậu.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, CK = PL && PL.CityKit, D = G.Data; if (!CK) return;
  const M = PL.MAT, ok = K.ok, LET = 'ABCDEFGH', WALK = c => !'.TRXw#'.includes(c);
  const unrle = (s, N) => { const A = new Uint8Array(N * N); s.split(';').forEach((r, y) => { if (r) for (const t of r.split(',')) { const [a, n] = t.split('.').map(v => parseInt(v, 36)); A.fill(1, y * N + a, y * N + a + n); } }); return A; };
  const WP = (k, x, y) => Object.assign({ k, x, y, fp: 2, flip: false, s: 2 }, /^ht_cong/.test(k) ? { pass: true } : {});   // tường, tháp: hình đặt đúng lên khối 2×2 ô chặn (chiếm ô thật, to lên chiếm thêm); cổng: cùng mốc, lối đi dưới vòm
  const COMPASS = ['Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc', 'Bắc', 'Đông Bắc'];   // x tăng = đông, y tăng = nam

  PL.BeastCity = function (cfg) {
    const B = D.BeastPlans && D.BeastPlans[cfg.id]; if (!B) return null;
    const N = B.N, g = B.G, n = B.n, ID = cfg.id, old = D.Maps[ID], rs = PL.rngf(cfg.seed + 7919);
    const land = unrle(B.land, N), hole = unrle(B.hole, N), L = (x, y) => x >= 0 && y >= 0 && x < N && y < N && land[y * N + x] === 1, H = (x, y) => hole[y * N + x] === 1;
    const cell = (cx, cy) => cx >= 0 && cy >= 0 && cx < n && cy < n && B.safe.charCodeAt(cy * n + cx) === 49;
    const S = [], SAFE = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, g, n, cells: B.safe };
    for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) if (cell(cx, cy)) { S.push([cx, cy]); SAFE.x0 = Math.min(SAFE.x0, cx * g); SAFE.y0 = Math.min(SAFE.y0, cy * g); SAFE.x1 = Math.max(SAFE.x1, cx * g + g - 1); SAFE.y1 = Math.max(SAFE.y1, cy * g + g - 1); }
    const SM = new Uint8Array(N * N); for (const [cx, cy] of S) for (let y = cy * g; y < Math.min(N, cy * g + g); y++) SM.fill(1, y * N + cx * g, y * N + Math.min(N, cx * g + g));
    const inS = (x, y) => x >= 0 && y >= 0 && x < N && y < N && SM[y * N + x] === 1, parts = B.parts;
    const partAt = (x, y) => { let b = 0, bd = 1e12; for (let i = 0; i < parts.length; i++) { const d = (x - parts[i][1]) ** 2 + (y - parts[i][2]) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
    const region = (x, y) => parts[partAt(x, y)][0], chars = LET.slice(0, parts.length);
    const P = K.plan(N, (x, y) => (!L(x, y) ? '.' : H(x, y) ? 'w' : inS(x, y) ? 'c' : LET[partAt(x, y)]), 3);
    const p = new PL.Place({ id: ID, name: cfg.name || old.name, w: N, h: N, kind: 'city', theme: cfg.theme || 'grass', seed: cfg.seed, base: M.grass });
    const dS = K.distXY(N, (x, y) => !inS(x, y), 8), dU = K.distXY(N, inS, 18), dV = K.distXY(N, (x, y) => !L(x, y) || H(x, y), 16);
    // --- lòng thành: tường 2 ô, đường vòng 3 ô, phố mỗi 32 ô, còn lại phường
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (P.C[y][x] === 'c') { const d = dS(x, y); P.C[y][x] = d <= 2 ? '#' : d <= 5 || x % 32 < 3 || y % 32 < 3 ? 'r' : 'b'; }
    const cr = (cx, cy, m = 3) => [cx * g + m, cy * g + m, cx * g + g - 1 - m, cy * g + g - 1 - m], used = new Set(), key = (cx, cy) => cy * n + cx;
    const core = (cx, cy) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!cell(cx + i, cy + j)) return false; return true; };
    const cd = new Map(), sc = S.reduce((a, c) => (Math.hypot(c[0] * g + 8 - B.seed[0], c[1] * g + 8 - B.seed[1]) < Math.hypot(a[0] * g + 8 - B.seed[0], a[1] * g + 8 - B.seed[1]) ? c : a), S[0]);
    { const q = [sc]; cd.set(key(...sc), 0); for (let h = 0; h < q.length; h++) { const [cx, cy] = q[h]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (cell(cx + a, cy + b) && !cd.has(key(cx + a, cy + b))) { cd.set(key(cx + a, cy + b), cd.get(key(cx, cy)) + 1); q.push([cx + a, cy + b]); } } }
    // quảng trường: khối 2×2 ô lưới chứa ô hạt giống, nhiều ô an toàn quanh nhất
    let pq = null, best = -1; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const x = sc[0] + a, y = sc[1] + b; if (!(cell(x, y) && cell(x + 1, y) && cell(x, y + 1) && cell(x + 1, y + 1))) continue; let s = 0; for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) s += cell(x + i, y + j); if (s > best) { best = s; pq = [x, y]; } }
    const PC = pq ? [[pq[0], pq[1]], [pq[0] + 1, pq[1]], [pq[0], pq[1] + 1], [pq[0] + 1, pq[1] + 1]] : [sc]; PC.forEach(c => used.add(key(...c)));
    const PZ = [PC[0][0] * g + 3, PC[0][1] * g + 3, PC[PC.length - 1][0] * g + g - 4, PC[PC.length - 1][1] * g + g - 4]; P.fill(...PZ, 'p', '#');
    const PX = (PZ[0] + PZ[2]) >> 1, PY = (PZ[1] + PZ[3]) >> 1;
    // phủ/điện: đôi ô sát quảng trường (ưu tiên phía bắc)
    let YD = null; for (const [cs] of [[[[0, -1], [1, -1]]], [[[0, 2], [1, 2]]], [[[-1, 0], [-1, 1]]], [[[2, 0], [2, 1]]]]) { const c = cs.map(([a, b]) => [PC[0][0] + a, PC[0][1] + b]); if (c.every(q => cell(...q) && !used.has(key(...q)))) { c.forEach(q => used.add(key(...q))); YD = [Math.min(c[0][0], c[1][0]) * g + 3, Math.min(c[0][1], c[1][1]) * g + 3, Math.max(c[0][0], c[1][0]) * g + g - 4, Math.max(c[0][1], c[1][1]) * g + g - 4]; break; } }
    if (YD) P.fill(...YD, 'y', '#');
    // chợ: ô lõi cách quảng trường 2–4 ô, hai chợ xa nhau; mỗi chợ chiếm thêm ô bên đông nếu được
    const free = S.filter(c => core(...c) && !used.has(key(...c))), MK = [];
    const far = (c, list) => Math.min(1e9, ...list.map(m => Math.hypot(c[0] - m[0], c[1] - m[1])));
    for (let i = 0; i < (cfg.markets ?? 2); i++) { const cand = free.filter(c => !used.has(key(...c)) && cd.get(key(...c)) >= 2 && cd.get(key(...c)) <= 5); if (!cand.length) break;
      cand.sort((a, b) => far(b, MK) - far(a, MK) || cd.get(key(...a)) - cd.get(key(...b))); const c = MK.length ? cand[0] : cand.sort((a, b) => cd.get(key(...a)) - cd.get(key(...b)))[0]; MK.push(c); used.add(key(...c));
      const wide = cell(c[0] + 1, c[1]) && !used.has(key(c[0] + 1, c[1])); if (wide) used.add(key(c[0] + 1, c[1])); c.r = [c[0] * g + 2, c[1] * g + 3, c[0] * g + (wide ? 2 * g : g) - 3, c[1] * g + g - 4]; P.fill(...c.r, 'm', '#'); }
    // vườn: ô lõi xa quảng trường nhất
    const gc = free.filter(c => !used.has(key(...c))).sort((a, b) => cd.get(key(...b)) - cd.get(key(...a)))[0]; let GD = null;
    if (gc) { used.add(key(...gc)); GD = cr(...gc, 3); P.fill(...GD, 'k', '#'); if (cfg.pond !== false) P.fill(GD[0] + 4, GD[1] + 4, GD[2] - 4, GD[3] - 4, 'w'); }
    // kênh trong thành (thành sông nước): cột kênh 4 ô giữa phường, mỗi 64 ô; chỗ phố cắt qua thành cầu đá
    if (cfg.canals) for (let y = SAFE.y0; y <= SAFE.y1; y++) for (let x = SAFE.x0; x <= SAFE.x1; x++) if (x % 64 >= 46 && x % 64 <= 49 && dS(x, y) > 5) { const c = P.C[y][x]; if (c === 'b') P.C[y][x] = 'w'; else if (c === 'r') P.C[y][x] = 'z'; }
    // lưới thô (6 ô) cho tìm đường ngoài thành: đi trên đất, ngoài hào, xa vực
    const cs = 6, CN = Math.ceil(N / cs), moatOut = 3 + (cfg.moat || 0) + 1, cw = new Uint8Array(CN * CN);
    for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const x = i * cs + 3, y = j * cs + 3; cw[j * CN + i] = x < N && y < N && L(x, y) && !H(x, y) && dU(x, y) > moatOut + 2 && dV(x, y) >= 7 ? (dV(x, y) >= 14 ? 1 : 3) : 0; }
    const ccell = ([x, y]) => [Math.min(CN - 1, Math.floor(x / cs)), Math.min(CN - 1, Math.floor(y / cs))], cidx = pt => { const [i, j] = ccell(pt); return j * CN + i; };
    // vùng đất ngoài thành theo từng ô (thành lớn có thể cắt thân thú thành nhiều mảng): mảng lớn (≥ 15000 ô) chạm mép thân mới đáng mở cổng (vành đất quanh ngọc rồng thì không)
    const TC = new Int32Array(N * N).fill(-1), tsz = [], TQ = new Int32Array(N * N), OUTL = v => land[v] === 1 && hole[v] === 0 && SM[v] === 0;
    for (let v = 0; v < N * N; v++) if (TC[v] < 0 && OUTL(v)) { let t = 0; TQ[t++] = v; TC[v] = tsz.length; for (let h = 0; h < t; h++) { const u = TQ[h], ux = u % N; for (const w of [ux + 1 < N ? u + 1 : -1, ux > 0 ? u - 1 : -1, u + N < N * N ? u + N : -1, u - N]) if (w >= 0 && TC[w] < 0 && OUTL(w)) { TC[w] = tsz.length; TQ[t++] = w; } } let rim = false; for (let h = 0; h < t && !rim; h++) { const u = TQ[h]; rim = !land[u - 1] || !land[u + 1] || !land[u - N] || !land[u + N]; } tsz.push(rim ? t : 0); }
    const big = ([x, y]) => { const c = TC[y * N + x]; return c >= 0 && tsz[c] >= 15000; };
    // --- cổng: giữa một cạnh ô lưới giáp ngoài; ra ngoài phải là đất (qua nước thì bắc cầu), không vướng vực
    const SIDES = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }, edges = [];
    for (const [cx, cy] of S) for (const [side, [dx, dy]] of Object.entries(SIDES)) if (!cell(cx + dx, cy + dy)) {
      const hz = dy !== 0, o0 = (hz ? cx : cy) * g + 4, band = t => { const out = []; for (let u = o0; u < o0 + 6; u++) out.push(hz ? [u, dy < 0 ? cy * g - t : cy * g + g - 1 + t] : [dx < 0 ? cx * g - t : cx * g + g - 1 + t, u]); return out; };
      let wet = 0, ok2 = true, t = 1; for (; t < 90; t++) { const b = band(t); if (b.some(([x, y]) => !L(x, y) || inS(x, y))) { ok2 = false; break; } if (b.some(([x, y]) => H(x, y))) wet = t; else if (t > wet + 3 && big(b[3])) break; }
      if (ok2 && t < 90) edges.push({ cx, cy, side, dir: [dx, dy], hz, o0, band, wet, reach: t, out: band(t)[3] }); }

    const dij = src => { const d = new Float64Array(CN * CN).fill(Infinity), pr = new Int32Array(CN * CN).fill(-1), q = []; for (const s of src) { d[s] = 0; q.push(s); }
      while (q.length) { let bi = 0; for (let i = 1; i < q.length; i++) if (d[q[i]] < d[q[bi]]) bi = i; const u = q[bi]; q[bi] = q[q.length - 1]; q.pop(); const ux = u % CN, uy = (u - ux) / CN;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = ux + a, Y = uy + b; if (X < 0 || Y < 0 || X >= CN || Y >= CN) continue; const v = Y * CN + X; if (!cw[v]) continue; const nd = d[u] + cw[v] * (a && b ? 1.41 : 1); if (nd < d[v]) { if (d[v] === Infinity) q.push(v); d[v] = nd; pr[v] = u; } } }
      return { d, pr }; };
    const snap = pt => { const [i, j] = ccell(pt); let b = null, bd = 1e9; for (let v = 0; v < CN * CN; v++) if (cw[v]) { const X = v % CN, Y = (v - X) / CN, dd = (X - i) ** 2 + (Y - j) ** 2; if (dd < bd) { bd = dd; b = v; } } return b; };
    const ctr = v => [(v % CN) * cs + 3, Math.floor(v / CN) * cs + 3];
    const exits = B.exits.map(([to, x, y]) => ({ to, v: snap([x, y]) })), gates = [];
    for (const e of exits) { e.T = dij([e.v]); let bg = null, bd = Infinity; for (const ed of edges) { const v = snap(ed.out), d = e.T.d[v] + Math.hypot(ed.out[0] - ctr(v)[0], ed.out[1] - ctr(v)[1]) / cs; if (d < bd) { bd = d; bg = ed; } }
      if (!bg) continue; let gt = gates.find(q => Math.hypot(q.out[0] - bg.out[0], q.out[1] - bg.out[1]) < 40); if (!gt) { gt = bg; gates.push(gt); } e.gate = gt; }
    const compOf = q => TC[q.out[1] * N + q.out[0]]; for (const c of [...new Set(edges.map(compOf))]) if (!gates.some(q => compOf(q) === c)) { const e = edges.filter(q => compOf(q) === c).sort((a, b) => Math.hypot(a.out[0] - PX, a.out[1] - PY) - Math.hypot(b.out[0] - PX, b.out[1] - PY))[0]; if (e) gates.push(e); }
    while (gates.length < (cfg.gates || 4) && edges.length) { const c = edges.slice().sort((a, b) => Math.min(...gates.map(q => Math.hypot(q.out[0] - b.out[0], q.out[1] - b.out[1])), 1e9) - Math.min(...gates.map(q => Math.hypot(q.out[0] - a.out[0], q.out[1] - a.out[1])), 1e9))[0];
      if (gates.length && Math.min(...gates.map(q => Math.hypot(q.out[0] - c.out[0], q.out[1] - c.out[1]))) < 120) break; gates.push(c); }
    // hào quanh tường (trừ nơi không có đất)
    if (cfg.moat) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = dU(x, y); if (d >= 3 && d < 3 + cfg.moat && chars.includes(P.C[y][x])) P.C[y][x] = 'w'; }
    // mở cổng, cầu/đường đá qua hào ra tới đất, ngự đạo từ quảng trường tới cổng (theo các ô lưới)
    const cpar = new Map(); { const q = PC.map(c => key(...c)); q.forEach(k => cpar.set(k, -1)); for (let h = 0; h < q.length; h++) { const k = q[h], cx = k % n, cy = (k - cx) / n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const kk = key(cx + a, cy + b); if (cell(cx + a, cy + b) && !cpar.has(kk)) { cpar.set(kk, k); q.push(kk); } } } }
    const ave = (x0, y0, x1, y1) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) { const c = P.C[y][x]; if (c === 'w') P.C[y][x] = 'z'; else if (!'#gymkz'.includes(c)) P.C[y][x] = 'p'; } };
    const lane = (cx, cy) => [cx * g + 4, cy * g + 4];   // dải ngự đạo 6 ô trong ô lưới: cột/hàng o..o+5
    for (const [i, gt] of gates.entries()) { const { cx, cy, dir, hz, o0 } = gt; gt.cells = [];
      for (let u = o0; u < o0 + 6; u++) for (let w = 0; w < 2; w++) { const [x, y] = hz ? [u, dir[1] < 0 ? cy * g + w : cy * g + g - 1 - w] : [dir[0] < 0 ? cx * g + w : cx * g + g - 1 - w, u]; P.C[y][x] = 'g'; gt.cells.push([x, y]); }
      let wet = 0, t = 1; for (; t < 90; t++) { const b = gt.band(t), w = b.some(([x, y]) => P.C[y][x] === 'w'); if (w) wet = t; else if (t >= gt.reach && t > wet + 3) break; for (const [x, y] of b) P.C[y][x] = w || t <= gt.wet ? 'z' : 'p'; }
      gt.out = gt.band(t)[3]; gt.in = hz ? [o0 + 3, dir[1] < 0 ? cy * g + 4 : cy * g + g - 5] : [dir[0] < 0 ? cx * g + 4 : cx * g + g - 5, o0 + 3]; gt.t = t;
      const a = Math.round(Math.atan2(gt.out[1] - PY, gt.out[0] - PX) / (Math.PI / 4)), nm = COMPASS[(a + 8) % 8] + ' Môn'; gt.name = gates.slice(0, i).some(q => q.name === nm) ? nm + ' II' : nm;
      // ngự đạo: từ ô cổng lần theo cha về quảng trường, dải 6 ô qua tâm các ô
      let k = key(cx, cy), [lx, ly] = lane(cx, cy); ave(hz ? lx : gt.in[0], hz ? gt.in[1] : ly, hz ? lx + 5 : gt.in[0], hz ? gt.in[1] : ly + 5);
      if (hz) ave(lx, Math.min(gt.in[1], ly), lx + 5, Math.max(gt.in[1], ly + 5)); else ave(Math.min(gt.in[0], lx), ly, Math.max(gt.in[0], lx + 5), ly + 5);
      while (cpar.get(k) >= 0) { const pk = cpar.get(k), [ax, ay] = lane(k % n, (k - k % n) / n), [bx, by] = lane(pk % n, (pk - pk % n) / n); ave(Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx) + 5, Math.max(ay, by) + 5); k = pk; } }
    // --- đường ngoài thành: cổng → lối ra (đường cái), cổng → các bộ phận thân thú (đường nhỏ); đi theo lưới thô, nắn cong bằng K.path
    const KEEP = '#gzpbymkcw', roads = [], route = (from, T, w, seed) => { let v = snap(from); if (v === null || T.d[v] === Infinity) return null; const pts = [from]; let i = 0;
      while (v >= 0) { if (i++ % 4 === 0) pts.push(ctr(v)); const nv = T.pr[v]; if (nv < 0) { pts.push(ctr(v)); break; } v = nv; }
      const out = K.path(P, pts, w, { wob: 3, seed, keep: KEEP, pad: 0 }); roads.push(out); return out; };
    const arrive = {}, portals = [];
    for (const [i, e] of exits.entries()) { if (!e.gate) continue; const path = route(e.gate.out, e.T, 5, cfg.seed + i); const [x, y] = ctr(e.v);
      const a = path && path.length > 30 ? path[path.length - 24] : [x, y]; portals.push({ to: e.to, x, y }); arrive[e.to] = a; for (let j = y - 3; j <= y + 3; j++) for (let k = x - 3; k <= x + 3; k++) if (L(k, j) && !H(k, j) && !inS(k, j)) P.C[j][k] = 'r'; }
    const GT = dij(gates.map(q => snap(q.out)).filter(v => v !== null));
    const PP = parts.filter(q => !inS(q[1], q[2]));
    for (const [i, gt] of gates.entries()) if (!exits.some(e => e.gate === gt)) { const T = dij([snap(gt.out)]), q = PP.slice().sort((a, b) => T.d[snap([a[1], a[2]])] - T.d[snap([b[1], b[2]])])[0]; if (q) route([q[1], q[2]], T, 4, cfg.seed + 50 + i); }
    for (const [i, q] of PP.entries()) route([q[1], q[2]], GT, 3, cfg.seed + 70 + i);
    // --- hoang dã theo khí hậu: hồ/đầm, rừng, đá; dải rừng men vực; không ô đi được nào chạm vực
    if (cfg.wet) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = P.C[y][x]; if (chars.includes(c) && dU(x, y) > moatOut + 6 && cfg.wet(x, y, region(x, y))) P.C[y][x] = 'w'; }
    K.wild(P, { chars, th: (x, y, c) => (cfg.th ? cfg.th(x, y, parts[LET.indexOf(c)][0]) : 0.6), sc: 14, seed: cfg.seed, trail: 0.022, tsc: 21, clear: 3 });
    if (cfg.rock) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (P.C[y][x] === 'T' && cfg.rock(x, y, region(x, y))) P.C[y][x] = 'R';
    K.rim(P, 4);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (WALK(P.C[y][x]) && (P.C[y][x - 1] === '.' || P.C[y][x + 1] === '.' || P.C[y - 1][x] === '.' || P.C[y + 1][x] === '.')) P.C[y][x] = 'T';
    K.paint(p, P); K.paintWild(p, P); CK.paint(p, P);
    // --- hình tường: khối 2×2 '#': nằm ngang → ht_tuong_u, dọc → ht_tuong_v, góc/đầu → tháp; tháp giữa đoạn mỗi 32 ô; cổng có lầu và hai tháp
    const isW = (x, y) => P.at(x, y) === '#' && P.at(x + 1, y) === '#' && P.at(x, y + 1) === '#' && P.at(x + 1, y + 1) === '#', tw = new Set();
    for (const gt of gates) { const { cx, cy, dir, hz, o0 } = gt, a = hz ? (dir[1] < 0 ? cy * g : cy * g + g - 2) : (dir[0] < 0 ? cx * g : cx * g + g - 2);
      if (hz) { p.props.push(WP('ht_cong_thanh_u', o0 + 1, a)); for (const u of [o0 - 2, o0 + 6]) { tw.add(key2(u, a)); p.props.push(WP('ht_thap_tuong', u, a)); } }
      else { p.props.push(WP('ht_cong_thanh_v', a, o0 + 1)); for (const u of [o0 - 2, o0 + 6]) { tw.add(key2(a, u)); p.props.push(WP('ht_thap_tuong', a, u)); } } }
    function key2(x, y) { return y * N + x; }
    for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) if (isW(x, y) && !tw.has(key2(x, y))) { const h = isW(x - 2, y) || isW(x + 2, y), v = isW(x, y - 2) || isW(x, y + 2);
      p.props.push(WP(h && !v ? (x % 32 === 16 ? 'ht_thap_tuong' : 'ht_tuong_u') : v && !h ? (y % 32 === 16 ? 'ht_thap_tuong' : 'ht_tuong_v') : 'ht_thap_tuong', x, y)); }
    // --- công trình chính
    const keep = [], ctx = { p, P, N, g, rs, inS, L, H, dU, dS, region, plaza: PZ, palace: YD, markets: MK.map(c => c.r), garden: GD, gates, roads, SAFE, cell, S };
    if (YD && cfg.palace) { const k = cfg.palace, fp = Math.max(1, PL.fpOf(k)), x = ((YD[0] + YD[2]) >> 1) - (fp >> 1), y = ((YD[1] + YD[3]) >> 1) - (fp >> 1); K.raw(p, k, x, y, { fp });
      for (let j = y; j < y + fp; j++) for (let i = x; i < x + fp; i++) { p.tiles[j][i] = 3; p.occ[j][i] = 1; } if (cfg.palaceFace) keep.push({ q: p.props[p.props.length - 1], face: cfg.palaceFace, keep: true }); }
    for (const [k, x, y] of [['m22_su_tu_da', PX - 5, PZ[1] + 1], ['m22_su_tu_da', PX + 4, PZ[1] + 1], ['m22_den_da', PZ[0] + 2, PZ[1] + 2], ['m22_den_da', PZ[2] - 2, PZ[1] + 2], ['m22_den_da', PZ[0] + 2, PZ[3] - 2], ['m22_den_da', PZ[2] - 2, PZ[3] - 2]]) if (!cfg.noLions || k !== 'm22_su_tu_da') K.spot(p, k, x, y);
    if (GD && cfg.garden) for (let y = GD[1]; y <= GD[3]; y++) for (let x = GD[0]; x <= GD[2]; x++) if (p.occ[y][x] === 0 && rs() < 0.08 && !P.near(x, y, 1, c => c !== 'k')) p.put(p.pick(cfg.garden), x, y, false);
    if (cfg.decor) cfg.decor(ctx);
    // --- NPC, lối ra, điểm xuất hiện
    p.npc('ruong_chua_do', PZ[0] + 4, PZ[3] - 3); p.npc('chuong_quay', PZ[2] - 4, PZ[3] - 3);
    const m0 = MK[0] ? MK[0].r : PZ, m1 = MK[1] ? MK[1].r : m0; p.npc('tho_ren', m0[0] + 1, m0[1] + 1); p.npc('thuong_nhan', m1[0] + 1, m1[3] - 1);
    const back = to => (old && old.portals.find(q => q.to === to)) || {};
    for (const q of portals) { const b = back(q.to), d = (cfg.back || {})[q.to] || [6, 6]; p.portal(q.x, q.y, q.to, b.toX ?? d[0], b.toY ?? d[1], M.dirt); }
    p.spawn = { x: PX, y: PY + 2 };
    // --- nhãn quy hoạch
    const LB = [], nm = cfg.names || {};
    CK.label(LB, nm.plaza || 'Quảng trường', PX, PY, 'key'); if (YD) CK.label(LB, nm.palace || 'Phủ thành', (YD[0] + YD[2]) >> 1, (YD[1] + YD[3]) >> 1, 'key');
    MK.forEach((c, i) => CK.label(LB, (nm.markets || ['Đông Thị', 'Tây Thị'])[i] || 'Chợ', (c.r[0] + c.r[2]) >> 1, (c.r[1] + c.r[3]) >> 1, 'key')); if (GD) CK.label(LB, nm.garden || 'Ngự Uyển', (GD[0] + GD[2]) >> 1, (GD[1] + GD[3]) >> 1, 'key');
    for (const gt of gates) CK.label(LB, gt.name, gt.out[0], gt.out[1], 'gate');
    for (const q of portals) CK.label(LB, 'Lối ra: ' + ((D.Maps[q.to] || {}).name || q.to), q.x, q.y, 'exit');
    const m = CK.settle(p, P, { sp: cfg.sp || 13, safe: SAFE, walls: [SAFE.x0, SAFE.y0, SAFE.x1, SAFE.y1], rs, spawn: p.spawn, chars: chars + 'q', region, labels: LB,
      houses: cfg.houses, faceOf: cfg.faceOf, stalls: cfg.stalls, markets: MK.map(c => c.r), keep, dress: (c, x, y) => cfg.dress(c, x, y, region(x, y)), scatter: cfg.scatter && ((x, y) => cfg.scatter(x, y, region(x, y))),
      extra: { plan: 'than-thu-20261214', layout: 'than-thu-' + B.beast, beast: B.beast, plaza: { x0: PZ[0], y0: PZ[1], x1: PZ[2], y1: PZ[3] }, palace: YD, markets: MK.map(c => c.r),
        gates: gates.map(q => ({ name: q.name, side: q.side, dir: q.dir, cells: q.cells, in: q.in, out: q.out })) }, arrive });
    for (const l of m.labels) if (l.kind === 'hunt' && inS(l.x, l.y)) { const nm2 = l.text.replace(/ \(Lv.*$/, ''), sp = m.monsterSpawns.filter(q => region(q.x, q.y) === nm2).sort((a, b) => Math.hypot(a.x - l.x, a.y - l.y) - Math.hypot(b.x - l.x, b.y - l.y))[0]; if (sp) { l.x = sp.x; l.y = sp.y; } }   // nhãn vùng săn không nằm trong thành
    { const hx = (l, x, y) => x > 2 && y > 2 && x < N - 3 && y < N - 3 && m.ground[y][x] !== 5 && m.tiles[y][x] !== 3, an = new Map(m.labels.map(l => [l, [l.x, l.y]]));
      CK.spread(m.labels, (l, x, y) => { if (!hx(l, x, y)) return false; const s = inS(x, y);
        if (l.kind === 'key') return s; if (l.kind === 'hunt') return !s && region(x, y) === l.text.replace(/ \(Lv.*$/, '');
        const [ax, ay] = an.get(l); return !s && Math.hypot(x - ax, y - ay) <= 60; }); }
    m.decks = CK.decks(m);
    if (cfg.after) cfg.after(m, ctx);
    if (cfg.link) G.Places.link(cfg.link[0], cfg.link[1], cfg.link[2], ID, ...arrive[cfg.link[0]]);
    return m;
  };
})();
