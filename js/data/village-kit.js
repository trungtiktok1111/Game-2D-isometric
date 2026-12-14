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
    return { N, C, at, fill, near, road: (x0, y0, x1, y1) => fill(x0, y0, x1, y1, 'r', ['w']), stone: (x0, y0, x1, y1) => fill(x0, y0, x1, y1, 'p', ['w']) };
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
  PL.Kit = { ok, plan, paint, raw, spot, block, stalls, bridges, lattice, spawns, plant, edge, zones, retarget };
})();
