(function () {
  // Lâm Giang Huyện 300×300 — huyện ven sông theo địa đồ Sơn Hà Xã Tắc: Đế Đô ở tây, Thương Lãng Thảo Nguyên ở bắc, Đường Môn ở đông.
  // Bố cục "khúc sông": sông Lâm Giang uốn hình chữ C bọc huyện ở bắc, đông, nam; cổ đất mở về tây (rừng tre, đường về Đế Đô).
  // Ba cầu gỗ qua sông: bắc lên bãi lau, đông sang Đầm Bình Giang (nhiều cồn, nối bằng đường ván), nam xuống đồng ven sông.
  // Chỉ dùng hình đúng isometric 2:1, không lật nhà, không đá núi (đồng bằng ven sông).
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data, Maps = D.Maps;
  if (!K || !Maps.lang_ngu_ben) return;
  const M = PL.MAT, ok = K.ok, N = 300, ID = 'lang_ngu_ben', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'huyen', theme: 'grass', seed: 7402, base: M.grass }), rs = PL.rngf(7402 + 7919);
  const SAFE = { x0: 96, y0: 108, x1: 188, y1: 204 }, CX = 142, CY = 156, AH = [CY - 1, CY + 2], AV = [CX - 1, CX + 2], PQ = { x0: 128, y0: 142, x1: 156, y1: 170 };
  const MX = 238;   // bờ tây Đầm Bình Giang
  const zoneOf = (x, y) => (x >= SAFE.x0 && x <= SAFE.x1 && y >= SAFE.y0 && y <= SAFE.y1 ? 'c' : x >= MX ? 'G' : y < 96 && x > 70 ? 'B' : y > 216 && x > 70 ? 'D' : x < SAFE.x0 ? 'A' : 'E');
  const P = K.plan(N, zoneOf, 0), { fill, road, at } = P;
  K.shape(P, [{ e: [148, 156, 104, 100] }, { e: [44, 150, 40, 74] }, { e: [160, 42, 74, 30] }, { e: [150, 266, 78, 26] }, { e: [262, 156, 32, 98] }], { seed: 7402, amp: 8, q: 4 });
  // sông chữ C rộng 9 ô, hai đầu chảy ra ngoài rìa bản đồ
  const RIVER = [[52, 12], [86, 52], [136, 84], [198, 92], [222, 132], [224, 182], [198, 222], [140, 232], [92, 256], [60, 286]];
  K.path(P, RIVER, 9, { ch: 'w', keep: '', pad: 3 });
  // đầm: mọi ô đất phía đông là nước, trừ các cồn (nhiễu fbm)
  for (let y = 0; y < N; y++) for (let x = MX; x < N; x++) if (P.C[y][x] === 'G' && K.fbm(x / 9, y / 9, 7411) < 0.54 && !P.near(x, y, 4, c => c === '.')) P.C[y][x] = 'w';   // bờ đầm sát mép giữ đất (lau sậy)
  // đường: trục đông–tây và bắc–nam qua quảng trường, chạy thẳng qua sông (nước giữ lại, sau thành cầu), vành trong huyện
  road(SAFE.x0, AH[0], 236, AH[1]); road(AV[0], 70, AV[1], SAFE.y1); road(AV[0], SAFE.y1, AV[1], 246);
  for (const v of [SAFE.x0, SAFE.x1 - 2]) road(v, SAFE.y0, v + 2, SAFE.y1); for (const v of [SAFE.y0, SAFE.y1 - 2]) road(SAFE.x0, v, SAFE.x1, v + 2);
  P.stone(PQ.x0, PQ.y0, PQ.x1, PQ.y1);
  K.path(P, [[SAFE.x0, CY], [70, 150], [36, 158], [12, 156]], 4, { wob: 5, seed: 31 });                 // về Đế Đô
  K.path(P, [[CX, 72], [150, 50], [156, 28], [158, 12]], 4, { wob: 4, seed: 32 });                      // lên Thảo Nguyên
  K.path(P, [[CX, 244], [130, 262], [176, 270], [214, 262]], 3, { wob: 4, seed: 33 });                   // đồng ven sông phía nam
  K.path(P, [[60, 120], [40, 96], [36, 70]], 3, { wob: 4, seed: 34 }); K.path(P, [[60, 180], [40, 206], [46, 228]], 3, { wob: 4, seed: 35 });   // lối rừng tre
  K.path(P, [[150, 40], [110, 44], [88, 36]], 3, { wob: 3, seed: 36 }); K.path(P, [[156, 30], [200, 36], [222, 48]], 3, { wob: 3, seed: 37 });  // bãi lau bắc
  // đường ván qua đầm: trục chính ra cổng Đường Môn, hai nhánh bắc/nam nối các cồn
  const walk = [[[236, CY], [256, CY - 4], [272, CY + 2], [290, CY]], [[252, CY - 2], [258, 120], [252, 92], [262, 66]], [[266, CY], [262, 190], [270, 214], [258, 238]]];
  for (const [i, w] of walk.entries()) K.path(P, w, 3, { ch: 'k', keep: 'Gp', wob: 3, seed: 50 + i, pad: 0 });
  K.wild(P, { chars: 'ABD', th: (x, y, c) => (c === 'A' ? 0.5 : 0.6), sc: 11, seed: 7402, trail: 0.03, tsc: 16, clear: 3 });
  K.wild(P, { chars: 'G', th: 0.72, sc: 6, seed: 7412, clear: 2 });
  K.rim(P, 3);
  K.paint(p, P); K.paintWild(p, P);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (P.C[y][x] === 'k') { p.ground[y][x] = M.plank; p.tiles[y][x] = 4; p.occ[y][x] = 2; }
  // --- ba cầu: đoạn nước trên mỗi trục đường
  const runs = (cells) => { const out = []; let cur = null; for (const [x, y] of cells) { if (at(x, y) === 'w') { if (!cur) cur = [x, y, x, y]; cur[2] = x; cur[3] = y; } else if (cur) { out.push(cur); cur = null; } } if (cur) out.push(cur); return out; };
  const colRun = (y0, y1) => runs(Array.from({ length: y1 - y0 + 1 }, (_, i) => [AV[0], y0 + i]))[0], rowRun = (x0, x1) => runs(Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, AH[0]]))[0];
  const bn = colRun(60, SAFE.y0), bs = colRun(SAFE.y1, 250), be = rowRun(SAFE.x1, MX - 1);
  const span = (lo, hi, fixed, alongY) => { let a = lo, b = hi; for (let i = fixed[0]; i <= fixed[1]; i++) for (let t = lo - 6; t <= hi + 6; t++) if ((alongY ? at(i, t) : at(t, i)) === 'w') { a = Math.min(a, t); b = Math.max(b, t); } return [a, b]; };
  if (bn) { const [a, b] = span(bn[1], bn[3], AV, true); K.bridge(p, AV[0], a, AV[1], b); }
  if (bs) { const [a, b] = span(bs[1], bs[3], AV, true); K.bridge(p, AV[0], a, AV[1], b); }
  if (be) { const [a, b] = span(be[0], be[2], AH, false); K.bridge(p, a, AH[0], b, AH[1]); }
  // --- bến thuyền: hai cầu ván nhô ra sông ở bờ đông huyện, thuyền đậu cạnh, hàng hóa trên bãi bến
  for (const y of [124, 188]) { let x = SAFE.x1 + 1; while (x < MX && at(x, y) !== 'w') x++; if (x >= MX) continue;
    fill(SAFE.x1 + 1, y - 3, x - 1, y + 4, 'h'); for (let j = y - 3; j <= y + 4; j++) for (let i = SAFE.x1 + 1; i < x; i++) { p.ground[j][i] = M.dirt; p.tiles[j][i] = 0; p.occ[j][i] = 2; }
    p.bridge(x, y, 4, 3); K.raw(p, 'm23_mat_ben_thap', x + 2, y + 1, { pass: true, ground: true }); K.raw(p, 'm17_thuyen_nho', x + 2, y - 3); K.raw(p, 'm23_do_go', x + 2, y + 4);
    K.spot(p, 'm17_hang_hoa', x - 3, y - 3); K.spot(p, 'kt1_thung_va_bao_hang', x - 3, y + 3); }
  // --- khối nhà quanh quảng trường: phố dân phía tây, khách điếm quay ra quảng trường, xưởng sát bến phía đông, lò rèn đông nam
  const NH = ok(['m21_nha_dan']);
  K.block(p, [SAFE.x0 + 3, SAFE.y0 + 3, PQ.x0 - 3, AH[0] - 3], 'R', { rows: [NH] });
  K.block(p, [SAFE.x0 + 3, AH[1] + 3, PQ.x0 - 3, SAFE.y1 - 3], 'R', { rows: [NH] });
  K.block(p, [PQ.x0, SAFE.y0 + 3, AV[0] - 2, PQ.y0 - 1], 'L', { rows: [ok(['m20_quan_com'])], edge: true });
  K.block(p, [AV[1] + 3, SAFE.y0 + 3, SAFE.x1 - 3, AH[0] - 3], 'R', { rows: [ok(['m21_xuong_ep', 'm21_nha_dan']), NH, ok(['m21_xuong_den', 'm21_nha_dan'])], gap: 3 });
  K.block(p, [PQ.x1 + 3, AH[1] + 3, SAFE.x1 - 3, SAFE.y1 - 3], 'R', { rows: [ok(['m20_lo_gom', 'm21_nha_dan']), NH, NH], gap: 3 });
  // chợ: hai cột sạp phía nam quảng trường, quầy quay về đông ra lối
  const SK = ok(['m21_sap_tra', 'm20_sap_tra_kho', 'm21_sap_dau', 'm20_sap_bat_dia', 'm21_sap_do_ngot', 'm21_quan_mi']);
  for (const [e, a] of [[PQ.x0 + 4, 0], [AV[0] - 1, 2]]) { for (let y = PQ.y1 + 2; y <= SAFE.y1 - 3; y++) { for (let x = e - 5; x <= e; x++) { p.ground[y][x] = M.dirt; p.occ[y][x] = 0; } for (let x = e + 1; x <= e + 3; x++) { p.ground[y][x] = M.dirt; p.occ[y][x] = 2; } } K.stalls(p, SK.slice(a).concat(SK.slice(0, a)), e, PQ.y1 + 3, SAFE.y1 - 4); }
  for (let y = PQ.y1 + 2; y <= SAFE.y1 - 3; y++) for (let x = PQ.x0 - 1; x < AV[0]; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2;
  for (const [k, x, y] of [['kt1_gieng_da', CX + 6, CY - 8], ['m22_su_tu_da', CX - 4, PQ.y0 + 1], ['m22_su_tu_da', CX + 4, PQ.y0 + 1], ['m22_den_da', PQ.x0 + 1, PQ.y0 + 1], ['m22_den_da', PQ.x1 - 1, PQ.y0 + 1], ['m22_den_da', PQ.x0 + 1, PQ.y1 - 1], ['m22_den_da', PQ.x1 - 1, PQ.y1 - 1]]) K.spot(p, k, x, y);
  p.npc('chuong_quay', AV[1] + 2, PQ.y1 + 6); p.npc('thuong_nhan', PQ.x0 + 6, PQ.y1 + 4); p.npc('tho_ren', SAFE.x1 - 5, AH[1] + 2); p.npc('ruong_chua_do', CX - 8, PQ.y0 + 4);
  // --- cổng, bãi quái, cây
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(12, 156, 'duongchau', back('duongchau').toX ?? 39, back('duongchau').toY ?? 43);
  p.portal(158, 12, 'bacthaonguyen', back('bacthaonguyen').toX ?? 8, back('bacthaonguyen').toY ?? 6);
  p.portal(289, CY, 'son_mon_duong_mon', back('son_mon_duong_mon').toX ?? 305, back('son_mon_duong_mon').toY ?? 145);
  p.spawn = { x: CX - 6, y: CY + 8 };
  const reach = K.prune(p, P, p.spawn, SAFE);
  const spawns = K.packs(p, P, { safe: SAFE, reach, chars: 'ABDEGqr', sp: 11, clear: 3, gap: 12, rs, count: [5, 8] });
  const region = (x, y) => (x >= MX ? 'Đầm Bình Giang' : y < 96 && x > 70 ? 'Bãi lau phía bắc' : y > 216 && x > 70 ? 'Bãi dâu ven sông' : x < SAFE.x0 ? (y < 130 ? 'Rừng tre tây bắc' : y > 182 ? 'Rừng tre tây nam' : 'Cổ đất phía tây') : 'Bãi bồi trong khúc sông');
  const BAMBOO = ok(['dq_bui_tre', 'kt2_bui_truc', 'rt_bui_truc', 'm20_khom_truc', 'm22_khom_truc']), REED = ok(['dq_cum_lau_say', 'm23_lau_say']), WILLOW = ok(['m23_lieu_bo_song', 'kt2_cay_lieu', 'm21_cay_lieu']), MUL = ok(['m20_cay_dau', 'm21_cay_dau_qua', 'dq_cay_da']);
  K.dress(p, P, (c, x, y) => (x >= MX ? WILLOW.concat(REED) : y < 96 ? REED.concat(WILLOW) : x < SAFE.x0 ? BAMBOO.concat(BAMBOO, MUL) : y > 216 ? MUL.concat(WILLOW) : WILLOW.concat(BAMBOO)), { edge: 0.8, core: 0.4 });
  K.scatter(p, P, 'ABDEG', 0.012, (x, y) => (x >= MX ? REED : y < 96 ? REED.concat(ok(['m22_hoa_cuc'])) : ok(['dq_bo_co_hoa_dai', 'm22_hoa_cuc']).concat(MUL)));
  for (let y = 2; y < N - 2; y++) for (let x = MX; x < N - 2; x++) if (P.C[y][x] === 'w' && rs() < 0.012) K.raw(p, 'm23_luc_binh', x, y, { fp: 0 });   // bèo trên mặt đầm
  for (let y = SAFE.y0; y <= SAFE.y1; y++) for (let x = SAFE.x0; x <= SAFE.x1; x++) if (p.occ[y][x] === 0 && p.ground[y][x] === M.grass && rs() < 0.02 && !P.near(x, y, 2, c => c === 'r' || c === 'p' || c === 'h')) p.put(p.pick(WILLOW.concat(MUL)), x, y, rs() < 0.5);
  const m = p.finish({ safe: false, town: true, organic: true, safeZone: SAFE, monsterSpawns: spawns, spawn: p.spawn, plan: 'lam-giang-20261215', layout: 'khuc-song',
    zones: K.named(spawns, region), plaza: PQ, river: RIVER });
  K.retarget(m, { duongchau: [17, 156], bacthaonguyen: [158, 17], son_mon_duong_mon: [284, CY] });
})();
