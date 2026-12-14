(function () {
  // Lâm Giang Huyện 320×320 — phố huyện ven sông theo địa đồ Sơn Hà Xã Tắc: Đế Đô ở tây bắc, Đường Môn ở đông, Thương Lãng Thảo Nguyên ở bắc.
  // Bố cục (trục ô x = xuống-phải, y = xuống-trái): quảng trường đá giữa huyện, lưới phố bao quanh, sông 8 ô chạy dọc phía đông,
  // phố ven sông có hai bến ván và thuyền đậu, ba cầu gỗ sang Đầm Bình Giang. Chỉ dùng hình đúng isometric 2:1, không lật ảnh, không đá/núi.
  const G = globalThis.Game, PL = G.Places, M = PL.MAT, D = G.Data, Maps = D.Maps;
  if (!PL || !PL.Place || !Maps.lang_ngu_ben) return;
  const ok = a => a.filter(k => D.Props[k]), N = 320, ID = 'lang_ngu_ben', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'huyen', theme: 'grass', seed: 7402, base: M.grass }), rs = PL.rngf(7402 + 7919);
  const SAFE = { x0: 96, y0: 96, x1: 233, y1: 229 }, RX0 = 226, RX1 = 233, PQ = { x0: 140, y0: 140, x1: 184, y1: 184 }, PX = 162, PY = 162;
  // --- bản quy hoạch dạng lưới ký tự: . rừng mép, c đất trong huyện, r đường, h bến/sân đất, p quảng trường, w nước, A–I vùng săn
  const ZN = { A: 'Ruộng ven huyện', B: 'Bãi cỏ phía bắc', C: 'Vườn dâu phía nam', D: 'Rừng lau phía bắc', E: 'Rừng tre phía tây', F: 'Bãi liễu ven sông', G: 'Đầm Bình Giang', H: 'Bãi sen đông nam', I: 'Trảng cỏ phía nam' };
  const zoneOf = (x, y) => {
    if (x >= SAFE.x0 && x <= SAFE.x1 && y >= SAFE.y0 && y <= SAFE.y1) return 'c';
    if (x > RX1) return x <= 275 ? 'F' : y < 160 ? 'G' : 'H';
    const dx = Math.max(0, SAFE.x0 - x), dy = Math.max(0, SAFE.y0 - y, y - SAFE.y1), d = Math.max(dx, dy);
    if (dx > dy) return d <= 40 ? 'A' : 'E'; return y < SAFE.y0 ? (d <= 40 ? 'B' : 'D') : (d <= 40 ? 'C' : 'I');
  };
  const C = []; for (let y = 0; y < N; y++) { C.push([]); for (let x = 0; x < N; x++) C[y].push(Math.min(x, y, N - 1 - x, N - 1 - y) < 8 ? '.' : zoneOf(x, y)); }
  const fill = (x0, y0, x1, y1, ch, keep) => { for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) if (!keep || !keep.includes(C[y][x])) C[y][x] = ch; };
  // sông và bến đất dọc phố ven sông
  fill(RX0, 0, RX1, N - 1, 'w'); fill(223, SAFE.y0, 225, SAFE.y1, 'h');
  // đường: trục chính đông–tây (Đế Đô ↔ Đường Môn), trục bắc–nam (Thảo Nguyên ↔ bãi nam), vành phố, phố ven sông, đường vòng ra các bãi săn
  const road = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, 'r', ['w']);
  road(0, 160, N - 1, 164); road(160, 0, 164, 290);
  for (const y of [136, 185]) road(100, y, 222, y + 3); road(100, 100, 225, 103); road(100, 222, 225, 225);   // vành bắc và nam chạy tới bờ sông, sang cầu
  for (const x of [100, 136, 185]) road(x, 100, x + 3, 225); road(218, 100, 222, 225);
  road(234, 100, 280, 103); road(234, 222, 280, 225); road(278, 100, 280, 225);              // sau cầu bắc và cầu nam: đường vòng trong đầm
  road(46, 46, 222, 48); road(46, 46, 48, 279); road(46, 277, 222, 279); road(220, 46, 222, 100); road(220, 225, 222, 279);   // đường vòng ngoài
  fill(PQ.x0, PQ.y0, PQ.x1, PQ.y1, 'p');
  // ao đầm phía đông sông (nước chặn, có lau sậy và bèo quanh bờ)
  const ponds = [];   // rải ngẫu nhiên có kiểm: ao 7–12 × 6–10 ô, cách đường, mép rừng, nước khác ít nhất 4 ô
  for (let t = 0; t < 900 && ponds.length < 26; t++) {
    const w = 7 + Math.floor(rs() * 6), h = 6 + Math.floor(rs() * 5), x0 = 282 + Math.floor(rs() * (N - 290 - w)), y0 = 12 + Math.floor(rs() * (N - 24 - h));
    let clear = true; for (let y = y0 - 4; y <= y0 + h + 3 && clear; y++) for (let x = x0 - 4; x <= x0 + w + 3; x++) { const c = C[y] && C[y][x]; if (!c || c === 'r' || c === '.' || c === 'w') { clear = false; break; } }
    if (clear) { fill(x0, y0, x0 + w - 1, y0 + h - 1, 'w'); ponds.push([x0, y0, w, h]); }
  }
  const at = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? C[y][x] : '.');
  const near = (x, y, d, t) => { for (let j = y - d; j <= y + d; j++) for (let i = x - d; i <= x + d; i++) if (t(at(i, j))) return true; return false; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = C[y][x];
    if (c === 'r' || c === 'h') { p.ground[y][x] = M.dirt; p.occ[y][x] = 2; } else if (c === 'p') { p.ground[y][x] = M.stone; p.occ[y][x] = 2; }
    else if (c === 'w') { p.ground[y][x] = M.water; p.tiles[y][x] = 3; p.occ[y][x] = 3; } }
  // --- cầu: ở mỗi đường cắt sông, lối ván 2 ô giữa đường; ảnh cầu vòm gỗ tây bắc–đông nam phủ trọn bề ngang sông
  const BRIDGE = ok(['rt_cau_go_nw_se'])[0], bridges = [];
  for (let y = 0, run = null; y <= N; y++) { const okr = y < N && at(RX0 - 1, y) === 'r' && at(RX1 + 1, y) === 'r';
    if (okr && !run) run = [y, y]; else if (okr) run[1] = y; else if (run) { const yy = Math.round((run[0] + run[1]) / 2) - 1; p.bridge(RX0, yy, RX1 - RX0 + 1, 2);
      if (BRIDGE) p.props.push({ k: BRIDGE, x: Math.round((RX0 + RX1) / 2) - 1, y: yy + 1, fp: 2, flip: false, pass: true, ground: true, s: ((RX1 - RX0 + 4) * 32 + 20) / (D.Props[BRIDGE].w * PL.scaleOf(BRIDGE)) });
      bridges.push({ x0: RX0 - 3, y0: yy - 3, x1: RX1 + 3, y1: yy + 4 }); run = null; } }
  const raw = (k, x, y, o) => { if (D.Props[k]) p.props.push(Object.assign({ k, x, y, fp: Math.max(0, PL.fpOf(k)), flip: false }, o)); };
  // --- bến thuyền: cầu ván 3 ô nhô 4 ô ra sông, sàn bến ở đầu, thuyền đậu hai bên, hàng hóa trên bến đất
  for (const y of [118, 204]) { p.bridge(223, y, 7, 3); raw('m23_mat_ben_thap', 228, y + 1, { pass: true, ground: true }); raw('m17_thuyen_nho', 230, y - 3); raw('m23_do_go', 230, y + 4);
    raw('m17_hang_hoa', 223, y - 3, { fp: 0 }); raw('kt1_thung_va_bao_hang', 224, y + 4, { fp: 0 }); }
  // --- khối nhà: cả huyện quay chung hướng R (cửa nhìn xuống-phải, phía +x), riêng hai khối bắc quảng trường quay L nhìn ra quảng trường.
  // Nhà xếp dãy thẳng, cách nhau 2 ô, mỗi dãy một loại, cửa nhìn ra lối đất 3 ô; khối sát sông là phố nghề ven sông.
  const XS = [[104, 135], [140, 159], [165, 184], [189, 217]], YS = [[104, 135], [140, 159], [165, 184], [189, 221]], BLOCKS = [];
  for (const [y0, y1] of YS) for (const [x0, x1] of XS) if (!(x0 >= PQ.x0 && x1 <= PQ.x1 && y0 >= PQ.y0 && y1 <= PQ.y1)) BLOCKS.push([x0, y0, x1, y1]);
  const HOUSES = { R: ok(['m21_nha_dan', 'm20_nha_tho_gom']), L: ok(['m20_nha_phoi_gom']) };
  const ROLE = {   // chỉ số trong BLOCKS (từ bắc xuống nam, từ tây sang đông)
    1: { face: 'L', rows: [ok(['m21_khach_diem'])] }, 2: { face: 'L', rows: [ok(['m20_quan_com'])] },
    4: { rows: [ok(['pc_01', 'm21_nha_dan']), ok(['m21_nha_dan'])], stalls: ok(['m21_sap_tra', 'm20_sap_bat_dia']), sx: PQ.x0 + 2 },    // tạp hóa
    6: { rows: [ok(['m20_nha_tho_gom'])], stalls: ok(['m20_sap_tra_kho']), sx: PQ.x0 + 2 },                                              // quầy thuốc
    10: { rows: [ok(['m20_lo_gom', 'm21_nha_dan']), ok(['m21_nha_dan'])] },   // lò rèn: lò đứng đầu dãy sát quảng trường
    3: { rows: [ok(['m21_xuong_ep']), ok(['m21_nha_dan'])] }, 5: { rows: [ok(['m21_xuong_den']), ok(['m20_nha_tho_gom'])] }, 7: { rows: [ok(['m20_xuong_det']), ok(['m21_nha_dan'])] },
  };
  const spot = (k, x, y) => { const n = Math.max(1, PL.fpOf(k)); for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (p.occ[j][i] === 2) p.occ[j][i] = 0; const r = p.put(k, x, y, false); for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (p.occ[j][i] === 0) p.occ[j][i] = 2; return r ? n : 0; };
  BLOCKS.forEach(([x0, y0, x1, y1], bi) => {
    const role = ROLE[bi], want = (role && role.face) || 'R', alongX = want === 'L';
    const U0 = alongX ? x0 : y0, U1 = alongX ? x1 : y1, V0 = alongX ? y0 : x0, V1 = alongX ? y1 : x1, xy = (u, v) => alongX ? [u, v] : [v, u];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { p.ground[y][x] = M.grass; p.occ[y][x] = 0; }
    for (let v = V1, ri = 0; ; ri++) {
      const seq = role ? role.rows[Math.min(ri, role.rows.length - 1)] : [HOUSES[want][(bi + ri) % HOUSES[want].length]], kinds = []; let width = -2;
      for (let i = 0; ; i++) { const k = seq[Math.min(i, seq.length - 1)], fp = Math.max(1, PL.fpOf(k)); if (width + 2 + fp > U1 - U0 + 1) break; kinds.push(k); width += 2 + fp; }
      const fpMax = Math.max(...kinds.map(k => PL.fpOf(k))); if (!kinds.length || v - 2 - fpMax < V0) break;
      for (let u = U0; u <= U1; u++) for (const vv of [v - 2, v - 1, v]) { const [x, y] = xy(u, vv); p.ground[y][x] = M.dirt; p.occ[y][x] = 2; }
      let u = U0 + Math.floor((U1 - U0 + 1 - width) / 2);
      for (const k of kinds) { const fp = Math.max(1, PL.fpOf(k)), [x, y] = xy(u, v - 2 - fp); p.put(k, x, y, false); u += fp + 2; }
      v -= 4 + fpMax;
    }
    if (role && role.stalls) for (let y = y0 + 1, i = 0; y <= y1 - 1; i++) { const n = spot(role.stalls[i % role.stalls.length], role.sx, y); y += n ? n + 1 : 1; }   // quầy thẳng hàng mép quảng trường trước khối
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2;
  });
  // --- quảng trường: giếng, sư tử đá ở mặt bắc, đèn đá bốn góc, lư hương; NPC dịch vụ ở mép, không giữa sân
  for (const [k, x, y] of [['kt1_gieng_da', PX + 6, PY - 8], ['m22_su_tu_da', PX - 4, PQ.y0 + 1], ['m22_su_tu_da', PX + 4, PQ.y0 + 1], ['m22_den_da', PQ.x0 + 1, PQ.y0 + 1], ['m22_den_da', PQ.x1 - 1, PQ.y0 + 1], ['m22_den_da', PQ.x0 + 1, PQ.y1 - 1], ['m22_den_da', PQ.x1 - 1, PQ.y1 - 1]]) spot(k, x, y);
  p.npc('chuong_quay', PQ.x0 + 6, 150); p.npc('thuong_nhan', PQ.x0 + 6, 175); p.npc('tho_ren', 175, PQ.y1 - 5); p.npc('ruong_chua_do', PX - 8, PQ.y0 + 4);
  // --- vùng săn
  const ZONE = {
    A: { lv: [1, 2], trees: ok(['dq_bo_co_hoa_dai', 'dq_bui_ma_non']), dens: 0.004, paddy: ok(['dq_khom_lua_chin'])[0] },
    B: { lv: [2, 3], trees: ok(['dq_bo_co_hoa_dai', 'm22_hoa_cuc', 'dq_bui_ma_non', 'm20_cay_dau']), dens: 0.016 },
    C: { lv: [3, 4], trees: ok(['m20_cay_dau', 'm21_cay_dau_qua', 'kt2_cay_moc_lan', 'dq_bo_co_hoa_dai']), dens: 0.05 },
    D: { lv: [5, 6], trees: ok(['dq_cum_lau_say', 'm23_lau_say', 'kt2_cay_lieu', 'dq_cum_lau_say']), dens: 0.05 },
    E: { lv: [4, 5], trees: ok(['dq_bui_tre', 'kt2_bui_truc', 'rt_bui_truc', 'm20_khom_truc', 'm22_khom_truc']), dens: 0.06 },
    F: { lv: [4, 5], trees: ok(['m23_lieu_bo_song', 'kt2_cay_lieu', 'm23_lau_say']), dens: 0.02 },
    G: { lv: [7, 8], trees: ok(['m23_lau_say', 'dq_cum_lau_say', 'm23_lieu_bo_song']), dens: 0.02 },
    H: { lv: [8, 9], trees: ok(['m23_lau_say', 'm22_hoa_cuc', 'dq_bui_ma_non']), dens: 0.016 },
    I: { lv: [5, 6], trees: ok(['dq_bo_co_hoa_dai', 'm22_hoa_cuc', 'dq_cay_da', 'm20_moc_huong']), dens: 0.016 },
  };
  const plantable = (x, y) => p.inb(x, y, 2) && p.occ[y][x] === 0 && p.ground[y][x] === M.grass && !near(x, y, 2, c => c === 'r' || c === 'p' || c === 'h') && !near(x, y, 1, c => c === 'w')
    && !bridges.some(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
  // ruộng vùng A: cánh đồng 3×2 thửa 7×5 ô, bờ chung 1 ô; nhóm quái ở ngã tư lối giữa các cánh đồng
  const Z = ZONE.A, groups = [];
  if (Z.paddy) for (let by = 4; by < N - 9; by += 20) for (let bx = 4; bx < N - 9; bx += 32) {
    for (let py = 0; py < 2; py++) for (let px = 0; px < 3; px++) { const x = bx + px * 8, y = by + py * 6; let inside = true;
      for (let j = y - 1; j <= y + 5 && inside; j++) for (let i = x - 1; i <= x + 7; i++) { const bund = j === y - 1 || j === y + 5 || i === x - 1 || i === x + 7; if (at(i, j) !== 'A' || (bund ? p.occ[j][i] === 1 : p.occ[j][i] !== 0)) { inside = false; break; } }
      if (!inside) continue;
      for (let j = y; j < y + 5; j++) for (let i = x; i < x + 7; i++) p.put(Z.paddy, i, j, (i + j) % 2 === 0);
      for (let i = x - 1; i <= x + 7; i++) for (const j of [y - 1, y + 5]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; }
      for (let j = y - 1; j <= y + 5; j++) for (const i of [x - 1, x + 7]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; } }
    const gx = bx + 28, gy = by + 16; if (!near(gx, gy, 3, c => c !== 'A')) { for (let j = gy - 3; j <= gy + 3; j++) for (let i = gx - 3; i <= gx + 3; i++) if (p.occ[j][i] === 0) p.occ[j][i] = 2; groups.push({ x: gx, y: gy, z: 'A' }); }
  }
  const LAT = [];   // lưới bãi quái: 20 ô cho mọi vùng, thêm lưới dày 12 ô trong đầm (G, H) vì ao chiếm chỗ
  for (let gy = 14; gy < N - 10; gy += 20) for (let gx = 14; gx < N - 10; gx += 20) LAT.push([gx, gy]);
  for (let gy = 16; gy < N - 10; gy += 12) for (let gx = 284; gx < N - 10; gx += 12) LAT.push([gx, gy]);
  for (const [gx, gy] of LAT) {
    const z0 = at(gx, gy); if (!ZONE[z0] || z0 === 'A') continue;
    const r = z0 === 'G' || z0 === 'H' ? 3 : 5, bad = (x, y) => at(x, y) !== z0 || near(x, y, r, c => c === 'r' || c === 'w' || c === 'h' || c === 'p' || c === '.');   // trong đầm: bãi sát bờ ao hơn
    let hit = null; for (let d = 0; d <= 6 && !hit; d++) for (let j = -d; j <= d && !hit; j++) for (let i = -d; i <= d; i++) if (Math.max(Math.abs(i), Math.abs(j)) === d && !bad(gx + i, gy + j)) { hit = [gx + i, gy + j]; break; }
    if (!hit) continue; const [hx, hy] = hit; if (groups.some(g => Math.abs(g.x - hx) < 10 && Math.abs(g.y - hy) < 10)) continue;
    for (let j = hy - 5; j <= hy + 5; j++) for (let i = hx - 5; i <= hx + 5; i++) if (p.inb(i, j, 2) && p.occ[j][i] === 0) p.occ[j][i] = 2;
    groups.push({ x: hx, y: hy, z: z0 });
  }
  // bờ ao: lau sậy quanh ao, bèo trên mặt nước
  for (const [x0, y0, w, h] of ponds) { for (let i = 0; i < w * h / 10; i++) raw('m23_luc_binh', x0 + 1 + Math.floor(rs() * (w - 2)), y0 + 1 + Math.floor(rs() * (h - 2)), { fp: 0 });
    for (let x = x0 - 1; x <= x0 + w; x++) for (const y of [y0 - 2, y0 + h + 1]) if (rs() < 0.45 && plantable(x, y)) p.put(p.pick(ok(['m23_lau_say', 'dq_cum_lau_say'])), x, y, rs() < 0.5);
    for (let y = y0; y < y0 + h; y++) for (const x of [x0 - 2, x0 + w + 1]) if (rs() < 0.45 && plantable(x, y)) p.put(p.pick(ok(['m23_lau_say', 'dq_cum_lau_say'])), x, y, rs() < 0.5); }
  // cây theo vùng; rừng mép bản đồ dày; liễu lác đác ven sông trong huyện
  const VILLAGE = ok(['kt2_cay_lieu', 'm21_cay_dau_qua', 'm20_moc_huong']), BUF = ok(['dq_cay_da', 'kt2_cay_moc_lan', 'm22_bach_qua', 'm20_cay_dau', 'm21_cay_dau_qua', 'dq_bui_tre', 'kt2_bui_truc', 'kt2_cay_lieu']);
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
    const c = at(x, y), z = ZONE[c], d = Math.min(x, y, N - 1 - x, N - 1 - y), dens = d < 8 ? 0.55 : z ? z.dens : c === 'c' ? 0.012 : 0;
    if (!dens || p.r() >= dens || !plantable(x, y)) continue;
    p.put(p.pick(d < 8 ? BUF : z ? z.trees : VILLAGE), x, y, p.r() < 0.5);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.min(x, y, N - 1 - x, N - 1 - y) < 2) { p.tiles[y][x] = 3; if (p.occ[y][x] === 0) p.occ[y][x] = 1; }   // mép bản đồ chặn
  // --- ba lối ra ở đầu đường sát mép (không đặt nhà cổng: kho chưa có cổng đúng isometric 2:1)
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(3, PY, 'duongchau', back('duongchau').toX ?? 39, back('duongchau').toY ?? 43);
  p.portal(PX, 3, 'bacthaonguyen', back('bacthaonguyen').toX ?? 8, back('bacthaonguyen').toY ?? 6);
  p.portal(N - 4, PY, 'son_mon_duong_mon', back('son_mon_duong_mon').toX ?? 305, back('son_mon_duong_mon').toY ?? 145);
  p.spawn = { x: PX - 4, y: PY + 8 };
  // --- quái theo vùng, không sát ranh khu an toàn
  const gap = g => Math.max(SAFE.x0 - g.x, g.x - SAFE.x1, SAFE.y0 - g.y, g.y - SAFE.y1, 0);
  const pop = Object.values(D.Monsters || {}).filter(m => m.field === 'thon'), spawns = [];
  for (const g of groups) { if (gap(g) < 10) continue;
    const lv = ZONE[g.z].lv, L = lv[0] + (lv[1] - lv[0]) * rs(), c = pop.slice().sort((a, b) => Math.abs(a.level - L) - Math.abs(b.level - L)).slice(0, 2), sp = c.length ? c[rs() < 0.65 ? 0 : c.length - 1].id : null;
    if (sp) spawns.push({ monster: sp, x: g.x, y: g.y, count: 5 + Math.floor(rs() * 3) }); }
  const zbox = {}; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = C[y][x]; if (!ZONE[c]) continue; const b = zbox[c] || (zbox[c] = { x0: N, y0: N, x1: 0, y1: 0 }); b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }
  const m = p.finish({ safe: false, town: true, safeZone: SAFE, monsterSpawns: spawns, spawn: p.spawn, wildRing: 96, plan: 'lam-giang-20261214',
    zones: Object.keys(ZONE).map(k => Object.assign({ name: ZN[k], lv: ZONE[k].lv }, zbox[k] || {})), plaza: PQ });
  const arrive = { duongchau: [8, PY], bacthaonguyen: [PX, 8], son_mon_duong_mon: [N - 8, PY] };
  for (const o of Object.values(Maps)) if (o !== m) for (const q of o.portals) if (q.to === ID && arrive[o.id]) { q.toX = arrive[o.id][0]; q.toY = arrive[o.id][1]; }
})();
