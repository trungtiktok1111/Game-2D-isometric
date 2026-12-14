(function () {
  // Thanh Thạch Thôn 320×320 dựng đúng theo bản quy hoạch đã duyệt (G.Data.ThanhThachPlan, chiếu từ ảnh quy hoạch về lưới ô).
  // Mọi cạnh (đường, sân khối nhà, ruộng, quảng trường, suối) song song với hai đường chéo của bản đồ hình thoi = hai trục ô của game.
  // Chỉ dùng hình góc nhìn isometric. Cây chỉ mọc trên đất cỏ, không sát đường/nước. Cầu là cầu vòm gỗ thật bắc qua suối.
  const G = globalThis.Game, PL = G.Places, M = PL.MAT, D = G.Data, Maps = D.Maps, PLAN = D.ThanhThachPlan;
  if (!PL || !PL.Place || !PLAN || !Maps.lang_hoa_binh) return;
  const ok = a => a.filter(k => D.Props[k]);
  const N = PLAN.n, ID = 'lang_hoa_binh', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'thon', theme: 'grass', seed: 7301, base: M.grass });
  const rs = PL.rngf(7301 + 7919);
  // --- giải mã bản quy hoạch
  const C = PLAN.rows.map(r => { let s = ''; r.replace(/(\D)(\d*)/g, (_, ch, n) => { s += ch.repeat(n ? +n : 1); return ''; }); return s; });
  // suối giữ đúng bề ngang chuẩn (đoạn phổ biến nhất): bản vẽ có hình cây cầu ở chỗ giao nên ảnh tách màu nhận nhầm thành nước phình ra.
  // Ô nước thừa trả lại cho bờ (đường hoặc đất bên ngoài) để hai đầu cầu chạm đất.
  { const cnt = {}; for (const r of C) { const a = r.indexOf('w', N >> 1), b = r.lastIndexOf('w'); if (a >= 0) cnt[a + ',' + b] = (cnt[a + ',' + b] || 0) + 1; }
    const [W0, W1] = Object.keys(cnt).sort((u, v) => cnt[v] - cnt[u])[0].split(',').map(Number);
    for (let y = 0; y < N; y++) { const r = C[y].split(''); let fix = false;
      for (let x = N >> 1; x < N; x++) if (r[x] === 'w' && (x < W0 || x > W1)) { const dir = x < W0 ? -1 : 1; let i = x; while (r[i] === 'w' && i > 0 && i < N - 1) i += dir; r[x] = r[i] === 'w' ? 'c' : r[i]; fix = true; }
      if (fix) C[y] = r.join(''); } }
  const at = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? C[y][x] : '.');
  const near = (x, y, d, test) => { for (let j = y - d; j <= y + d; j++) for (let i = x - d; i <= x + d; i++) if (test(at(i, j))) return true; return false; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = C[y][x];
    if (c === 'r' || c === 'h') { p.ground[y][x] = M.dirt; p.occ[y][x] = 2; }
    else if (c === 'p') { p.ground[y][x] = M.stone; p.occ[y][x] = 2; }
    else if (c === 'w') { p.ground[y][x] = M.water; p.tiles[y][x] = 3; p.occ[y][x] = 3; }
    else if (c === 'H') p.ground[y][x] = M.dirt;                         // Bãi đất đông nam: nền đất
  }
  // --- cầu: chỗ đường hai bờ suối gặp nhau. Lối đi trên cầu 2 ô ở giữa con đường; ảnh cầu vòm gỗ (hướng tây bắc–đông nam) phóng dài trọn bề ngang suối
  // suối uốn khúc: bề ngang nước tính riêng từng hàng (đoạn nước dài nhất ở nửa đông bản đồ)
  const span = y => { let best = null; for (let x = N >> 1, a = -1; x <= N; x++) { const w = x < N && C[y][x] === 'w'; if (w && a < 0) a = x; else if (!w && a >= 0) { if (!best || x - a > best[1] - best[0] + 1) best = [a, x - 1]; a = -1; } } return best; };
  const crossings = []; for (let y = 0, run = null; y <= N; y++) { const s = y < N && span(y), ok2 = s && at(s[0] - 1, y) === 'r' && at(s[1] + 1, y) === 'r'; if (ok2 && !run) run = [y, y]; else if (ok2) run[1] = y; else if (run) { crossings.push(run); run = null; } }
  const BRIDGE = ok(['rt_cau_go_nw_se'])[0], bridges = [];
  for (const [ya, yb] of crossings) {
    const y = Math.round((ya + yb) / 2) - 1, s0 = span(y), s1 = span(y + 1), SX0 = Math.min(s0[0], s1[0]), SX1 = Math.max(s0[1], s1[1]);
    for (let j = y; j < y + 2; j++) for (let i = SX0; i <= SX1; i++) { p.ground[j][i] = M.plank; p.tiles[j][i] = 4; p.occ[j][i] = 2; }
    if (BRIDGE) { const len = SX1 - SX0 + 3; p.props.push({ k: BRIDGE, x: Math.round((SX0 + SX1) / 2) - 1, y: y + 1, fp: 2, flip: false, pass: true, ground: true, s: (len * 32 + 20) / (D.Props[BRIDGE].w * PL.scaleOf(BRIDGE)) }); }
    bridges.push({ x0: SX0 - 3, y0: y - 3, x1: SX1 + 3, y1: y + 4 });
  }
  // --- khối nhà: chỉ dùng hình đã đo đúng isometric 2:1, KHÔNG lật ảnh (lật làm ngược ánh sáng, sai chuẩn). Ảnh chỉ có hai mặt nhìn thấy nên cửa quay về +y (L) hoặc +x (R).
  // Nhà đúng góc có cửa R nhiều hơn hẳn nên cả làng quay chung hướng R (lối làng xưa, nhà quay một hướng); riêng khối khách điếm bắc quảng trường quay L, cửa nhìn ra quảng trường.
  // Nhà xếp dãy thẳng, cách nhau 2 ô, mỗi dãy một loại nhà, cửa nhìn ra lối đất rộng 3 ô, sau lưng chừa 1 ô sân.
  const PX = 160, PY = 163;
  const DOOR = { m21_nha_dan: 'R', m20_nha_tho_gom: 'R', pc_01: 'R', m22_nha_khach: 'R', m21_xuong_den: 'R', m20_xuong_det: 'R', m21_xuong_ep: 'R', m20_lo_gom: 'R', m21_khach_diem: 'L', m20_quan_com: 'L', m20_nha_phoi_gom: 'L' };
  const HOUSES = { R: ok(['m21_nha_dan', 'm20_nha_tho_gom']), L: ok(['m20_nha_phoi_gom']) };
  const ROLE = {   // chỉ số khối trong PLAN.blocks; mỗi dãy là chuỗi nhà, phần còn lại của dãy lặp nhà cuối
    1: { name: 'khách điếm', face: 'L', rows: [ok(['m21_khach_diem']), ok(['m20_quan_com'])] },
    4: { name: 'Tạp hóa', rows: [ok(['pc_01', 'm21_nha_dan']), ok(['m21_xuong_den'])], stalls: ok(['m21_sap_tra', 'm20_sap_bat_dia', 'kt1_thung_va_bao_hang']) },
    7: { name: 'Quầy thuốc', rows: [ok(['m20_nha_tho_gom'])], stalls: ok(['m20_sap_tra_kho', 'm19_khung_phoi_thao_duoc', 'm19_luong_sam', 'm20_sap_tra_kho']) },
    8: { name: 'Lò rèn', rows: [ok(['m20_lo_gom', 'm21_nha_dan']), ok(['m21_nha_dan'])], stalls: ok(['tl_de_ren', 'm18_dung_cu_ren', 'm18_thung_quang', 'kt1_thung_va_bao_hang']) },
  };
  PLAN.blocks.forEach(([x0, y0, x1, y1], bi) => {
    const role = ROLE[bi], want = (role && role.face) || 'R', alongX = want === 'L';
    const U0 = alongX ? x0 : y0, U1 = alongX ? x1 : y1, V0 = alongX ? y0 : x0, V1 = alongX ? y1 : x1, xy = (u, v) => alongX ? [u, v] : [v, u];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { p.ground[y][x] = M.grass; p.occ[y][x] = 0; }
    for (let v = V1, ri = 0; ; ri++) {
      const seq = role ? role.rows[Math.min(ri, role.rows.length - 1)] : [HOUSES[want][(bi + ri) % HOUSES[want].length]];
      const kinds = []; let width = -2;
      for (let i = 0; ; i++) { const k = seq[Math.min(i, seq.length - 1)], fp = Math.max(1, PL.fpOf(k)); if (width + 2 + fp > U1 - U0 + 1) break; kinds.push(k); width += 2 + fp; }
      const fpMax = Math.max(...kinds.map(k => PL.fpOf(k))); if (!kinds.length || v - 2 - fpMax < V0) break;
      for (let u = U0; u <= U1; u++) for (const vv of [v - 2, v - 1, v]) { const [x, y] = xy(u, vv); p.ground[y][x] = M.dirt; p.occ[y][x] = 2; }   // lối trước cửa
      let u = U0 + Math.floor((U1 - U0 + 1 - width) / 2);
      for (const k of kinds) { const fp = Math.max(1, PL.fpOf(k)), [x, y] = xy(u, v - 2 - fp); p.put(k, x, y, false); u += fp + 2; }
      v -= 4 + fpMax;   // lối 3 ô + 1 ô sân sau
    }
    if (role && role.stalls) {   // quầy bày hàng thẳng hàng dọc mép khối phía quảng trường, cùng hướng với khối
      const west = x1 < 136, east = x0 > 184, south = y0 > 187;
      let i = 0;
      if (west || east) { const x = west ? x1 + 2 : x0 - 3; for (let y = y0; y <= y1 - 1 && i < 8; ) { const k = role.stalls[i++ % role.stalls.length], fp = Math.max(1, PL.fpOf(k)); if (p.put(k, x, y, false)) y += fp + 1; else y++; } }
      else if (south) { const y = y0 - 3; for (let x = x0; x <= x1 - 1 && i < 8; ) { const k = role.stalls[i++ % role.stalls.length], fp = Math.max(1, PL.fpOf(k)); if (p.put(k, x, y, false)) x += fp + 1; else x++; } }
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2;   // sân trống còn lại: không mọc cây
  });
  // --- quảng trường: giếng đá giữa sân, sư tử đá và đèn đá ở các góc (đều là hình isometric); không trồng cây trên nền đá
  const QX0 = 136, QY0 = 139, QX1 = 184, QY1 = 187;
  const free = (x, y, n) => { for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) p.occ[j][i] = 0; };
  for (const [k, x, y] of [['kt1_gieng_da', PX + 4, PY - 6], ['m22_su_tu_da', PX - 3, QY0 + 1], ['m22_su_tu_da', PX + 3, QY0 + 1], ['m22_den_da', QX0 + 1, QY0 + 1], ['m22_den_da', QX1 - 1, QY0 + 1], ['m22_den_da', QX0 + 1, QY1 - 1], ['m22_den_da', QX1 - 1, QY1 - 1], ['vs_lu_huong', PX, PY - 2]]) {
    if (!D.Props[k]) continue; const n = Math.max(1, PL.fpOf(k)); free(x, y, n); p.put(k, x, y, p.faceTo(k, x, y, PX, PY));
    for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (p.occ[j][i] === 0) p.occ[j][i] = 2;
  }
  // --- NPC đứng ở rìa quảng trường trước cửa dịch vụ
  const B = PLAN.blocks;
  p.npc('chuong_quay', QX0 + 2, Math.round((B[4][1] + B[4][3]) / 2)); p.npc('tho_ren', Math.round((B[8][0] + B[8][2]) / 2), QY1 - 1);
  p.npc('thuong_nhan', QX1 - 1, Math.min(QY1 - 2, Math.round((B[7][1] + B[7][3]) / 2))); p.npc('ruong_chua_do', PX - 6, QY0 + 3);
  // --- ba lối ra ở đầu đường, sát mép bản đồ
  const gateRows = side => { const out = []; for (let y = 0, run = null; y <= N; y++) { const okr = y < N && (side === 'W' ? [0, 1, 2, 3, 4, 5, 6, 7].some(i => at(i, y) === 'r') : [N - 1, N - 2, N - 3, N - 4].some(i => at(i, y) === 'r')); if (okr && !run) run = [y, y]; else if (okr) run[1] = y; else if (run) { out.push(Math.round((run[0] + run[1]) / 2)); run = null; } } return out; };
  const W = gateRows('W'), E = gateRows('E');
  for (const y of W) for (let x = 0; x < 9; x++) for (let j = y - 2; j <= y + 2; j++) { p.ground[j][x] = M.dirt; p.occ[j][x] = 2; }
  for (const y of E) for (let x = N - 9; x < N; x++) for (let j = y - 2; j <= y + 2; j++) { p.ground[j][x] = M.dirt; p.occ[j][x] = 2; }
  // --- tám vùng săn
  const ZONE = {
    A: { lv: [1, 2], trees: ok(['dq_bo_co_hoa_dai', 'dq_bui_ma_non', 'm20_cay_dau', 'dq_cay_da', 'm22_hoa_cuc']), dens: 0.02 },
    B: { lv: [2, 3], trees: ok(['dq_bo_co_hoa_dai', 'dq_bui_ma_non']), dens: 0.004, paddy: ok(['dq_khom_lua_chin'])[0] },
    C: { lv: [3, 4], trees: ok(['dq_cay_da', 'kt2_cay_moc_lan', 'm22_bach_qua', 'm20_cay_dau', 'm21_cay_dau_qua', 'dq_bui_tre', 'kt2_bui_truc', 'm20_moc_huong']), dens: 0.07 },
    D: { lv: [4, 5], trees: ok(['dq_cum_lau_say', 'm23_lau_say', 'rt_bui_truc', 'kt2_bui_truc', 'm20_khom_truc', 'm22_khom_truc', 'dq_cum_lau_say']), dens: 0.06 },
    E: { lv: [5, 6], trees: ok(['dq_bo_co_hoa_dai', 'm22_hoa_cuc', 'dq_bui_ma_non', 'm20_cay_dau']), dens: 0.014 },
    F: { lv: [6, 7], trees: ok(['dq_bo_co_hoa_dai', 'm22_hoa_cuc', 'm17_cum_hoa_duong', 'dq_bui_ma_non']), dens: 0.018 },
    G: { lv: [7, 8], trees: ok(['m23_lieu_bo_song', 'kt2_cay_lieu', 'm23_lau_say', 'dq_cum_lau_say', 'dq_bo_co_hoa_dai']), dens: 0.022 },
    H: { lv: [8, 9], trees: ok(['dq_bui_ma_non', 'm22_hoa_cuc', 'm21_cay_dau_qua', 'dq_bo_co_hoa_dai']), dens: 0.016 },
  };
  // trồng được: nền cỏ/đất tự nhiên của vùng, cách đường 2 ô, cách nước 3 ô, ngoài sân nhà/quảng trường/cầu
  const plantable = (x, y) => p.inb(x, y, 2) && p.occ[y][x] === 0 && !near(x, y, 2, c => c === 'r' || c === 'p' || c === 'h') && !near(x, y, 3, c => c === 'w')
    && !bridges.some(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
  // ruộng lúa vùng B: mỗi cánh đồng 3×2 thửa 7×5 ô có bờ 1 ô; giữa các cánh đồng chừa lối cỏ rộng để đi và đánh quái
  const Z2 = ZONE.B, FX = 32, FY = 20, groups = [];
  if (Z2.paddy) for (let by = 4; by < N - 9; by += FY) for (let bx = 4; bx < N - 9; bx += FX) {
    for (let py = 0; py < 2; py++) for (let px = 0; px < 3; px++) {
      const x = bx + px * 8, y = by + py * 6;
      let inside = true; for (let j = y - 1; j <= y + 5 && inside; j++) for (let i = x - 1; i <= x + 7; i++) { const bund = j === y - 1 || j === y + 5 || i === x - 1 || i === x + 7; if (at(i, j) !== 'B' || (bund ? p.occ[j][i] === 1 : p.occ[j][i] !== 0)) { inside = false; break; } }
      if (!inside) continue;   // bờ chung giữa hai thửa liền nhau
      for (let j = y; j < y + 5; j++) for (let i = x; i < x + 7; i++) p.put(Z2.paddy, i, j, (i + j) % 2 === 0);
      for (let i = x - 1; i <= x + 7; i++) { p.ground[y - 1][i] = M.dirt; p.ground[y + 5][i] = M.dirt; p.occ[y - 1][i] = 2; p.occ[y + 5][i] = 2; }
      for (let j = y - 1; j <= y + 5; j++) { p.ground[j][x - 1] = M.dirt; p.ground[j][x + 7] = M.dirt; p.occ[j][x - 1] = 2; p.occ[j][x + 7] = 2; }
    }
    const gx = bx + 28, gy = by + 16;   // ngã tư lối giữa bốn cánh đồng
    if (!near(gx, gy, 3, c => c !== 'B')) { for (let j = gy - 3; j <= gy + 3; j++) for (let i = gx - 3; i <= gx + 3; i++) if (p.occ[j][i] === 0) p.occ[j][i] = 2; groups.push({ x: gx, y: gy, z: 'B' }); }
  }
  // đám quái các vùng khác: lưới đều, có sân trống bán kính 5
  for (let gy = 14; gy < N - 10; gy += 20) for (let gx = 14; gx < N - 10; gx += 20) {
    const z = at(gx, gy); if (!ZONE[z] || z === 'B') continue;
    if (near(gx, gy, 6, c => c !== z) && !near(gx, gy, 3, c => c === z)) continue;
    if (near(gx, gy, 5, c => c === 'r' || c === 'w' || c === 'h' || c === 'p')) continue;
    for (let j = gy - 5; j <= gy + 5; j++) for (let i = gx - 5; i <= gx + 5; i++) if (p.inb(i, j, 2) && p.occ[j][i] === 0) p.occ[j][i] = 2;
    groups.push({ x: gx, y: gy, z });
  }
  // cây, bụi, đá theo vùng; rừng đệm (.) dày; khu làng (c) lác đác cây bóng mát
  const VILLAGE = ok(['dq_cay_da', 'kt2_cay_lieu', 'm21_cay_dau_qua', 'm20_moc_huong']), BUF = ok(['dq_cay_da', 'kt2_cay_moc_lan', 'm22_bach_qua', 'm20_cay_dau', 'm21_cay_dau_qua', 'dq_bui_tre', 'kt2_bui_truc']);   // đồng bằng: không đá, vách, tùng núi
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
    const c = at(x, y), z = ZONE[c], d = Math.min(x, y, N - 1 - x, N - 1 - y);
    const dens = d < 8 ? 0.55 : z ? z.dens : c === '.' ? 0.08 : c === 'c' ? 0.012 : 0;
    if (!dens || p.r() >= dens || !plantable(x, y)) continue;
    const kinds = d < 8 ? BUF : z ? z.trees : c === '.' ? BUF : VILLAGE;
    p.put(p.pick(kinds), x, y, p.r() < 0.5);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.min(x, y, N - 1 - x, N - 1 - y) < 2) { p.tiles[y][x] = 3; if (p.occ[y][x] === 0) p.occ[y][x] = 1; }   // mép bản đồ chặn (không có cây mọc ra ngoài)
  // --- cổng: 01 Bạch Hổ Thành (tây bắc), 02 Đồng Thanh Điền chưa có bản đồ → tạm nối Lục Thủy Cốc, 03 Sơn Hà Đế Đô (đông)
  const back = old.portals.find(q => q.to === 'huongthuy') || {}, cap = old.portals.find(q => q.to === 'duongchau') || {};
  const g01 = W[0], g02 = W[1] ?? W[0], g03 = E[0];
  // không đặt nhà cổng: kho chưa có hình cổng nào đúng isometric 2:1 (mép chân dốc 0.1–0.28); lối ra là đầu đường chạy tới mép bản đồ
  p.portal(3, g01, 'phuong_tuong', 8, 144);
  p.portal(3, g02, 'huongthuy', back.toX ?? 8, back.toY ?? 6);
  p.portal(N - 4, g03, 'duongchau', cap.toX ?? 6, cap.toY ?? 11);
  p.spawn = { x: PX - 4, y: PY + 6 };
  // --- quái theo vùng
  const SAFE = { x0: 96, y0: 100, x1: 226, y1: 224 }, gap = g => Math.hypot(Math.max(0, SAFE.x0 - g.x, g.x - SAFE.x1), Math.max(0, SAFE.y0 - g.y, g.y - SAFE.y1));
  const pop = Object.values(D.Monsters || {}).filter(m => m.field === 'thon'), spawns = [];
  for (const g of groups) {
    if (gap(g) < 10) continue;   // không sinh quái sát ranh khu an toàn
    const lv = ZONE[g.z].lv, L = lv[0] + (lv[1] - lv[0]) * rs(), c = pop.slice().sort((a, b) => Math.abs(a.level - L) - Math.abs(b.level - L)).slice(0, 2), sp = c.length ? c[rs() < 0.65 ? 0 : c.length - 1].id : null;
    if (sp) spawns.push({ monster: sp, x: g.x, y: g.y, count: 5 + Math.floor(rs() * 3) });
  }
  const zbox = {}; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = C[y][x]; if (!ZONE[c]) continue; const b = zbox[c] || (zbox[c] = { x0: N, y0: N, x1: 0, y1: 0 }); b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }
  const m = p.finish({ safe: false, town: true, safeZone: SAFE, monsterSpawns: spawns, spawn: p.spawn, wildRing: 96, plan: 'thanh-thach-20261214',
    zones: Object.keys(ZONE).map(k => Object.assign({ name: PLAN.zones[k], lv: ZONE[k].lv }, zbox[k] || {})), plaza: { x0: QX0, y0: QY0, x1: QX1, y1: QY1 } });
  const arrive = { huongthuy: [8, g02], duongchau: [N - 8, g03], phuong_tuong: [8, g01] };
  for (const o of Object.values(Maps)) if (o !== m) for (const q of o.portals) if (q.to === ID && arrive[o.id]) { q.toX = arrive[o.id][0]; q.toY = arrive[o.id][1]; }
  // cổng 01 đi Bạch Hổ Thành phải có chiều về: thêm lối ra ở đầu đường phía tây Bạch Hổ Thành (cạnh lối đi Bắc Thảo Nguyên)
  const BH = Maps.phuong_tuong; if (BH && !BH.portals.some(q => q.to === ID) && BH.tiles[143] && BH.tiles[143][3] !== 3) BH.portals.push({ x: 3, y: 143, to: ID, toX: 8, toY: g01 });
})();
