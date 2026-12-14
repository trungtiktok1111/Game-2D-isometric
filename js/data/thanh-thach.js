(function () {
  // Thanh Thạch Thôn 300×300 — làng đồng bằng Bắc bộ: làng gọn ở phía đông, lũy tre bao quanh, cổng làng là các khe hở lũy tre nơi đường đi qua.
  // Giữa làng: đình làng trên sân đá, ao làng; nhà tranh xếp dãy. Nam làng là cánh đồng lúa có chòi canh ruộng.
  // Tây làng là đường rừng uốn khúc nối các trảng (càng đi xa càng mạnh), cuối đường rẽ hai nhánh ra Bạch Hổ Thành (tây bắc) và Lục Thủy Cốc (tây nam).
  // Chỉ dùng hình đúng isometric 2:1, không lật nhà, không đá núi (đồng bằng). Cổng làng: cổng ngói tường đá ráp từ bộ mảnh thanh_thach_stone
  // (kit_tt_cong_x đứng ngang đường chạy theo trục x, kit_tt_cong_y theo trục y), dựng ở mỗi khe lũy tre nơi đường đi qua.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data, Maps = D.Maps;
  if (!K || !Maps.lang_hoa_binh) return;
  const M = PL.MAT, ok = K.ok, N = 300, ID = 'lang_hoa_binh', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'thon', theme: 'grass', seed: 7301, base: M.grass }), rs = PL.rngf(7301 + 7919);
  const SAFE = { x0: 172, y0: 116, x1: 244, y1: 186 }, CX = 207, CY = 150, AH = [CY - 1, CY + 1], AV = [CX - 1, CX + 1], PQ = { x0: 194, y0: 125, x1: 220, y1: 144 };
  const out = (x, y) => Math.max(SAFE.x0 - x, x - SAFE.x1, SAFE.y0 - y, y - SAFE.y1);
  // các trảng nối nhau trên đường rừng phía tây, rồi rẽ hai nhánh
  const BEADS = [[140, 106, 19], [104, 182, 21], [66, 110, 20], [34, 66, 17], [44, 218, 20]];
  const zoneOf = (x, y) => (out(x, y) <= 0 ? 'c' : y > SAFE.y1 + 8 && x > 128 ? 'B' : y < SAFE.y0 - 8 && x > 150 ? 'D' : 'A');
  const P = K.plan(N, zoneOf, 0), { fill, road, at } = P;
  const parts = [{ e: [CX, CY, 58, 54] }, { e: [200, 238, 76, 40] }, { e: [212, 70, 46, 26] }, { c: [CX + 36, CY, 288, CY, 16] }, { e: [268, 146, 26, 56] }];
  for (const [x, y, r] of BEADS) parts.push({ e: [x, y, r, r * 0.9] });
  for (const [a, b] of [[[SAFE.x0 - 4, CY], BEADS[0]], [BEADS[0], BEADS[1]], [BEADS[1], BEADS[2]], [BEADS[2], BEADS[3]], [BEADS[2], BEADS[4]], [BEADS[3], [12, 58]], [BEADS[4], [12, 228]]]) parts.push({ c: [a[0], a[1], b[0], b[1], 11] });
  K.shape(P, parts, { seed: 7301, amp: 6, q: 4 });
  // đường: trục làng đông–tây, ngõ bắc–nam, vành lối trong lũy tre, sân đình đá, ao làng
  road(SAFE.x0, AH[0], SAFE.x1, AH[1]); road(AV[0], SAFE.y0, AV[1], SAFE.y1);
  for (const v of [SAFE.x0, SAFE.x1 - 2]) road(v, SAFE.y0, v + 2, SAFE.y1); for (const v of [SAFE.y0, SAFE.y1 - 2]) road(SAFE.x0, v, SAFE.x1, v + 2);
  P.stone(PQ.x0, PQ.y0, PQ.x1, PQ.y1); fill(224, 158, 238, 172, 'w');
  // đường ra ngoài lũy: tây vào rừng (nối các trảng), đông về Đế Đô, nam ra đồng, bắc lên bãi lau
  const wpath = [[SAFE.x0, CY], [156, 132], ...BEADS.slice(0, 3).map(b => [b[0], b[1]])];
  K.path(P, wpath, 3, { wob: 6, seed: 41 }); K.path(P, [[66, 110], [34, 66], [12, 58]], 3, { wob: 5, seed: 42 }); K.path(P, [[66, 110], [58, 168], [44, 218], [12, 228]], 3, { wob: 5, seed: 43 });
  K.path(P, [[SAFE.x1, CY], [266, CY + 2], [289, CY]], 4, { wob: 3, seed: 44 }); K.path(P, [[266, CY], [272, 118], [266, 98]], 3, { wob: 3, seed: 47 }); K.path(P, [[266, CY], [270, 180], [262, 198]], 3, { wob: 3, seed: 48 });
  K.path(P, [[CX, SAFE.y1], [196, 214], [210, 250], [182, 270]], 3, { wob: 4, seed: 45 }); K.path(P, [[CX, SAFE.y0], [212, 88], [230, 62]], 3, { wob: 4, seed: 46 });
  // lũy tre: dải 3–5 ô quanh làng, chỉ hở nơi đường đi qua (cổng làng)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = out(x, y); if (d >= 2 && d <= 5 && 'ABD'.includes(P.C[y][x])) P.C[y][x] = 'T'; }
  // cổng làng: ở mỗi khe (đoạn đường cắt dải lũy gần trục nhất) lấp lũy tre, chừa lối thẳng 3 ô xuyên dải; cổng đứng giữa dải (cách khu an toàn 4 ô)
  const GATES = [];
  for (const [side, alongX] of [['W', true], ['E', true], ['N', false], ['S', false]]) {
    const sg = side === 'W' || side === 'N' ? -1 : 1, base = alongX ? (sg < 0 ? SAFE.x0 : SAFE.x1) : (sg < 0 ? SAFE.y0 : SAFE.y1), xy = (d, t) => (alongX ? [base + sg * d, t] : [t, base + sg * d]);
    const T0 = (alongX ? SAFE.y0 : SAFE.x0) - 1, T1 = (alongX ? SAFE.y1 : SAFE.x1) + 1, runs = []; let s0 = null;
    for (let t = T0; t <= T1 + 1; t++) { const [x, y] = xy(4, t), r = t <= T1 && P.C[y][x] === 'r'; if (r && s0 === null) s0 = t; if (!r && s0 !== null) { runs.push([s0, t - 1]); s0 = null; } }
    if (!runs.length) continue; const ax = alongX ? CY : CX, [a, b] = runs.sort((u, v) => Math.abs((u[0] + u[1]) / 2 - ax) - Math.abs((v[0] + v[1]) / 2 - ax))[0], mid = Math.round((a + b) / 2);
    for (let d = 2; d <= 5; d++) for (let t = mid - 8; t <= mid + 8; t++) { const [x, y] = xy(d, t); if (out(x, y) === d) P.C[y][x] = Math.abs(t - mid) <= 1 ? 'r' : 'T'; }
    for (let d = 6; d <= 9; d++) for (let t = mid - 1; t <= mid + 1; t++) { const [x, y] = xy(d, t); P.C[y][x] = 'r'; }
    const [gx, gy] = xy(4, mid); GATES.push([alongX ? 'kit_tt_cong_x' : 'kit_tt_cong_y', gx, gy]); }
  K.wild(P, { chars: 'AD', th: (x, y, c) => (c === 'D' ? 0.62 : x < SAFE.x0 - 10 ? 0.53 : 0.6), sc: 9, seed: 7301, trail: 0.03, tsc: 14, clear: 3 });
  K.rim(P, 3);
  K.paint(p, P); K.paintWild(p, P);
  for (const [k, x, y] of GATES) K.raw(p, k, x, y, { fp: 0 });
  // --- làng: nhà tranh xếp dãy, khách điếm quay ra trục làng, lò rèn cạnh ao, chợ một hàng sạp dọc ngõ nam
  const NT = ok(['m20_nha_tho_gom']);
  K.block(p, [SAFE.x0 + 3, SAFE.y0 + 3, PQ.x0 - 3, AH[0] - 1], 'R', { rows: [NT] });
  K.block(p, [SAFE.x0 + 3, AH[1] + 1, AV[0] - 9, SAFE.y1 - 3], 'R', { rows: [NT, ok(['m20_xuong_det', 'm20_nha_tho_gom']), NT] });
  K.block(p, [PQ.x1 + 3, SAFE.y0 + 3, SAFE.x1 - 3, AH[0] - 1], 'L', { rows: [ok(['m21_khach_diem'])] });
  K.block(p, [AV[1] + 3, AH[1] + 1, 221, SAFE.y1 - 3], 'R', { rows: [ok(['m20_lo_gom', 'm20_nha_tho_gom']), NT] });
  K.block(p, [222, 174, SAFE.x1 - 3, SAFE.y1 - 3], 'R', { rows: [NT] });
  const SK = ok(['m20_sap_tra_kho', 'm21_sap_tra', 'm20_sap_bat_dia', 'm21_sap_dau']);
  for (let y = AH[1] + 1; y <= SAFE.y1 - 3; y++) for (let x = AV[0] - 8; x < AV[0]; x++) { p.ground[y][x] = M.grass; p.occ[y][x] = 0; }
  K.stalls(p, SK, AV[0] - 1, AH[1] + 2, SAFE.y1 - 4);
  for (let y = AH[1] + 1; y <= SAFE.y1 - 3; y++) for (let x = AV[0] - 8; x < AV[0]; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2;
  // sân đình: đình giữa sân, đèn đá bốn góc, giếng
  K.spot(p, 'm21_dinh_nghi', CX - 1, PQ.y0 + 5);
  for (const [k, x, y] of [['m22_den_da', PQ.x0 + 1, PQ.y0 + 1], ['m22_den_da', PQ.x1 - 1, PQ.y0 + 1], ['m22_den_da', PQ.x0 + 1, PQ.y1 - 1], ['m22_den_da', PQ.x1 - 1, PQ.y1 - 1], ['kt1_gieng_da', PQ.x1 - 6, PQ.y1 - 6]]) K.spot(p, k, x, y);
  // ao làng: bèo, sen, liễu bờ ao
  for (let i = 0; i < 18; i++) K.raw(p, 'm23_luc_binh', 225 + Math.floor(rs() * 13), 159 + Math.floor(rs() * 13), { fp: 0 });
  p.npc('chuong_quay', AV[1] + 1, AH[1] + 6); p.npc('thuong_nhan', AV[1] + 1, AH[1] + 16); p.npc('tho_ren', AV[1] + 1, SAFE.y1 - 6); p.npc('ruong_chua_do', PQ.x0 + 4, PQ.y1 - 3);
  // --- cánh đồng lúa phía nam: thửa 7×5 ô có bờ đất, chòi canh ruộng, chuồng trâu ở rìa đồng
  const RICE = ok(['dq_khom_lua_chin'])[0], fields = [];
  if (RICE) for (let by = SAFE.y1 + 12; by < 290; by += 7) for (let bx = 124 + (by % 14 ? 0 : 5); bx < 286; bx += 9) { let inside = true;
    for (let j = by - 1; j <= by + 5 && inside; j++) for (let i = bx - 1; i <= bx + 7; i++) if (at(i, j) !== 'B' || p.occ[j][i] !== 0 || P.near(i, j, 2, c => c !== 'B')) { inside = false; break; }
    if (!inside || K.fbm(bx / 26, by / 26, 5) < 0.42) continue;
    for (let j = by; j < by + 5; j++) for (let i = bx; i < bx + 7; i++) p.put(RICE, i, j, (i + j) % 2 === 0);
    for (let i = bx - 1; i <= bx + 7; i++) for (const j of [by - 1, by + 5]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; }
    for (let j = by - 1; j <= by + 5; j++) for (const i of [bx - 1, bx + 7]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; } fields.push([bx, by]); }
  for (const [i, [bx, by]] of fields.entries()) if (i % 7 === 3) { const k = ok(i % 2 ? ['dq_choi_canh_ruong'] : ['dq_choi_canh_ruong', 'dq_chuong_trau'])[(i >> 1) % 2] || ok(['dq_choi_canh_ruong'])[0]; if (k) p.put(k, bx + 8, by + 6, false); }
  // --- cổng, bãi quái, cây
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(12, 58, 'phuong_tuong', 8, 144);
  p.portal(12, 228, 'huongthuy', back('huongthuy').toX ?? 8, back('huongthuy').toY ?? 6);
  p.portal(289, CY, 'duongchau', back('duongchau').toX ?? 6, back('duongchau').toY ?? 11);
  p.spawn = { x: PQ.x0 + 6, y: PQ.y1 + 3 };
  const reach = K.prune(p, P, p.spawn, SAFE);
  const spawns = K.packs(p, P, { safe: SAFE, reach, chars: 'ABDqr', sp: 11, clear: 3, gap: 12, rs, count: [5, 8] });
  const region = (x, y) => { if (y > SAFE.y1 + 8 && x > 128) return 'Cánh đồng nam'; if (y < SAFE.y0 - 8 && x > 150) return 'Bãi lau phía bắc'; if (x > SAFE.x1) return 'Đường về Đế Đô';
    const b = BEADS.map(([bx, by], i) => [Math.hypot(x - bx, y - by), i]).sort((u, v) => u[0] - v[0])[0][1]; return ['Trảng đầu rừng', 'Trảng cây đa', 'Trảng giữa rừng', 'Lối rừng tây bắc', 'Lối rừng tây nam'][b]; };
  const BAMBOO = ok(['dq_bui_tre', 'kt2_bui_truc', 'rt_bui_truc', 'm20_khom_truc', 'm22_khom_truc']), BIG = ok(['dq_cay_da', 'kt2_cay_moc_lan', 'm20_moc_huong', 'm22_bach_qua']), MUL = ok(['m20_cay_dau', 'm21_cay_dau_qua']);
  const REED = ok(['dq_cum_lau_say', 'm23_lau_say']), WILLOW = ok(['kt2_cay_lieu', 'm21_cay_lieu']);
  K.dress(p, P, (c, x, y) => { const d = out(x, y); return d >= 1 && d <= 6 ? BAMBOO : y < SAFE.y0 - 8 && x > 150 ? REED.concat(WILLOW) : y > SAFE.y1 + 8 && x > 128 ? MUL.concat(BAMBOO) : BIG.concat(BAMBOO, MUL); }, { edge: 0.85, core: 0.5 });
  K.scatter(p, P, 'ABD', 0.01, (x, y) => (y < SAFE.y0 ? REED.concat(ok(['m22_hoa_cuc'])) : ok(['dq_bo_co_hoa_dai', 'dq_bui_ma_non', 'm22_hoa_cuc'])));
  for (let x = 222; x <= 240; x++) for (const y of [156, 174]) if (rs() < 0.3 && p.occ[y] && p.occ[y][x] === 0 && p.ground[y][x] === M.grass) p.put(p.pick(WILLOW), x, y, rs() < 0.5);
  const m = p.finish({ safe: false, town: true, organic: true, safeZone: SAFE, monsterSpawns: spawns, spawn: p.spawn, plan: 'thanh-thach-20261215', layout: 'luy-tre',
    zones: K.named(spawns, region), plaza: PQ, pond: { x0: 224, y0: 158, x1: 238, y1: 172 } });
  K.retarget(m, { huongthuy: [17, 228], duongchau: [284, CY], phuong_tuong: [17, 58] });
  // cổng đi Bạch Hổ Thành phải có chiều về: thêm lối ra ở đầu đường phía tây Bạch Hổ Thành (cạnh lối đi Bắc Thảo Nguyên)
  const BH = Maps.phuong_tuong; if (BH && !BH.portals.some(q => q.to === ID) && BH.tiles[143] && BH.tiles[143][3] !== 3) BH.portals.push({ x: 3, y: 143, to: ID, toX: 17, toY: 58 });
})();
