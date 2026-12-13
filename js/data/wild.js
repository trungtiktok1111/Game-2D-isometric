(function () {
  // Dựng các bãi săn quái rộng (G.Places.FIELDS) từ cùng bộ sprite thôn/thành: đường đất uốn khúc từ cổng, ao hồ, rừng ở rìa, từng đám cây, và các bãi quái mọc
  // dần theo cấp khi đi sâu vào trong. Xác định theo seed (client và máy chủ ra cùng một bản đồ); chọn loài quái dùng bộ sinh số riêng nên không làm lệch hình vẽ.
  const G = globalThis.Game, PL = G.Places, M = PL.MAT, D = G.Data, Maps = D.Maps, FR = PL.FOREST;
  const ok = a => (a || []).filter(k => D.Props[k]);
  const POOL = {
    grass: { trees: ok(['dq_cay_da', 'dq_bui_tre', 'kt2_cay_lieu', 'kt2_cay_moc_lan', 'm23_lieu_bo_song', 'm20_cay_dau', 'm20_moc_huong', 'dq_cay_da', 'm22_bach_qua']), shrubs: ok(['rt_da_co_thu', 'm17_cum_co', 'dq_bui_ma_non', 'rt_bui_truc', 'm22_da_reu', 'dq_bo_co_hoa_dai', 'm20_khom_truc', 'kt2_bui_truc']), decor: ok(['m23_coc_neo', 'dq_dong_rom', 'dq_bao_thoc', 'm22_hoa_cuc', 'm17_hang_hoa', 'm23_da_ben_bo']) },
    snow: { trees: ok(['m19_cum_tung_tuyet', 'tl_thong_tuyet', 'm19_mai_trang', 'm19_tre_moc_tuyet']), shrubs: ok(['tl_co_kho_va_da_tuyet', 'm19_tre_moc_tuyet', 'm19_mai_trang']), decor: ok(['m19_bon_ngam_go', 'm19_khom_cu_cai', 'm19_luong_sam']) },
    sand: { trees: ok(['m17_cum_co', 'm17_cum_hoa_duong', 'm17_da_ven_bo', 'm17_cum_da_ngam', 'm17_vach_da']), shrubs: ok(['m17_cum_co', 'm17_cum_da_ngam', 'm17_cum_hoa_duong']), decor: ok(['m17_thung_troi', 'm17_cot_neo', 'm17_hang_hoa']) },
    lava: { trees: ok(['m18_cum_hac_diem', 'm18_tung_kho', 'm18_vach_bazan', 'm18_cum_tinh_the', 'm18_bia_da']), shrubs: ok(['m18_cum_tinh_the', 'm18_cum_hac_diem', 'm18_tung_kho']), decor: ok(['m18_thung_quang', 'm18_co_rach', 'm18_dung_cu_ren']) },
  };
  const monstersIn = (lo, hi) => Object.values(D.Monsters || {}).filter(m => m.level >= lo && m.level <= hi && !m.boss);
  // Chọn quái cho một đám theo cấp L: loài có cấp gần L nhất (cho phép hai loài gần nhất để bãi không đơn điệu)
  function speciesFor(pool, L, r) {
    if (!pool.length) return null;
    const s = pool.slice().sort((a, b) => Math.abs(a.level - L) - Math.abs(b.level - L)).slice(0, 2);
    return s[r() < 0.65 ? 0 : s.length - 1].id;
  }
  const nearRoad = (p, x, y, d) => { for (let j = y - d; j <= y + d; j++) for (let i = x - d; i <= x + d; i++) if (p.inb(i, j, 0) && p.occ[j][i] === 2) return true; return false; };
  // đặt khoảng trống (occ=2: không có cây/ao mọc lên) quanh một điểm
  function reserve(p, x, y, rad) { for (let j = y - rad; j <= y + rad; j++) for (let i = x - rad; i <= x + rad; i++) if (p.inb(i, j, 2) && p.occ[j][i] === 0) p.occ[j][i] = 2; }
  // đường gấp khúc từ (x0,y0) tới (x1,y1) theo trục: ngang rồi dọc
  const branch = (p, x0, y0, x1, y1, wd = 1) => p.road([[x0, y0], [x1, y0], [x1, y1]], wd, M.dirt);

  function wild(o) {
    const W = o.w, H = o.h, cy = H >> 1, theme = o.theme || 'grass', pool = POOL[theme] || POOL.grass, rs = PL.rngf(o.seed + 7919);
    const p = new PL.Place({ id: o.id, name: o.name, w: W, h: H, kind: 'field', theme, seed: o.seed, base: M.grass });
    // 1. trục đường chính uốn khúc từ cổng Tây sang Đông (từng đoạn ngang, mỗi đoạn lệch lên/xuống một chút)
    const spine = [[3, cy]]; let sx = 3, sy = cy;
    while (sx < W - 30) { sx = Math.min(W - 30, sx + 18 + Math.floor(p.r() * 16)); spine.push([sx, sy]); const ny = Math.max(28, Math.min(H - 28, sy + Math.floor((p.r() - 0.5) * 36))); if (ny !== sy) { sy = ny; spine.push([sx, sy]); } }
    if (o.east) { spine.push([W - 4, sy]); if (sy !== cy) spine.push([W - 4, cy]); }
    p.road(spine, 2, M.dirt);
    // 2. các đám quái trên lưới lệch ngẫu nhiên, mỗi đám có sân trống và đường nhánh nối vào trục
    const SP = o.spacing || 26, groups = [], lvls = o.lo === undefined ? null : [o.lo, o.hi];
    const spineAt = x => { let best = spine[0][1]; for (const [px, py] of spine) if (px <= x) best = py; return best; };
    for (let gy = 22; gy < H - 20; gy += SP) for (let gx = 30; gx < W - 18; gx += SP) {
      const x = gx + Math.floor((p.r() - 0.5) * 12), y = gy + Math.floor((p.r() - 0.5) * 12);
      if (Math.abs(y - spineAt(x)) < 10) continue;                                    // không đặt đám quái sát đường chính (người mới đi qua không bị vây)
      if (o.bossSpawn && (Math.hypot(x - o.bossSpawn.x, y - o.bossSpawn.y) < 18 || Math.abs(y - cy) < 12)) continue;   // đường thẳng từ cổng tới boss cũng phải sạch quái
      groups.push({ x, y });
    }
    for (const g of groups) { reserve(p, g.x, g.y, 5); branch(p, g.x, spineAt(g.x), g.x, g.y, 1); }
    if (o.bossSpawn) reserve(p, o.bossSpawn.x, o.bossSpawn.y, 7);
    // 3. ao hồ (chỉ ở chỗ còn trống hoàn toàn)
    const free = (x, y, w, h) => { for (let j = y - 2; j < y + h + 2; j++) for (let i = x - 2; i < x + w + 2; i++) if (!p.inb(i, j, 3) || p.occ[j][i] !== 0) return false; return true; };
    for (let n = 0, t = 0; n < Math.max(3, Math.round(W * H / 4500)) && t < 200; t++) {
      const w = 8 + Math.floor(p.r() * 14), h = 6 + Math.floor(p.r() * 10), x = 12 + Math.floor(p.r() * (W - 24 - w)), y = 12 + Math.floor(p.r() * (H - 24 - h));
      if (free(x, y, w, h)) { p.water(x, y, w, h); n++; }
    }
    // 4. rừng rìa bản đồ, đám cây rải theo cụm, bụi và đồ nhỏ
    p.forest(ok(o.forest || (theme === 'snow' ? FR.snow : pool.trees)), 12, 0.6);
    const clump = (kinds, centers, per, rad) => { for (let c = 0; c < centers; c++) { const cx = 10 + Math.floor(p.r() * (W - 20)), cyy = 10 + Math.floor(p.r() * (H - 20)); for (let i = 0; i < per; i++) p.put(p.pick(kinds), cx + Math.floor((p.r() - 0.5) * rad * 2), cyy + Math.floor((p.r() - 0.5) * rad * 2), p.r() < 0.5); } };
    const area = W * H;
    clump(pool.trees, Math.round(area / 420), 14, 7);
    p.scatter(pool.trees, Math.round(area * 0.012), 8, 8, W - 8, H - 8);
    p.scatter(pool.shrubs, Math.round(area * 0.012), 8, 8, W - 8, H - 8);
    p.scatter(pool.decor, Math.round(area * 0.006), 8, 8, W - 8, H - 8);
    // 5. cổng
    const back = o.back, east = o.east;
    if (back) p.portal(3, cy, back.to, back.toX, back.toY, M.dirt);
    if (east) p.portal(W - 4, cy, east.to, east.toX, east.toY, M.dirt);
    for (const l of o.links || []) { p.portal(l.x, l.y, l.to, l.toX, l.toY, M.dirt); branch(p, l.x, l.y, l.x, spineAt(l.x), 1); }
    p.spawn = { x: 6, y: cy };
    // 6. quái: cấp tăng dần theo độ sâu trong bản đồ (cổng Tây thấp nhất)
    const pop = o.species ? o.species.map(id => (D.Monsters || {})[id]).filter(Boolean) : lvls ? monstersIn(lvls[0] - 2, lvls[1] + 2) : [], spawns = [];
    for (const g of groups) {
      const t = Math.max(0, Math.min(1, (g.x - 24) / (W - 48) + (rs() - 0.5) * 0.12)), L = lvls ? lvls[0] + (lvls[1] - lvls[0]) * t : 1, sp = speciesFor(pop, L, rs);
      if (sp) spawns.push({ monster: sp, x: g.x, y: g.y, count: 5 + Math.floor(rs() * 3) });
    }
    const extra = { safe: false, town: false, place: undefined, field: true, monsterSpawns: spawns, spawn: p.spawn };
    if (o.boss) { extra.boss = o.boss; extra.bossSpawn = o.bossSpawn; }
    if (o.req) extra.req = o.req;
    const m = p.finish(extra); m.npcs = []; return m;
  }
  PL.wild = wild;
  // Các bản đồ quái cũ (chuỗi Lục Thủy → Xích Viêm Cốc) dựng lại thật rộng, giữ id, tên, boss, loài quái và các cổng sang thôn
  const REGION = [['huongthuy', 160, 'duongchau'], ['bacthaonguyen', 192], ['thanhthanh', 192], ['tuyetson', 208], ['sa_mac', 224], ['hoa_dia', 224]];
  const chain = REGION.map(r => r[0]);
  REGION.forEach(([id, size], i) => {
    const old = Maps[id]; if (!old) return;
    const prev = i ? chain[i - 1] : 'duongchau', next = chain[i + 1], cy = size >> 1, lv = old.monsterSpawns.map(s => ((D.Monsters || {})[s.monster] || { level: 1 }).level);
    const sizeOf = k => (REGION.find(r => r[0] === k) || [0, 0])[1];
    const o = { id, name: old.name, w: size, h: size, theme: old.theme, seed: 601 + i, lo: Math.min(...lv), hi: Math.max(...lv), species: [...new Set(old.monsterSpawns.map(s => s.monster))], spacing: 24,
      boss: old.boss, bossSpawn: old.boss ? { x: size - 16, y: cy } : undefined,
      back: prev === 'duongchau' ? { to: 'duongchau', toX: 45, toY: 25 } : { to: prev, toX: sizeOf(prev) - 6, toY: sizeOf(prev) >> 1 },
      east: next ? { to: next, toX: 6, toY: sizeOf(next) >> 1 } : undefined,
      links: old.portals.filter(q => q.to !== prev && q.to !== next).map(q => ({ x: q.x, y: q.y, to: q.to, toX: q.toX, toY: q.toY })) };
    wild(o);
  });
  // cửa Sơn Hà Đế Đô → Lục Thủy: chỗ đứng mới ở đầu bản đồ rộng
  Object.assign(Maps.duongchau.portals.find(q => q.to === 'huongthuy'), { toX: 6, toY: 80 });
  // Khu dân cư (thôn/thành/sơn môn đã dựng ở world.js) được đặt vào GIỮA một bản đồ lớn hơn; vành ngoài là bãi quái. Các cổng sang nơi khác dời ra mép ngoài của bản đồ
  // và nối với cổng của khu dân cư bằng một con đường xuyên bãi quái. Khu dân cư là khu an toàn (safeZone), phần còn lại là bãi săn.
  function embed(f) {
    const t = Maps[f.town]; if (!t) return;
    const MG = f.margin, W = t.w + 2 * MG, H = t.h + 2 * MG, ox = MG, oy = MG, theme = t.theme || 'grass', pool = POOL[theme] || POOL.grass, rs = PL.rngf(f.seed + 7919);
    const p = new PL.Place({ id: t.id, name: t.name, w: W, h: H, kind: t.place, theme, seed: f.seed, base: M.grass });
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { p.tiles[oy + y][ox + x] = t.tiles[y][x]; p.ground[oy + y][ox + x] = t.ground[y][x]; p.occ[oy + y][ox + x] = t.tiles[y][x] === 3 ? 1 : 2; }
    for (const q of t.props) p.props.push(Object.assign({}, q, { x: q.x + ox, y: q.y + oy }));
    for (const n of t.npcs) p.npcs.push({ id: n.id, x: n.x + ox, y: n.y + oy });
    const zone = { x0: ox + 2, y0: oy + 2, x1: ox + t.w - 3, y1: oy + t.h - 3 };
    // cổng: dời ra mép ngoài, nối đường
    const gates = [];
    for (const q of t.portals) {
      const dl = q.x, dr = t.w - 1 - q.x, dt = q.y, db = t.h - 1 - q.y, m = Math.min(dl, dr, dt, db), gx = q.x + ox, gy = q.y + oy, off = Math.floor((rs() - 0.5) * 24);
      let ex, ey, ax, ay, pts;
      if (m === dl) { ex = 3; ey = gy + off; ax = 6; ay = ey; pts = [[ex, ey], [(ex + gx) >> 1, ey], [(ex + gx) >> 1, gy], [gx, gy]]; }
      else if (m === dr) { ex = W - 4; ey = gy + off; ax = W - 7; ay = ey; pts = [[ex, ey], [(ex + gx) >> 1, ey], [(ex + gx) >> 1, gy], [gx, gy]]; }
      else if (m === dt) { ex = gx + off; ey = 3; ax = ex; ay = 6; pts = [[ex, ey], [ex, (ey + gy) >> 1], [gx, (ey + gy) >> 1], [gx, gy]]; }
      else { ex = gx + off; ey = H - 4; ax = ex; ay = H - 7; pts = [[ex, ey], [ex, (ey + gy) >> 1], [gx, (ey + gy) >> 1], [gx, gy]]; }
      // mở vành đá/rừng 2 ô ngoài cùng của khu dân cư ngay tại cổng (khi còn là bản đồ riêng, cổng nằm sát trong vành này)
      const xs = m === dl ? [ox, gx] : m === dr ? [gx, ox + t.w - 1] : [gx - 1, gx + 1], ys = m === dt ? [oy, gy] : m === db ? [gy, oy + t.h - 1] : [gy - 1, gy + 1];
      for (let j = ys[0]; j <= ys[1]; j++) for (let i = xs[0]; i <= xs[1]; i++) { p.tiles[j][i] = 0; if (p.occ[j][i] === 1) p.occ[j][i] = 2; }
      p.road(pts.map(([x, y]) => [x - 1, y - 1]), 3, M.dirt);
      gates.push({ q, ex, ey, ax, ay });
    }
    // vòng đường đất quanh khu dân cư (cắt các đường cổng), như lối mòn quanh sơn môn/thôn trong ảnh bản đồ cũ
    { const d = 22, x0 = zone.x0 - d, y0 = zone.y0 - d, x1 = zone.x1 + d, y1 = zone.y1 + d; p.road([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], 2, M.dirt); }
    if (t.id === 'lang_hoa_binh') {
      // Nối đúng con suối của mặt bằng lõi ra cả vành bãi; hai lối vòng có cầu thật.
      const rx = ox + 23;
      p.water(rx, 3, 4, oy - 1);
      p.water(rx, oy + 94, 4, H - oy - 97);
      p.bridge(rx, zone.y0 - 22, 4, 2);
      p.bridge(rx, zone.y1 + 22, 4, 2);
    }
    // bãi quái: lưới lệch, tránh khu dân cư và đường chính; cấp tăng theo khoảng cách từ khu dân cư
    const SP = f.kind === 'sect' ? 22 : f.kind === 'city' ? 20 : 18, groups = [], R = 14;
    const dist = (x, y) => Math.max(zone.x0 - x, x - zone.x1, zone.y0 - y, y - zone.y1, 0);
    for (let gy = 20; gy < H - 16; gy += SP) for (let gx = 20; gx < W - 16; gx += SP) {
      const x = gx + Math.floor((p.r() - 0.5) * 14), y = gy + Math.floor((p.r() - 0.5) * 14);
      if (dist(x, y) < R || nearRoad(p, x, y, 8) || x < 16 || y < 16 || x > W - 16 || y > H - 16) continue;
      groups.push({ x, y });
    }
    for (const g of groups) reserve(p, g.x, g.y, 5);
    const free = (x, y, w, h) => { for (let j = y - 2; j < y + h + 2; j++) for (let i = x - 2; i < x + w + 2; i++) if (!p.inb(i, j, 3) || p.occ[j][i] !== 0) return false; return true; };
    for (let n = 0, k = 0; n < Math.round(W * H / 4500) && k < 300; k++) {
      const w = 8 + Math.floor(p.r() * 14), h = 6 + Math.floor(p.r() * 10), x = 12 + Math.floor(p.r() * (W - 24 - w)), y = 12 + Math.floor(p.r() * (H - 24 - h));
      if (free(x, y, w, h)) { p.water(x, y, w, h); n++; }
    }
    p.forest(ok(theme === 'snow' ? FR.snow : pool.trees), 12, 0.6);
    const area = W * H, clump = (kinds, centers, per, rad) => { for (let c = 0; c < centers; c++) { const cx = 10 + Math.floor(p.r() * (W - 20)), cyy = 10 + Math.floor(p.r() * (H - 20)); for (let i = 0; i < per; i++) p.put(p.pick(kinds), cx + Math.floor((p.r() - 0.5) * 14), cyy + Math.floor((p.r() - 0.5) * 14), p.r() < 0.5); } };
    clump(pool.trees, Math.round(area / 420), 14, 7);
    p.scatter(pool.trees, Math.round(area * 0.012), 8, 8, W - 8, H - 8); p.scatter(pool.shrubs, Math.round(area * 0.012), 8, 8, W - 8, H - 8); p.scatter(pool.decor, Math.round(area * 0.006), 8, 8, W - 8, H - 8);
    for (const g of gates) p.portal(g.ex, g.ey, g.q.to, g.q.toX, g.q.toY, M.dirt);
    p.spawn = { x: t.spawn.x + ox, y: t.spawn.y + oy };
    // quái của bãi: chỉ loài mới của đúng loại nơi này. Thôn/thành: cấp tăng liên tục theo khoảng cách. Sơn môn: tám vành đồng tâm, mỗi vành một khu vực mười cấp
    const monsterField = f.kind === 'huyen' || f.kind === 'tran' ? 'thon' : f.kind; // trấn/huyện dùng cùng dải quái cấp thấp trong giai đoạn chưa quy hoạch lại
    const pop = Object.values(D.Monsters || {}).filter(m => m.field === monsterField), spawns = [], E0 = 30, span = MG - 18 - E0, ring = PL.rings(f, R), omit = f.seed % 4;
    for (const g of groups) {
      const d = dist(g.x, g.y); let sp;
      if (f.kind === 'sect') { const k = ring.index(d), band = pop.filter(m => m.band === k + 1), skip = band[omit], c = band.filter(m => m !== skip); sp = c.length ? c[Math.floor(rs() * c.length)].id : null; }
      else { const tt = Math.max(0, Math.min(1, (d - E0) / span + (rs() - 0.5) * 0.12)); sp = speciesFor(pop, f.lo + (f.hi - f.lo) * tt, rs); }
      if (sp) spawns.push({ monster: sp, x: g.x, y: g.y, count: f.kind === 'sect' ? 4 + Math.floor(rs() * 2) : 5 + Math.floor(rs() * 3) });
    }
    const extra = { safe: false, town: true, safeZone: zone, monsterSpawns: spawns, spawn: p.spawn, wildRing: MG };
    if (t.layout) extra.layout = t.layout;
    if (f.kind === 'sect') extra.areas = ring.areas;
    if (t.sectId) extra.sectId = t.sectId; if (t.req) extra.req = t.req;
    const m = p.finish(extra);
    // cổng đến từ nơi khác: đứng ở mép ngoài của cổng tương ứng, rồi đi đường vào khu dân cư
    for (const o of Object.values(Maps)) for (const q of o.portals) if (q.to === t.id && o !== m) {
      let bg = null, bd = 1e9; for (const g of gates) { const d = Math.abs(g.q.x - q.toX) + Math.abs(g.q.y - q.toY); if (d < bd) { bd = d; bg = g; } }
      if (bg) { q.toX = bg.ax; q.toY = bg.ay; }
    }
    return m;
  }
  // tám vành đồng tâm của bãi sơn môn: vành 0 từ rìa khu dân cư tới R+span, rồi mỗi vành rộng span; vành cuối kéo tới mép bản đồ
  PL.rings = function (f, R) {
    const A = D.SectAreas || [], E0 = 28, span = (f.margin - 14 - E0) / Math.max(1, A.length), areas = A.map((a, i) => Object.assign({}, a, { d0: i ? E0 + i * span : 1, d1: i === A.length - 1 ? 1e9 : E0 + (i + 1) * span }));
    return { areas, index: d => { for (let i = 0; i < areas.length; i++) if (d >= areas[i].d0 && d < areas[i].d1) return i; return -1; } };
  };
  PL.embed = embed;
  for (const f of PL.FIELDS) embed(f);
})();
