(function () {
  // Bộ quy hoạch chung cho năm đại thành (600×600 ô, gấp bốn lần diện tích một thôn): nội thành có tường, hào, cổng, đại lộ lát đá theo lưới bàn cờ,
  // các phường nhà, chợ, phủ nha, quảng trường; ngoại thành là vành bãi săn Lv10–19. Mỗi thành gọi các hàm này theo bố cục riêng của mình.
  // Ký tự quy hoạch thêm vào bộ của thôn: '#' tường thành, 'g' lối qua cổng, 'b' phường nhà, 'm' chợ, 'y' phủ/cung, 'k' vườn, 'd' bến cảng, 'z' cầu đá.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data; if (!K) return;
  const M = PL.MAT, CK = {};
  // tường chữ nhật dày 2 ô bao khung box (khung là lòng thành); cổng rộng gw ô; hào rộng moat ô cách chân tường gap ô; đường lát đá từ cổng ra ngoài hào
  CK.wall = function (P, box, o = {}) {
    const [x0, y0, x1, y1] = box, gw = o.gw || 6, moat = o.moat || 0, gap = o.gap ?? 4, out = [];
    if (moat) for (let y = y0 - 2 - gap - moat; y <= y1 + 2 + gap + moat; y++) for (let x = x0 - 2 - gap - moat; x <= x1 + 2 + gap + moat; x++) { const d = Math.max(x0 - x, x - x1, y0 - y, y - y1) - 2; if (d > gap && d <= gap + moat) P.C[y][x] = 'w'; }
    P.fill(x0 - 2, y0 - 2, x1 + 2, y0 - 1, '#'); P.fill(x0 - 2, y1 + 1, x1 + 2, y1 + 2, '#'); P.fill(x0 - 2, y0, x0 - 1, y1, '#'); P.fill(x1 + 1, y0, x1 + 2, y1, '#');
    const reach = 2 + gap + moat + 3, h = gw >> 1;
    for (const g of o.gates || []) { const a = g.at;
      if (g.side === 'n') { P.fill(a - h, y0 - 2, a + h - 1, y0 - 1, 'g'); P.fill(a - h, y0 - reach, a + h - 1, y0 - 3, 'z', '#'); out.push({ side: 'n', x: a, y: y0 - reach - 1 }); }
      if (g.side === 's') { P.fill(a - h, y1 + 1, a + h - 1, y1 + 2, 'g'); P.fill(a - h, y1 + 3, a + h - 1, y1 + reach, 'z', '#'); out.push({ side: 's', x: a, y: y1 + reach + 1 }); }
      if (g.side === 'w') { P.fill(x0 - 2, a - h, x0 - 1, a + h - 1, 'g'); P.fill(x0 - reach, a - h, x0 - 3, a + h - 1, 'z', '#'); out.push({ side: 'w', x: x0 - reach - 1, y: a }); }
      if (g.side === 'e') { P.fill(x1 + 1, a - h, x1 + 2, a + h - 1, 'g'); P.fill(x1 + 3, a - h, x1 + reach, a + h - 1, 'z', '#'); out.push({ side: 'e', x: x1 + reach + 1, y: a }); } }
    for (let y = 0; y < P.N; y++) for (let x = 0; x < P.N; x++) if (P.C[y][x] === 'z' && !isWet(P, x, y, box, gap, moat)) P.C[y][x] = 'p';   // chỉ đoạn qua hào là cầu, còn lại là đường đá
    return out;
  };
  const isWet = (P, x, y, box, gap, moat) => { const [x0, y0, x1, y1] = box, d = Math.max(x0 - x, x - x1, y0 - y, y - y1) - 2; return moat && d > gap && d <= gap + moat; };
  // lưới phố trong lòng thành: phố đất rộng sw mỗi step ô, đại lộ lát đá (ave: {x|y, w, từ..tới}); phần còn lại là phường 'b'
  CK.grid = function (P, box, o) {
    const [x0, y0, x1, y1] = box, step = o.step || 24, sw = o.sw || 3, keep = o.keep || 'w#g';
    P.fill(x0, y0, x1, y1, 'b', keep);
    for (let x = x0 + step; x < x1 - 8; x += step) P.fill(x, y0, x + sw - 1, y1, 'r', keep);
    for (let y = y0 + step; y < y1 - 8; y += step) P.fill(x0, y, x1, y + sw - 1, 'r', keep);
    P.fill(x0, y0, x1, y0 + sw - 1, 'r', keep); P.fill(x0, y1 - sw + 1, x1, y1, 'r', keep); P.fill(x0, y0, x0 + sw - 1, y1, 'r', keep); P.fill(x1 - sw + 1, y0, x1, y1, 'r', keep);   // đường vòng sát chân tường
    for (const a of o.ave || []) { const h = a.w >> 1; if (a.x !== undefined) P.fill(a.x - h, a.y0 ?? y0, a.x - h + a.w - 1, a.y1 ?? y1, 'p', keep); else P.fill(a.x0 ?? x0, a.y - h, a.x1 ?? x1, a.y - h + a.w - 1, 'p', keep); }
  };
  // các phường: mảng 'b' liền nhau trong khung (hình chữ nhật giữa các phố) → danh sách khung [x0,y0,x1,y1]
  CK.wards = function (P, box) { const [x0, y0, x1, y1] = box, seen = new Uint8Array(P.N * P.N), out = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (P.C[y][x] !== 'b' || seen[y * P.N + x]) continue; let X1 = x, Y1 = y;
      while (P.C[y][X1 + 1] === 'b') X1++; const row = j => { for (let i = x; i <= X1; i++) if (P.C[j][i] !== 'b' || seen[j * P.N + i]) return false; return true; }; while (P.C[Y1 + 1] && row(Y1 + 1)) Y1++;   // chỉ lấy khối chữ nhật toàn 'b' (không lấn vườn, sân)
      for (let j = y; j <= Y1; j++) for (let i = x; i <= X1; i++) seen[j * P.N + i] = 1; out.push([x, y, X1, Y1]); }
    return out; };
  // kênh thẳng rộng w (theo x: {x,y0,y1}; theo y: {y,x0,x1}); chỗ đường cắt qua thành cầu đá 'z'
  CK.canal = function (P, o) { const h = o.w >> 1, set = (x, y) => { P.C[y][x] = 'rpgz'.includes(P.C[y][x]) ? 'z' : 'w'; };
    if (o.x !== undefined) { for (let y = o.y0; y <= o.y1; y++) for (let x = o.x - h; x < o.x - h + o.w; x++) set(x, y); } else for (let x = o.x0; x <= o.x1; x++) for (let y = o.y - h; y < o.y - h + o.w; y++) set(x, y); };
  // tô nền các ký tự của thành (sau K.paint/K.paintWild): tường chặn, cổng/cầu đi được, phường/vườn cỏ, chợ đất, phủ lát đá
  CK.paint = function (p, P) {
    for (let y = 0; y < P.N; y++) for (let x = 0; x < P.N; x++) { const c = P.C[y][x];
      if (c === '#') { p.ground[y][x] = M.stone; p.tiles[y][x] = 3; p.occ[y][x] = 1; }
      else if (c === 'g') { p.ground[y][x] = M.stone; p.tiles[y][x] = 0; p.occ[y][x] = 2; }
      else if (c === 'z') { p.ground[y][x] = M.water; p.tiles[y][x] = 4; p.occ[y][x] = 2; }   // cầu: nước vẫn chảy liền dưới gầm (thuyền qua được), sàn gỗ trên cọc vẽ theo m.decks
      else if (c === 'm' || c === 'd') { p.ground[y][x] = M.dirt; p.occ[y][x] = 2; }
      else if (c === 'y') { p.ground[y][x] = M.stone; p.occ[y][x] = 0; }
      else if (c === 'b' || c === 'k') { p.ground[y][x] = M.grass; p.occ[y][x] = 0; } }
  };
  // hình tường: mảnh ht_ phóng 2 lần, mỗi mảnh 2 ô; tháp ở bốn góc và hai bên cổng; cổng thành ht_cong_thanh_u/v (lối đi xuyên dưới vòm)
  const S = 2, WP = (k, x, y, o) => Object.assign(Object.assign({ k, x, y, fp: 2, flip: false, s: S }, /^ht_cong/.test(k) ? { pass: true } : {}), o);
  CK.walls = function (p, P, box) { const [x0, y0, x1, y1] = box, has = k => !!D.Props[k];
    if (!has('ht_tuong_u')) return;
    for (const yy of [y0 - 2, y1 + 1]) for (let x = x0; x <= x1; x += 2) if (P.C[yy][x] === '#' && P.C[yy][x + 1] === '#') p.props.push(WP('ht_tuong_u', x, yy));
    for (const xx of [x0 - 2, x1 + 1]) for (let y = y0; y <= y1; y += 2) if (P.C[y][xx] === '#' && P.C[y + 1][xx] === '#') p.props.push(WP('ht_tuong_v', xx, y));
    for (const [x, y] of [[x0 - 2, y0 - 2], [x1 + 1, y0 - 2], [x0 - 2, y1 + 1], [x1 + 1, y1 + 1]]) p.props.push(WP('ht_thap_tuong', x, y));
  };
  CK.gateArt = function (p, P, box, gates, gw = 6) { const [x0, y0, x1, y1] = box, h = gw >> 1;
    for (const g of gates) { const a = g.at;
      if (g.side === 'n' || g.side === 's') { const yy = g.side === 'n' ? y0 - 2 : y1 + 1; p.props.push(WP('ht_cong_thanh_u', a - 2, yy)); p.props.push(WP('ht_thap_tuong', a - h - 2, yy), WP('ht_thap_tuong', a + h, yy)); }
      else { const xx = g.side === 'w' ? x0 - 2 : x1 + 1; p.props.push(WP('ht_cong_thanh_v', xx, a - 2)); p.props.push(WP('ht_thap_tuong', xx, a - h - 2), WP('ht_thap_tuong', xx, a + h)); } }
  };
  // cửa nhà: list = [{ q: prop, face: 'L'|'R', keep }]. Ô trước cửa (R: cột x+fp, L: hàng y+fp) phải đi được: công trình giữ (keep) dẹp nhà thường chắn cửa nó,
  // nhà nào cửa vẫn bị chặn thì bỏ (trả nền), còn ô cỏ trước cửa lát đá thành lối. Trả về số nhà bỏ.
  CK.doors = function (p, list) {
    const at = new Map(), key = (x, y) => y * p.w + x, cells = e => Array.from({ length: e.q.fp }, (_, i) => e.face === 'L' ? [e.q.x + i, e.q.y + e.q.fp] : [e.q.x + e.q.fp, e.q.y + i]);
    for (const e of list) for (let j = 0; j < e.q.fp; j++) for (let i = 0; i < e.q.fp; i++) at.set(key(e.q.x + i, e.q.y + j), e);
    const gone = new Set(), drop = e => { if (gone.has(e)) return; gone.add(e); for (let j = 0; j < e.q.fp; j++) for (let i = 0; i < e.q.fp; i++) { const x = e.q.x + i, y = e.q.y + j; p.tiles[y][x] = 0; p.occ[y][x] = 0; at.delete(key(x, y)); } };
    const foot = e => Array.from({ length: e.q.fp * e.q.fp }, (_, i) => [e.q.x + (i % e.q.fp), e.q.y + Math.floor(i / e.q.fp)]);
    for (const e of list) if (e.keep) { for (const b of list) if (!b.keep && foot(b).some(([x, y]) => x >= e.q.x && x < e.q.x + e.q.fp && y >= e.q.y && y < e.q.y + e.q.fp)) drop(b);
      for (const [x, y] of cells(e)) { const b = at.get(key(x, y)); if (b && !b.keep) drop(b); } for (const [x, y] of foot(e)) { p.tiles[y][x] = 3; p.occ[y][x] = 1; at.set(key(x, y), e); } }
    for (const e of list) if (!gone.has(e)) { const c = cells(e); if (c.some(([x, y]) => !p.inb(x, y, 1) || p.tiles[y][x] === 3)) { drop(e); continue; }
      for (const [x, y] of c) { if (p.ground[y][x] === M.grass) p.ground[y][x] = M.stone; p.occ[y][x] = 2; } }
    if (gone.size) { const g = new Set([...gone].map(e => e.q)); for (let i = p.props.length - 1; i >= 0; i--) if (g.has(p.props[i])) p.props.splice(i, 1); }
    return gone.size;
  };
  // mép khung 3 ô luôn là vực (sông chảy ra mép bản đồ cũng dừng ở đó), không để hình nào đứng trên vực
  CK.frame = function (p, b = 3) { const edge = (x, y) => Math.min(x, y, p.w - 1 - x, p.h - 1 - y) < b;
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (edge(x, y)) { p.ground[y][x] = 5; p.tiles[y][x] = 3; p.occ[y][x] = 1; }
    for (let i = p.props.length - 1; i >= 0; i--) if (edge(p.props[i].x, p.props[i].y)) p.props.splice(i, 1); };
  // phần chung cuối mỗi thành: phường nhà, sạp chợ, bít ô không tới được, bãi quái Lv10–19, cây theo vùng, nhãn quy hoạch, hoàn tất map
  CK.settle = function (p, P, o) {
    const { safe, walls, houses, faceOf, stalls, markets = [], region, dress, scatter, rs } = o, out = { wards: [] }, D = [];
    for (const W of [].concat(walls ? [walls] : [], o.more || [])) for (const [i, b] of CK.wards(P, W).entries()) { const [x0, y0, x1, y1] = b; if (x1 - x0 < 9 || y1 - y0 < 9) continue;
      const H = houses(b, i), f = faceOf ? faceOf(b, i) : 'R'; out.wards.push(b); for (const q of K.block(p, [x0 + 1, y0 + 1, x1 - 1, y1 - 1], f, { rows: [H.slice(i % H.length).concat(H.slice(0, i % H.length))], gap: 2, lane: M.stone })) D.push({ q, face: f }); }
    for (const m of markets) for (let e = m[0] + 6, i = 0; e <= m[2] - 2; e += 9, i++) for (const q of K.stalls(p, stalls.slice(i % stalls.length).concat(stalls.slice(0, i % stalls.length)), e, m[1] + 2, m[3] - 2)) D.push({ q, face: 'R' });
    out.dropped = CK.doors(p, D.concat(o.keep || []));
    const reach = K.prune(p, P, o.spawn, safe);
    const spawns = K.packs(p, P, { safe, reach, chars: o.chars, sp: o.sp || 16, clear: 3, gap: 14, rs, field: 'city', lv: [10, 19], count: [6, 9] });
    K.dress(p, P, dress, { edge: 0.7, core: 0.12 }); if (scatter) K.scatter(p, P, o.chars.replace('q', ''), 0.01, scatter);
    const L = o.labels || [], zones = K.named(spawns, region);
    for (const z of zones) { const s = spawns.filter(q => region(q.x, q.y) === z.name); CK.label(L, z.name + ' (Lv' + z.lv[0] + '–' + z.lv[1] + ')', Math.round(s.reduce((a, q) => a + q.x, 0) / s.length), Math.round(s.reduce((a, q) => a + q.y, 0) / s.length), 'hunt'); }
    CK.frame(p);
    const m = p.finish(Object.assign({ safe: false, town: true, organic: true, city: true, safeZone: safe, monsterSpawns: spawns, spawn: o.spawn, zones, wards: out.wards.length, labels: L }, o.extra));
    if (o.arrive) K.retarget(m, o.arrive); return m;
  };
  // cầu gỗ nơi một dải đường thẳng (theo trục) cắt dòng nước: band = [a,b] các cột (alongY) hoặc hàng; quét lo..hi, bắc cầu qua từng đoạn nước liền
  CK.cross = function (p, P, band, lo, hi, alongY) { const wet = t => { for (let i = band[0]; i <= band[1]; i++) if ((alongY ? P.at(i, t) : P.at(t, i)) !== 'w') return false; return true; }, out = [];
    for (let t = lo, a = null; t <= hi + 1; t++) { if (t <= hi && wet(t)) { if (a === null) a = t; } else if (a !== null) { const b = t - 1;
      for (let u = a; u <= b; u++) for (let i = band[0]; i <= band[1]; i++) { const [x, y] = alongY ? [i, u] : [u, i]; P.C[y][x] = 'w'; }
      if (alongY) K.bridge(p, band[0], a, band[1], b); else K.bridge(p, a, band[0], b, band[1]); out.push([a, b]); a = null; } }
    return out; };
  // nhịp cầu sàn gỗ trên cọc: mỗi khối ô cầu (tiles 4 trên nước) thành [x0, y0, x1, y1, trục]; trục 'u' = cầu chạy dọc x (nước chảy dọc y hai bên), 'v' = dọc y.
  // Khối không vuông thì tách theo hàng/cột liền; môi trường vẽ sàn kín ô, cọc + lan can mép gần, lan can mép xa (assets/town/cau_<bộ>_*)
  CK.decks = function (m) { const W = m.w, seen = new Uint8Array(W * m.h), out = [], wet = (x, y) => m.ground[y] && m.ground[y][x] === 3 && m.tiles[y][x] !== 4, br = (x, y) => m.tiles[y] && m.tiles[y][x] === 4 && m.ground[y][x] === 3;
    // ô cầu không thật sự bắc qua dòng nước (kênh cụt ở mép đường, nhịp thừa trên bờ): dò theo hai trục qua các ô cầu, phải gặp nước ở cả hai đầu; không thì trả về mặt đường bên cạnh
    const reach = (x, y, dx, dy) => { for (let i = 1; i < 80; i++) { const u = x + dx * i, v = y + dy * i; if (br(u, v)) continue; return wet(u, v); } return false; }, drop = [];
    for (let y = 0; y < m.h; y++) for (let x = 0; x < W; x++) if (br(x, y) && !(reach(x, y, 1, 0) && reach(x, y, -1, 0)) && !(reach(x, y, 0, 1) && reach(x, y, 0, -1))) drop.push([x, y]);
    const land = (x, y, dx, dy) => { for (let i = 1; i < 80; i++) { const u = x + dx * i, v = y + dy * i; if (br(u, v)) continue; return m.ground[v] && m.ground[v][u] !== 3 && m.tiles[v][u] !== 3 ? m.ground[v][u] : -1; } return -1; };
    const gs = drop.map(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => land(x, y, dx, dy)));   // mặt đường nối tiếp (lát đá > đất > cỏ)
    drop.forEach(([x, y], i) => { const g = [M.stone, M.dirt, M.grass].find(v => gs[i].includes(v)); m.ground[y][x] = g === undefined ? M.stone : g; m.tiles[y][x] = 0; });
    for (let y = 0; y < m.h; y++) for (let x = 0; x < W; x++) { if (!br(x, y) || seen[y * W + x]) continue;
      let x1 = x; while (br(x1 + 1, y) && !seen[y * W + x1 + 1]) x1++; let y1 = y; const row = yy => { for (let i = x; i <= x1; i++) if (!br(i, yy) || seen[yy * W + i]) return false; return true; }; while (row(y1 + 1)) y1++;
      for (let j = y; j <= y1; j++) for (let i = x; i <= x1; i++) seen[j * W + i] = 1;
      let sx = 0, sy = 0; for (let j = y; j <= y1; j++) sx += wet(x - 1, j) && wet(x1 + 1, j); for (let i = x; i <= x1; i++) sy += wet(i, y - 1) && wet(i, y1 + 1);
      out.push([x, y, x1, y1, sx / (y1 - y + 1) > sy / (x1 - x + 1) ? 'v' : sy > 0 ? 'u' : x1 - x >= y1 - y ? 'u' : 'v']); }
    return out; };
  CK.label = (L, text, x, y, kind) => L.push({ text, x, y, kind: kind || 'zone' });
  // nhãn quy hoạch không đè nhau: khung chữ theo góc nhìn màn hình (sx = x - y, sy = (x + y)/2) trên ảnh toàn cảnh; xếp lối ra, cổng, điểm chính rồi bãi săn,
  // nhãn nào vướng nhãn đã xếp thì dời dần ra xa theo vòng xoắn tới chỗ trống gần nhất mà ok(l, x, y) cho phép (giữ đúng khu của nó)
  CK.box = l => { const w = [...l.text].length * ({ key: 10.2, gate: 8.4, exit: 9.6, hunt: 8.2 }[l.kind] || 9) + 22, X = (l.x - l.y) * 4 / 3, Y = (l.x + l.y) * 2 / 3; return [X - w / 2, Y - 16, X + w / 2, Y + 16]; };
  CK.spread = (L, ok, R = 140) => {
    const pr = { exit: 0, gate: 1, key: 2, hunt: 3 }, done = [], hit = b => done.some(c => b[0] < c[2] && c[0] < b[2] && b[1] < c[3] && c[1] < b[3]);
    for (const l of L.slice().sort((a, b) => (pr[a.kind] ?? 4) - (pr[b.kind] ?? 4))) {
      const x0 = l.x, y0 = l.y; let best = null;
      for (let r = 0; r <= R && !best; r += 3) { const n = r ? Math.ceil(r * 1.5) : 1; for (let i = 0; i < n && !best; i++) { const t = (i / n) * 2 * Math.PI, x = Math.round(x0 + r * Math.cos(t)), y = Math.round(y0 + r * Math.sin(t));
        if (ok(l, x, y) && !hit(CK.box({ text: l.text, kind: l.kind, x, y }))) best = [x, y]; } }
      if (best) { l.x = best[0]; l.y = best[1]; } done.push(CK.box(l));
    }
    return L;
  };
  PL.CityKit = CK; PL.CityPlans = PL.CityPlans || {};
})();
