(function () {
  // Thanh Khê Trấn 300×300 — trấn chợ chân núi Nga Mi, khí hậu ôn hòa. Bản đồ là một dải đất dài tây–đông, suối Thanh Khê chảy suốt chiều dài,
  // uốn khúc ngoài đồng và chảy thẳng qua trấn; trấn bám hai bờ suối: phố chợ lát đá bắc–nam qua cầu, dãy sạp một hàng nhìn ra phố, sân bến bờ bắc,
  // xóm nghề và ao sen bờ nam. Phía bắc là đồi chè, hai đầu dải là rừng tre, trúc, liễu với đường mòn; nhánh nam đưa về Đế Đô.
  // Ra Thanh Thành ở tây, Tịnh Liên Am ở đông, Đế Đô ở nam. Chỉ nhà mái ngói, tre trúc, chè, dâu, liễu; không đá núi, không cây vùng khác.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data, Maps = D.Maps;
  if (!K || !Maps.lang_truc_lam) return;
  const M = PL.MAT, ok = K.ok, N = 300, ID = 'lang_truc_lam', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'tran', theme: 'grass', seed: 7403, base: M.grass }), rs = PL.rngf(7403 + 7919);
  const SAFE = { x0: 100, y0: 122, x1: 212, y1: 180 }, ST = { x0: 146, x1: 149 }, PQ = { x0: 152, y0: 128, x1: 176, y1: 146 }, SY = [151, 154];
  const cy = x => (x < SAFE.x0 ? SY[0] + Math.round(10 * Math.sin((x - SAFE.x0) / 24)) : x > SAFE.x1 ? SY[0] + Math.round(10 * Math.sin((x - SAFE.x1) / 24)) : SY[0]);   // suối: thẳng qua trấn, uốn ngoài đồng
  const zoneOf = (x, y) => (x >= SAFE.x0 && x <= SAFE.x1 && y >= SAFE.y0 && y <= SAFE.y1 ? 'c' : y < 112 && x > 96 && x < 226 ? 'H' : 'A');
  const P = K.plan(N, zoneOf, 0), { fill, road } = P;
  K.shape(P, [{ c: [16, 150, 286, 146, 48] }, { e: [164, 92, 62, 36] }, { c: [124, 182, 118, 293, 20] }, { e: [62, 190, 30, 24] }, { e: [250, 112, 28, 24] }], { seed: 7403, amp: 9, q: 4 });
  for (let x = 0; x < N; x++) { const c = cy(x); for (let y = c; y <= c + 3; y++) if (P.C[y][x] !== '.') P.C[y][x] = 'w'; }
  fill(SAFE.x0, SY[0] - 4, SAFE.x1, SY[0] - 1, 'h'); fill(SAFE.x0, SY[1] + 1, SAFE.x1, SY[1] + 4, 'h');   // bờ đất hai bên suối trong trấn
  fill(188, 163, 201, 172, 'w');                                                                      // ao sen bờ nam
  for (const v of [SAFE.x0, SAFE.x1 - 2]) road(v, SAFE.y0, v + 2, SAFE.y1); for (const v of [SAFE.y0, SAFE.y1 - 2]) road(SAFE.x0, v, SAFE.x1, v + 2);   // vành trấn
  P.stone(ST.x0, SAFE.y0, ST.x1, SAFE.y1); P.stone(PQ.x0, PQ.y0, PQ.x1, PQ.y1);
  K.path(P, [[SAFE.x0, 124], [70, 128], [36, 136], [10, 136]], 4, { wob: 4, seed: 21 });                     // đường cái tây ra Thanh Thành
  K.path(P, [[SAFE.x1, 124], [240, 130], [266, 134], [290, 134]], 4, { wob: 4, seed: 22 });                // đường cái đông lên Tịnh Liên Am
  K.path(P, [[ST.x0 + 1, SAFE.y1], [132, 206], [120, 250], [118, 290]], 4, { wob: 5, seed: 23 });            // về Đế Đô
  K.path(P, [[ST.x0 + 1, SAFE.y0], [150, 96], [176, 66], [204, 60]], 3, { wob: 4, seed: 24 });               // lên đồi chè
  const cross = [[56, 126, 58, 196], [252, 128, 250, 186]];                                                 // hai lối đồng qua suối
  for (const [i, [a, b, c, d]] of cross.entries()) K.path(P, [[a, b], [c, d]], 3, { seed: 30 + i });
  K.wild(P, { chars: 'A', th: (x, y) => (y > 160 && x < 100 ? 0.5 : 0.56), sc: 12, seed: 7403, trail: 0.035, tsc: 18, clear: 3 });
  K.rim(P, 3);
  K.paint(p, P); K.paintWild(p, P);
  // --- cầu: phố chợ qua suối (cầu dọc theo y), hai lối đồng
  K.bridge(p, ST.x0, SY[0], ST.x1, SY[1], 'y');   // phố chợ đi bắc–nam qua suối chảy tây–đông
  for (const [a] of cross) { const c = Math.min(cy(a - 1), cy(a), cy(a + 1)), e = Math.max(cy(a - 1), cy(a), cy(a + 1)) + 3; K.bridge(p, a - 1, c, a + 1, e); }
  // --- dải sạp phía tây phố chợ, quầy nhìn ra phố
  const MK = ok(['m21_sap_tra', 'm21_sap_dau', 'm21_sap_do_ngot', 'm21_sap_long_den', 'm20_sap_bat_dia', 'm21_quan_mi', 'm20_sap_do_an']);
  const strip = (y0, y1, kinds) => { for (let y = y0; y <= y1; y++) for (let x = ST.x0 - 6; x <= ST.x0 - 1; x++) { p.ground[y][x] = M.grass; p.occ[y][x] = 0; } K.stalls(p, kinds, ST.x0 - 1, y0 + 1, y1 - 1); for (let y = y0; y <= y1; y++) for (let x = ST.x0 - 6; x <= ST.x0 - 1; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2; };
  strip(SAFE.y0 + 3, SY[0] - 5, MK); strip(SY[1] + 5, SAFE.y1 - 3, ok(['m20_sap_tra_kho', 'm21_sap_tra', 'm21_quan_mi', 'm21_sap_dau']));
  // --- bờ bắc: phố nhà tây phố chợ, khách điếm quay ra sân bến, xóm nghề đông sân
  K.block(p, [SAFE.x0 + 3, SAFE.y0 + 3, ST.x0 - 7, SY[0] - 5], 'R', { rows: [ok(['pc_01']), ok(['m22_nha_khach', 'pc_01'])] });
  K.spot(p, 'm21_khach_diem', PQ.x0 + 3, PQ.y0 + 1); K.spot(p, 'm21_khach_diem', PQ.x0 + 12, PQ.y0 + 1);
  K.block(p, [PQ.x1 + 2, SAFE.y0 + 3, SAFE.x1 - 3, SY[0] - 5], 'R', { rows: [ok(['m21_xuong_den']), ok(['m21_xuong_ep', 'm22_nha_khach'])], gap: 4 });
  for (const [k, x, y] of [['kt1_gieng_da', PQ.x1 - 4, PQ.y1 - 4], ['m22_den_da', PQ.x0 + 1, PQ.y1 - 1], ['m22_den_da', PQ.x1 - 1, PQ.y1 - 1]]) K.spot(p, k, x, y);
  // --- bờ nam: phố nhà, lò gốm (rèn), xưởng; ao sen có đình trà và chòi tre
  K.block(p, [SAFE.x0 + 3, SY[1] + 5, ST.x0 - 7, SAFE.y1 - 3], 'R', { rows: [ok(['m22_nha_khach']), ok(['pc_01', 'm22_nha_khach'])] });
  K.block(p, [ST.x1 + 3, SY[1] + 5, 184, SAFE.y1 - 3], 'R', { rows: [ok(['m20_lo_gom', 'm21_xuong_ep']), ok(['m21_xuong_den', 'm22_nha_khach'])], gap: 4 });
  for (let y = SY[1] + 5; y <= SAFE.y1 - 3; y++) for (let x = 186; x <= SAFE.x1 - 3; x++) if (P.C[y][x] === 'c' && p.occ[y][x] === 2) p.occ[y][x] = 0;
  K.spot(p, 'm21_dinh_nghi', 203, 166); K.spot(p, 'rt_choi_tre', 189, 174);
  for (let i = 0; i < 16; i++) K.raw(p, 'm23_luc_binh', 189 + Math.floor(rs() * 12), 164 + Math.floor(rs() * 8), { fp: 0 });
  p.npc('chuong_quay', ST.x0 + 1, SY[1] + 9); p.npc('thuong_nhan', ST.x0 + 1, PQ.y0 + 6); p.npc('tho_ren', ST.x1 + 2, SAFE.y1 - 6); p.npc('ruong_chua_do', PQ.x0 + 6, PQ.y1 - 3);
  // --- đồi chè phía bắc: nương 9×5 ô, chè trồng theo luống, bờ đất 1 ô
  const TEA = ok(['m20_hang_che'])[0];
  if (TEA) for (let by = 40; by < 110; by += 8) for (let bx = 96; bx < 226; bx += 12) { const x = bx + (by % 16 ? 5 : 0), y = by; let inside = true;
    for (let j = y - 1; j <= y + 5 && inside; j++) for (let i = x - 1; i <= x + 9; i++) if (P.at(i, j) !== 'H' || p.occ[j][i] !== 0 || P.near(i, j, 2, c => c === '.' || c === 'T')) { inside = false; break; }
    if (!inside) continue;
    for (let j = y; j < y + 5; j += 2) for (let i = x; i < x + 9; i++) p.put(TEA, i, j, false);
    for (let j = y + 1; j < y + 5; j += 2) for (let i = x; i < x + 9; i++) p.occ[j][i] = 2;
    for (let i = x - 1; i <= x + 9; i++) for (const j of [y - 1, y + 5]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; }
    for (let j = y - 1; j <= y + 5; j++) for (const i of [x - 1, x + 9]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; } }
  // --- cổng, bãi quái, cây
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(10, 136, 'thanhthanh', back('thanhthanh').toX ?? 8, back('thanhthanh').toY ?? 6);
  p.portal(118, 290, 'duongchau', back('duongchau').toX ?? 39, back('duongchau').toY ?? 6);
  p.portal(290, 134, 'son_mon_nga_mi', back('son_mon_nga_mi').toX ?? 305, back('son_mon_nga_mi').toY ?? 133);
  p.spawn = { x: PQ.x0 + 6, y: PQ.y1 - 6 };
  const reach = K.prune(p, P, p.spawn, SAFE), BAMBOO = ok(['dq_bui_tre', 'kt2_bui_truc', 'm20_khom_truc', 'm22_khom_truc', 'rt_bui_truc']), WILLOW = ok(['kt2_cay_lieu', 'm21_cay_lieu']), MUL = ok(['m20_cay_dau', 'm21_cay_dau_qua']), BIG = ok(['dq_cay_da', 'm20_moc_huong', 'kt2_cay_moc_lan']);
  const spawns = K.packs(p, P, { safe: SAFE, reach, chars: 'AHqr', sp: 11, clear: 3, gap: 12, rs, count: [5, 8] });
  const region = (x, y) => (y < 112 && x > 96 && x < 226 ? 'Đồi chè' : x < SAFE.x0 ? (y < 160 ? 'Rừng trúc tây' : 'Bãi liễu tây nam') : x > SAFE.x1 ? (y < 150 ? 'Rừng tre đông' : 'Bãi dâu đông nam') : y > SAFE.y1 ? 'Đường về Đế Đô' : 'Ven suối');
  K.dress(p, P, (c, x, y) => (Math.abs(y - cy(x)) < 9 ? WILLOW.concat(BAMBOO) : y > 170 ? MUL.concat(BAMBOO, BIG) : BAMBOO.concat(BIG)), { edge: 0.8, core: 0.4 });
  K.scatter(p, P, 'AH', 0.012, (x, y) => (y < 112 ? ok(['m22_hoa_cuc', 'dq_bo_co_hoa_dai']) : Math.abs(y - cy(x)) < 9 ? WILLOW : MUL.concat(ok(['dq_bo_co_hoa_dai']))));
  const m = p.finish({ safe: false, town: true, organic: true, safeZone: SAFE, monsterSpawns: spawns, spawn: p.spawn, plan: 'thanh-khe-20261215', layout: 'dai-suoi',
    zones: K.named(spawns, region), plaza: PQ, market: { x0: ST.x0, x1: ST.x1, y0: SAFE.y0 + 3, y1: SAFE.y1 - 3 } });
  K.retarget(m, { duongchau: [118, 285], thanhthanh: [15, 136], son_mon_nga_mi: [285, 134] });
})();
