(function () {
  // Bộ dựng chung cho các thôn quy hoạch (Thanh Khê, Thanh Vân, Lạc Nhật): bản quy hoạch lưới ký tự, dãy nhà một hướng, cột sạp, cầu qua dải nước,
  // bãi quái theo vùng, cây theo vùng, mép bản đồ, lối ra. Chỉ dùng hình đúng isometric 2:1 và không bao giờ lật ảnh.
  const G = globalThis.Game, PL = G.Places, D = G.Data; if (!PL || !PL.Place) return;
  const M = PL.MAT, ok = a => a.filter(k => D.Props[k]);
  // ký tự: . mép, r đường đất, h sân/bến đất, p sân lát đá, w nước, chữ hoa: vùng săn, c: đất trống trong khu an toàn
  function plan(N, zoneOf, edge = 8) {
    const C = []; for (let y = 0; y < N; y++) { const row = []; for (let x = 0; x < N; x++) row.push(Math.min(x, y, N - 1 - x, N - 1 - y) < edge ? '.' : zoneOf(x, y)); C.push(row); }
    const at = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? C[y][x] : '.');
    const fill = (x0, y0, x1, y1, ch, keep) => { for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) if (!keep || !keep.includes(C[y][x])) C[y][x] = ch; };
    const near = (x, y, d, t) => { for (let j = y - d; j <= y + d; j++) for (let i = x - d; i <= x + d; i++) if (t(at(i, j))) return true; return false; };
    return { N, C, at, fill, near, zoneOf, road: (x0, y0, x1, y1) => fill(x0, y0, x1, y1, 'r', ['w']), stone: (x0, y0, x1, y1) => fill(x0, y0, x1, y1, 'p', ['w']) };
  }
  function paint(p, P) {
    for (let y = 0; y < P.N; y++) for (let x = 0; x < P.N; x++) { const c = P.C[y][x];
      if (c === 'r' || c === 'h') { p.ground[y][x] = M.dirt; p.occ[y][x] = 2; } else if (c === 'p') { p.ground[y][x] = M.stone; p.occ[y][x] = 2; }
      else if (c === 'w') { p.ground[y][x] = M.water; p.tiles[y][x] = 3; p.occ[y][x] = 3; } }
  }
  const raw = (p, k, x, y, o) => { if (D.Props[k]) p.props.push(Object.assign({ k, x, y, fp: Math.max(0, PL.fpOf(k)), flip: false }, o)); };
  // đặt một hình lên ô đang để dành (đường, sân), trả ô về dạng để dành sau đó; trả về số ô chiếm
  const spot = (p, k, x, y) => { const n = Math.max(1, PL.fpOf(k)); for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (p.occ[j] && p.occ[j][i] === 2) p.occ[j][i] = 0;
    const r = p.put(k, x, y, false); for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (p.occ[j] && p.occ[j][i] === 0) p.occ[j][i] = 2; return r ? n : 0; };
  // khối nhà: mọi nhà trong khối quay cùng một hướng ('R' cửa nhìn +x, 'L' cửa nhìn +y), xếp dãy thẳng, cách nhau o.gap ô (mặc định 2), cửa ra lối 3 ô.
  // o.rows: danh sách loại cho từng dãy (dãy cuối lặp lại); o.edge: dãy đầu dùng luôn đường ở mép khối làm lối (không mở lối riêng); o.lane: chất nền lối.
  function block(p, box, face, o) {
    const [x0, y0, x1, y1] = box, alongX = face === 'L', U0 = alongX ? x0 : y0, U1 = alongX ? x1 : y1, V0 = alongX ? y0 : x0, V1 = alongX ? y1 : x1, xy = (u, v) => (alongX ? [u, v] : [v, u]);
    const lane = o.lane ?? M.dirt, gap = o.gap ?? 2, placed = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { p.ground[y][x] = o.ground ?? M.grass; p.occ[y][x] = 0; }
    for (let v = o.edge ? V1 + 3 : V1, ri = 0; ; ri++) {
      const seq = o.rows[Math.min(ri, o.rows.length - 1)], kinds = []; let width = -gap;
      for (let i = 0; ; i++) { const k = seq[i % seq.length], fp = Math.max(1, PL.fpOf(k)); if (width + gap + fp > U1 - U0 + 1 || i > 60) break; kinds.push(k); width += gap + fp; }
      if (!kinds.length) break; const fpMax = Math.max(...kinds.map(k => PL.fpOf(k))); if (v - 2 - fpMax < V0) break;
      if (!(o.edge && ri === 0)) for (let u = U0; u <= U1; u++) for (const vv of [v - 2, v - 1, v]) { const [x, y] = xy(u, vv); p.ground[y][x] = lane; p.occ[y][x] = 2; }
      let u = U0 + Math.floor((U1 - U0 + 1 - width) / 2);
      for (const k of kinds) { const fp = Math.max(1, PL.fpOf(k)), [x, y] = xy(u, v - 2 - fp); if (p.put(k, x, y, false)) placed.push(p.props[p.props.length - 1]); u += fp + gap; }
      v -= 4 + fpMax;
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (p.occ[y][x] === 0) p.occ[y][x] = o.keepOpen ? 0 : 2;
    return placed;
  }
  // cột sạp quay quầy về +x, mép phải chạm cột x=edge (đường/sân ở edge+1), từ y0 tới y1, mỗi sạp cách 1 ô
  function stalls(p, kinds, edge, y0, y1) { const out = []; for (let y = y0, i = 0; y <= y1; i++) { const k = kinds[i % kinds.length], n = Math.max(1, PL.fpOf(k)); if (y + n - 1 > y1) break; if (spot(p, k, edge - n + 1, y)) out.push(p.props[p.props.length - 1]); y += n + 1; } return out; }
  // cầu: nơi đường ('r') gặp dải nước theo hàng, lát ván 2 hàng giữa đường và phủ ảnh cầu gỗ tây bắc–đông nam vừa bề ngang dòng
  function bridges(p, P, band, y0, y1) {
    const BR = ok(['rt_cau_go_nw_se'])[0], out = [];
    for (let y = y0, run = null; y <= y1 + 1; y++) { const b = y <= y1 && band(y), okr = b && P.at(b[0] - 1, y) === 'r' && P.at(b[1] + 1, y) === 'r';
      if (okr && !run) run = [y, y]; else if (okr) run[1] = y; else if (run) { const yy = Math.round((run[0] + run[1]) / 2) - 1, [a, c] = band(yy + 1), A = Math.min(a, band(yy)[0]), Cc = Math.max(c, band(yy)[1]);
        p.bridge(A, yy, Cc - A + 1, 2);
        if (BR) p.props.push({ k: BR, x: Math.round((A + Cc) / 2) - 1, y: yy + 1, fp: 2, flip: false, pass: true, ground: true, s: ((Cc - A + 4) * 32 + 20) / (D.Props[BR].w * PL.scaleOf(BR)) });
        out.push({ x0: A - 3, y0: yy - 3, x1: Cc + 3, y1: yy + 4 }); run = null; } }
    return out;
  }
  // bãi quái: lưới đều (step ô) trong từng vùng; tâm bãi tránh đường/nước/sân trong bán kính clear(z), dò quanh tối đa 6 ô; hai bãi cách nhau ≥ 10 ô
  function lattice(p, P, ZONE, groups, o = {}) {
    const step = o.step || 20, pts = []; for (let gy = 14; gy < P.N - 10; gy += step) for (let gx = 14; gx < P.N - 10; gx += step) pts.push([gx, gy]);
    for (const [x0, y0, x1, y1, s] of o.extra || []) for (let gy = y0; gy <= y1; gy += s) for (let gx = x0; gx <= x1; gx += s) pts.push([gx, gy]);
    const BADC = c => c === 'r' || c === 'w' || c === 'h' || c === 'p' || c === '.';
    for (const [gx, gy] of pts) {
      const z0 = P.at(gx, gy); if (!ZONE[z0] || (o.skip && o.skip.includes(z0))) continue;
      const r = (o.clear && o.clear(z0)) || 5, bad = (x, y) => P.at(x, y) !== z0 || P.near(x, y, r, BADC);
      let hit = null; for (let d = 0; d <= 6 && !hit; d++) for (let j = -d; j <= d && !hit; j++) for (let i = -d; i <= d; i++) if (Math.max(Math.abs(i), Math.abs(j)) === d && !bad(gx + i, gy + j)) { hit = [gx + i, gy + j]; break; }
      if (!hit) continue; const [hx, hy] = hit; if (groups.some(g => Math.abs(g.x - hx) < 10 && Math.abs(g.y - hy) < 10)) continue;
      for (let j = hy - 5; j <= hy + 5; j++) for (let i = hx - 5; i <= hx + 5; i++) if (p.inb(i, j, 2) && p.occ[j][i] === 0) p.occ[j][i] = 2;
      groups.push({ x: hx, y: hy, z: z0 });
    }
    return groups;
  }
  function spawns(groups, ZONE, SAFE, rs) {
    const gap = g => Math.max(SAFE.x0 - g.x, g.x - SAFE.x1, SAFE.y0 - g.y, g.y - SAFE.y1, 0), pop = Object.values(D.Monsters || {}).filter(m => m.field === 'thon'), out = [];
    for (const g of groups) { if (gap(g) < 10) continue;
      const lv = ZONE[g.z].lv, L = lv[0] + (lv[1] - lv[0]) * rs(), c = pop.slice().sort((a, b) => Math.abs(a.level - L) - Math.abs(b.level - L)).slice(0, 2), sp = c.length ? c[rs() < 0.65 ? 0 : c.length - 1].id : null;
      if (sp) out.push({ monster: sp, x: g.x, y: g.y, count: 5 + Math.floor(rs() * 3) }); }
    return out;
  }
  // cây theo vùng: mép bản đồ dày (buf), trong vùng săn theo mật độ vùng, trong khu an toàn thưa (town); không sát đường/sân/nước, không trên cầu
  function plant(p, P, ZONE, o) {
    const avoid = o.avoid || [], ok2 = (x, y) => p.inb(x, y, 2) && p.occ[y][x] === 0 && p.ground[y][x] === M.grass && !P.near(x, y, 2, c => c === 'r' || c === 'p' || c === 'h') && !P.near(x, y, 1, c => c === 'w') && !avoid.some(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
    for (let y = 2; y < P.N - 2; y++) for (let x = 2; x < P.N - 2; x++) {
      const c = P.at(x, y), z = ZONE[c], d = Math.min(x, y, P.N - 1 - x, P.N - 1 - y), dens = d < 8 ? (o.bufDens ?? 0.55) : z ? z.dens : c === 'c' ? (o.townDens || 0) : 0;
      if (!dens || p.r() >= dens || !ok2(x, y)) continue;
      const list = d < 8 ? o.buf : z ? z.trees : o.town; if (list && list.length) p.put(p.pick(list), x, y, p.r() < 0.5);
    }
    return ok2;
  }
  const edge = p => { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (Math.min(x, y, p.w - 1 - x, p.h - 1 - y) < 2) { p.tiles[y][x] = 3; if (p.occ[y][x] === 0) p.occ[y][x] = 1; } };
  function zones(P, ZONE, ZN) {
    const box = {}; for (let y = 0; y < P.N; y++) for (let x = 0; x < P.N; x++) { const c = P.C[y][x]; if (!ZONE[c]) continue; const b = box[c] || (box[c] = { x0: P.N, y0: P.N, x1: 0, y1: 0 }); b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }
    return Object.keys(ZONE).filter(k => box[k]).map(k => Object.assign({ name: ZN[k], lv: ZONE[k].lv }, box[k]));
  }
  // cổng vào từ bản đồ khác: đặt điểm đến ngay trong đầu đường tương ứng
  function retarget(m, arrive) { for (const o of Object.values(D.Maps)) if (o !== m) for (const q of o.portals) if (q.to === m.id && arrive[o.id]) { q.toX = arrive[o.id][0]; q.toY = arrive[o.id][1]; } }
  // ---------- địa hình tự nhiên: bản đồ không vuông, rừng rậm, vách đá, đường mòn uốn lượn ----------
  // ký tự thêm: '.' ngoài rìa (không có đất, màn đen), 'T' rừng rậm chặn, 'R' vách đá/lũy chặn, 'q' đường mòn đất trong bãi săn, 'X' ô bị bít trong khu an toàn
  M.void = 5;
  const hsh = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), a = hsh(i, j, s), b = hsh(i + 1, j, s), c = hsh(i, j + 1, s), d = hsh(i + 1, j + 1, s); return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V; };
  const fbm = (x, y, s, o = 3) => { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, s + i * 31); n += a; a /= 2; f *= 2; } return t / n; };
  // khoảng cách 8 hướng (ô) tới các ô thỏa pred(x,y), chặn trên ở cap
  function distXY(N, pred, cap = 60) { const d = new Int16Array(N * N).fill(cap), q = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (pred(x, y)) { d[y * N + x] = 0; q.push(y * N + x); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % N, y = (i - x) / N, v = d[i] + 1; if (v >= cap) continue; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const X = x + k, Y = y + j; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const n = Y * N + X; if (d[n] > v) { d[n] = v; q.push(n); } } }
    return (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : d[y * N + x]); }
  const dist = (P, f, cap) => distXY(P.N, (x, y) => f(P.C[y][x]), cap);
  // dáng bản đồ: hợp các elip {e:[cx,cy,rx,ry]} và ống {c:[x0,y0,x1,y1,r]} (tọa độ ô), mép gợn theo nhiễu (amp ô), cắt theo khối q×q ô cho mép bậc thang; ngoài dáng là '.'
  function shape(P, parts, o = {}) { const N = P.N, q = o.q || 4, amp = o.amp ?? 10, s = o.seed || 1;
    const f = (x, y) => Math.max(...parts.map(t => { if (t.e) { const [cx, cy, rx, ry] = t.e; return (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry); }
      const [ax, ay, bx, by, r] = t.c, dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return r - Math.hypot(x - ax - u * dx, y - ay - u * dy); }));
    for (let by = 0; by < N; by += q) for (let bx = 0; bx < N; bx += q) { const cx = bx + q / 2, cy = by + q / 2, inside = f(cx, cy) + (fbm(cx / 26, cy / 26, s) - 0.5) * 2 * amp > 0;
      for (let y = by; y < Math.min(N, by + q); y++) for (let x = bx; x < Math.min(N, bx + q); x++) if (!inside || Math.min(x, y, N - 1 - x, N - 1 - y) < 3) P.C[y][x] = '.'; }
  }
  // đường cong Catmull-Rom qua các điểm, bề rộng w ô, lắc ngang theo nhiễu (wob ô, 0 ở các điểm neo); ghi ch trừ các ký tự keep; dải pad quanh đường được kéo ra khỏi rìa '.'
  function path(P, pts, w, o = {}) { const ch = o.ch || 'r', keep = o.keep ?? 'wp', wob = o.wob || 0, s = o.seed || 7, r = (w - 1) / 2, pad = o.pad ?? 3, Q = [pts[0], ...pts, pts[pts.length - 1]], out = [];
    const mark = (x, y) => { for (let j = Math.floor(y - r - pad); j <= Math.ceil(y + r + pad); j++) for (let i = Math.floor(x - r - pad); i <= Math.ceil(x + r + pad); i++) { if (i < 0 || j < 0 || i >= P.N || j >= P.N) continue;
      if (Math.hypot(i - x, j - y) <= r + 0.5) { if (!keep.includes(P.C[j][i])) P.C[j][i] = ch; } else if (P.C[j][i] === '.' && Math.min(i, j, P.N - 1 - i, P.N - 1 - j) >= 3) P.C[j][i] = P.zoneOf(i, j); } };
    for (let i = 1; i < Q.length - 2; i++) { const [p0, p1, p2, p3] = [Q[i - 1], Q[i], Q[i + 1], Q[i + 2]], L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1, n = Math.ceil(L * 2), nx = -(p2[1] - p1[1]) / L, ny = (p2[0] - p1[0]) / L;
      for (let k = 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, cr = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3);
        const e = wob ? (fbm(cr(0) / 11, cr(1) / 11, s) - 0.5) * 2 * wob * Math.sin(Math.PI * t) : 0, x = cr(0) + nx * e, y = cr(1) + ny * e; mark(x, y); out.push([Math.round(x), Math.round(y)]); } }
    return out; }
  // rừng rậm 'T' theo mảng nhiễu (nhiễu > th là rừng) và đường mòn 'q' theo đường đồng mức của nhiễu thứ hai (|n-0.5| < trail); chừa clear ô quanh đường, sân, nước, thôn
  function wild(P, o) { const { chars, th, sc = 13, seed = 3, trail = 0, tsc = 17, clear = 3 } = o, dR = dist(P, c => 'rwphcX'.includes(c), clear + 2);
    for (let y = 0; y < P.N; y++) for (let x = 0; x < P.N; x++) { const c = P.C[y][x]; if (!chars.includes(c) || dR(x, y) <= clear) continue;
      if (trail && Math.abs(fbm(x / tsc, y / tsc, seed + 99) - 0.5) < trail) P.C[y][x] = 'q'; else if (fbm(x / sc, y / sc, seed) > (typeof th === 'function' ? th(x, y, c) : th)) P.C[y][x] = 'T'; } }
  // dải rừng w ô men theo rìa bản đồ (trừ đường)
  function rim(P, w, ch = 'T') { const dv = dist(P, c => c === '.', w + 1); for (let y = 0; y < P.N; y++) for (let x = 0; x < P.N; x++) { const c = P.C[y][x]; if (c !== '.' && !'rwphp'.includes(c) && c !== ch && dv(x, y) <= w) P.C[y][x] = ch; } }
  function paintWild(p, P) { for (let y = 0; y < P.N; y++) for (let x = 0; x < P.N; x++) { const c = P.C[y][x];
    if (c === '.') { p.ground[y][x] = M.void; p.tiles[y][x] = 3; p.occ[y][x] = 1; } else if (c === 'T' || c === 'R') { p.tiles[y][x] = 3; p.occ[y][x] = 1; } else if (c === 'q') { p.ground[y][x] = M.dirt; p.occ[y][x] = 2; } } }
  // cầu vòm gỗ bắc qua hình chữ nhật ô nước x0..x1 × y0..y1: chiều dài theo trục dài hơn (theo x: ảnh tây bắc–đông nam; theo y: ảnh đông bắc–tây nam)
  function bridge(p, x0, y0, x1, y1, dir) { p.bridge(x0, y0, x1 - x0 + 1, y1 - y0 + 1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) p.ground[y][x] = M.water;   // nền vẫn là nước: sông chảy liền dưới gầm cầu, ô vẫn đi được (tiles 4)
    const along = dir ? dir === 'x' : x1 - x0 >= y1 - y0; (p.arches || (p.arches = [])).push([x0, y0, x1, y1, along ? 'x' : 'y']); const k = ok([along ? 'rt_cau_go_nw_se' : 'rt_cau_go_ne_sw'])[0]; if (!k) return;
    const L = along ? x1 - x0 + 1 : y1 - y0 + 1, s = ((L + 3) * 32 + 20) / (D.Props[k].w * PL.scaleOf(k));
    p.props.push(along ? { k, x: Math.round((x0 + x1) / 2) - 1, y: y0 + 1, fp: 2, flip: false, pass: true, ground: true, s } : { k, x: x0 + 1, y: Math.round((y0 + y1) / 2) - 1, fp: 2, flip: false, pass: true, ground: true, s }); }
  // bít các ô đi được không tới được từ điểm xuất phát (trong khu an toàn: 'X', ngoài: rừng 'T'); trả về hàm tới-được
  function prune(p, P, from, safe) { const N = P.N, seen = new Uint8Array(N * N), q = [from.y * N + from.x]; seen[q[0]] = 1;
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % N, y = (i - x) / N; for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const n = Y * N + X; if (!seen[n] && p.tiles[Y][X] !== 3) { seen[n] = 1; q.push(n); } } }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!seen[y * N + x] && p.tiles[y][x] !== 3) { const inS = x >= safe.x0 && x <= safe.x1 && y >= safe.y0 && y <= safe.y1; p.tiles[y][x] = 3; p.occ[y][x] = 1; P.C[y][x] = inS ? 'X' : 'T'; if (!inS) p.ground[y][x] = M.grass; }
    return (x, y) => x >= 0 && y >= 0 && x < N && y < N && !!seen[y * N + x]; }
  // bãi quái: ô trống tới được, quanh bán kính clear không vật chặn, cách khu an toàn ≥ gap, cách nhau ≥ sp, cách cổng ≥ 10; cấp tăng theo khoảng cách tới khu an toàn (lv [lo,hi])
  function packs(p, P, o) { const { safe, reach, chars, sp = 12, clear = 3, gap = 12, lv = [1, 9], rs, field = 'thon', count = [5, 7] } = o, N = P.N, open = distXY(N, (x, y) => p.tiles[y][x] === 3, clear + 1);
    const out = (x, y) => Math.max(safe.x0 - x, x - safe.x1, safe.y0 - y, y - safe.y1, 0), cand = [];
    for (let y = 4; y < N - 4; y += 2) for (let x = 4; x < N - 4; x += 2) if (reach(x, y) && open(x, y) > clear && chars.includes(P.C[y][x]) && out(x, y) >= gap && !p.portals.some(q => Math.hypot(q.x - x, q.y - y) < 10)) cand.push([x, y, hsh(x, y, 77)]);
    cand.sort((a, b) => a[2] - b[2]); const got = [], dmax = Math.max(gap + 1, ...cand.map(([x, y]) => out(x, y)));
    for (const [x, y] of cand) if (!got.some(g => Math.abs(g.x - x) < sp && Math.abs(g.y - y) < sp)) got.push({ x, y });
    const pop = Object.values(D.Monsters || {}).filter(m => m.field === field), res = [];
    for (const g of got) { const L = lv[0] + (lv[1] - lv[0]) * Math.min(1, (out(g.x, g.y) - gap) / (dmax - gap) * 1.15), c = pop.slice().sort((a, b) => Math.abs(a.level - L) - Math.abs(b.level - L)).slice(0, 2), sp2 = c.length ? c[rs() < 0.65 ? 0 : c.length - 1].id : null;
      if (!sp2) continue; for (let j = g.y - 4; j <= g.y + 4; j++) for (let i = g.x - 4; i <= g.x + 4; i++) if (p.inb(i, j, 1) && p.occ[j][i] === 0) p.occ[j][i] = 2;
      res.push({ monster: sp2, x: g.x, y: g.y, count: count[0] + Math.floor(rs() * (count[1] - count[0] + 1)) }); }
    return res; }
  // vùng săn đặt tên theo region(x,y): khung bao + dải cấp của các bãi quái trong vùng
  function named(packsL, region) { const Z = {}; for (const s of packsL) { const n = region(s.x, s.y), L = (D.Monsters[s.monster] || {}).level || 1, z = Z[n] || (Z[n] = { name: n, lv: [L, L], x0: s.x, y0: s.y, x1: s.x, y1: s.y });
    z.lv = [Math.min(z.lv[0], L), Math.max(z.lv[1], L)]; z.x0 = Math.min(z.x0, s.x - 6); z.y0 = Math.min(z.y0, s.y - 6); z.x1 = Math.max(z.x1, s.x + 6); z.y1 = Math.max(z.y1, s.y + 6); } return Object.values(Z); }
  // phủ hình lên ô rừng 'T' và vách 'R': mép mảng dày (edge), lõi thưa (core); pick(c,x,y) → danh sách loại
  function dress(p, P, pick, o = {}) { const eD = o.edge ?? 0.8, cD = o.core ?? 0.35;
    for (let y = 1; y < P.N - 1; y++) for (let x = 1; x < P.N - 1; x++) { const c = P.C[y][x]; if (c !== 'T' && c !== 'R') continue; let edge = false; for (let j = -1; j <= 1 && !edge; j++) for (let i = -1; i <= 1; i++) if (P.C[y + j][x + i] !== c) { edge = true; break; }
      if (p.r() >= (edge ? eD : cD)) continue; const L = pick(c, x, y); if (!L || !L.length) continue; const k = p.pick(L), fp = PL.fpOf(k); if (fp < 0 || fp > 1) continue; p.props.push({ k, x, y, fp, flip: p.r() < 0.5, pass: false }); } }
  // cây/đá lẻ trên đất trống trong bãi săn
  function scatter(p, P, chars, dens, pick) { for (let y = 2; y < P.N - 2; y++) for (let x = 2; x < P.N - 2; x++) if (chars.includes(P.C[y][x]) && p.occ[y][x] === 0 && p.ground[y][x] === M.grass && p.r() < dens) { const L = pick(x, y); if (L && L.length) p.put(p.pick(L), x, y, p.r() < 0.5); } }
  PL.Kit = { ok, plan, paint, raw, spot, block, stalls, bridges, lattice, spawns, plant, edge, zones, retarget, fbm, dist, distXY, shape, path, wild, rim, paintWild, bridge, prune, packs, named, dress, scatter };
})();
