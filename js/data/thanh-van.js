(function () {
  // Thanh Vân Huyện 300×300 — huyện vùng tuyết phía bắc Đế Đô, trên đường lên Tuyết Sơn. Bản đồ hai thùy nối bằng một con đèo:
  // thùy đông là huyện thành gọn hình chữ thập (hai đại lộ cắt nhau ở sân đá tuyết) có lũy đá và tùng phủ tuyết bao quanh, mở bốn cổng;
  // thùy tây là mê lộ vách băng: các dãy vách uốn lượn song song, mỗi dãy chừa khe ở một đầu nên đường đi ziczac qua lại.
  // Phía bắc một nhánh hẹp lên Tuyết Sơn qua thác băng, phía nam nhánh đường về Đế Đô; đông bắc là rừng tùng, đông nam là hồ băng.
  // Chỉ dùng bộ hình vùng tuyết (m19, tl tuyết): không cây, nhà vùng khác.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data, Maps = D.Maps;
  if (!K || !Maps.lang_tuyet_linh) return;
  const M = PL.MAT, ok = K.ok, N = 300, ID = 'lang_tuyet_linh', old = Maps[ID], CX = 212, CY = 150;
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'huyen', theme: 'snow', seed: 7404, base: M.grass }), rs = PL.rngf(7404 + 7919);
  const SAFE = { x0: CX - 36, y0: CY - 36, x1: CX + 36, y1: CY + 36 }, AV = [CX - 2, CX + 2], AH = [CY - 2, CY + 2], PQ = { x0: CX - 10, y0: CY - 10, x1: CX + 10, y1: CY + 10 }, LAKE = [180, 117, 199, 128];
  const out = (x, y) => Math.max(SAFE.x0 - x, x - SAFE.x1, SAFE.y0 - y, y - SAFE.y1, 0);
  const zoneOf = (x, y) => (out(x, y) ? 'A' : 'c');
  const P = K.plan(N, zoneOf, 0), { fill, road } = P;
  K.shape(P, [{ e: [CX + 2, CY, 58, 66] }, { e: [74, 142, 58, 92] }, { c: [120, 146, 170, 150, 18] }, { c: [CX + 4, 100, 224, 12, 17] }, { c: [196, 206, 148, 293, 18] }, { e: [262, 82, 28, 34] }, { e: [252, 222, 38, 32] }, { e: [276, 156, 18, 46] }], { seed: 7404, amp: 8, q: 4 });
  // --- mê lộ vách băng ở thùy tây: dãy vách uốn theo trục x, cách nhau 14 ô, khe luân phiên đầu tây/đầu đông
  for (let i = 0, y0 = 62; y0 <= 226; i++, y0 += 14) { const xa = i % 2 ? 14 : 34, xb = i % 2 ? 112 : 136, pts = []; for (let x = xa; x <= xb; x += 12) pts.push([x, y0 + Math.round(5 * Math.sin(x / 14 + i * 1.7))]); K.path(P, pts, 3, { ch: 'R', keep: 'wpr.', pad: 0 }); }
  // --- nước: hồ suối nóng trong huyện, hồ băng đông nam, ao băng rải trong rừng tùng đông bắc
  fill(LAKE[0], LAKE[1], LAKE[2], LAKE[3], 'w');
  for (let y = 206; y <= 238; y++) for (let x = 232; x <= 272; x++) if (((x - 252) / 18) ** 2 + ((y - 222) / 13) ** 2 <= 1 && P.C[y][x] !== '.') P.C[y][x] = 'w';
  for (const [x0, y0] of [[252, 70], [266, 94], [246, 98]]) fill(x0, y0, x0 + 6, y0 + 4, 'w');
  // --- đường: hai đại lộ và vành trong huyện; đại lộ ra bốn cổng; đường đèo tây qua mê lộ, nhánh bắc lên Tuyết Sơn, nhánh nam về Đế Đô
  road(AV[0], SAFE.y0, AV[1], SAFE.y1); road(SAFE.x0, AH[0], SAFE.x1, AH[1]);
  for (const v of [SAFE.x0, SAFE.x1 - 2]) road(v, SAFE.y0, v + 2, SAFE.y1); for (const v of [SAFE.y0, SAFE.y1 - 2]) road(SAFE.x0, v, SAFE.x1, v + 2);
  road(179, 135, 201, 137);                                                          // ngõ suối nóng dưới hồ
  K.path(P, [[CX, SAFE.y0], [CX + 4, 84], [218, 40], [224, 10]], 4, { wob: 4, seed: 11 });                       // lên Tuyết Sơn
  K.path(P, [[SAFE.x0, CY], [150, 150], [130, 141], [122, 141]], 4, { wob: 2, seed: 12 });                     // đèo tây tới cửa mê lộ (lối vào khe giữa hai dãy vách)
  K.path(P, [[CX - 8, SAFE.y1], [190, 212], [160, 254], [148, 290]], 4, { wob: 5, seed: 13 });                  // về Đế Đô
  K.path(P, [[CX, SAFE.y1], [226, 204], [244, 246]], 3, { wob: 4, seed: 14 }); K.path(P, [[SAFE.x1, CY], [258, 120], [262, 76]], 3, { wob: 4, seed: 15 }); K.path(P, [[SAFE.x1, CY + 4], [272, 150], [280, 176], [270, 198]], 3, { wob: 3, seed: 16 });   // ra hồ băng, rừng tùng
  P.stone(PQ.x0, PQ.y0, PQ.x1, PQ.y1);
  // --- lũy đá tuyết quanh huyện, ba ô dày, cách vành 3 ô; đường cắt qua thành cổng
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = out(x, y); if (d >= 3 && d <= 5 && P.C[y][x] === 'A') P.C[y][x] = 'R'; }
  K.wild(P, { chars: 'A', th: (x, y) => (x < 150 ? 2 : 0.55), sc: 11, seed: 7404, trail: 0.03, tsc: 19, clear: 3 });   // rừng tùng ở thùy đông và hai nhánh, có đường mòn
  K.rim(P, 3);
  K.paint(p, P); K.paintWild(p, P);
  // --- sân đá tuyết giữa ngã tư (hình nền, đi xuyên được)
  K.raw(p, 'tl_san_da_tuyet', CX - 1, CY - 1, { pass: true, ground: true, fp: 2, s: 1.15 });
  for (const [k, x, y] of [['m19_xe_keo_hang', PQ.x0 + 2, PQ.y0 + 2], ['m19_bon_ngam_go', PQ.x1 - 2, PQ.y0 + 2], ['m19_luong_sam', PQ.x0 + 2, PQ.y1 - 2], ['m19_xe_keo_hang', PQ.x1 - 2, PQ.y1 - 2]]) K.spot(p, k, x, y);
  // --- dải sạp phía tây đại lộ bắc–nam, quầy nhìn ra đại lộ
  const strip = (y0, y1, kinds) => { for (let y = y0; y <= y1; y++) for (let x = AV[0] - 6; x <= AV[0] - 1; x++) { p.ground[y][x] = M.grass; p.occ[y][x] = 0; } K.stalls(p, kinds, AV[0] - 1, y0 + 1, y1 - 1); for (let y = y0; y <= y1; y++) for (let x = AV[0] - 6; x <= AV[0] - 1; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2; };
  strip(SAFE.y0 + 3, PQ.y0 - 2, ok(['m19_sap_rau_cu', 'm19_sap_vai', 'm19_sap_tra_am'])); strip(PQ.y1 + 2, SAFE.y1 - 3, ok(['m19_sap_duoc_thao', 'm19_quan_mi', 'm19_sap_rau_cu', 'm19_sap_tra_am']));
  // --- tây bắc: hồ suối nóng, nhà tắm khoáng quay ra ngõ dưới hồ, hai gian tắm ngoài trời
  for (let y = 129; y <= 134; y++) for (let x = 179; x <= 201; x++) if (P.C[y][x] === 'c') p.occ[y][x] = 0;
  K.spot(p, 'm19_nha_tam_khoang', 183, 131); K.spot(p, 'm19_gian_tam_ngoai_troi', 190, 132); K.spot(p, 'm19_gian_tam_ngoai_troi', 195, 132);
  for (let y = SAFE.y0 + 3; y <= 134; y++) for (let x = SAFE.x0 + 3; x <= 201; x++) if (P.C[y][x] === 'c' && p.occ[y][x] === 0) p.occ[y][x] = 2;
  // --- khu nhà: mỗi khu quay một hướng R, dãy thẳng
  K.block(p, [179, 138, 201, AH[0] - 1], 'R', { rows: [ok(['m19_nha_dan'])] });
  K.block(p, [179, AH[1] + 1, 201, 162], 'R', { rows: [ok(['m19_nha_dan', 'm19_kho_cui'])] });
  K.block(p, [AV[1] + 1, SAFE.y0 + 3, SAFE.x1 - 3, PQ.y0 - 2], 'R', { rows: [ok(['m19_khach_diem']), ok(['m19_nha_dan', 'm19_kho_cui', 'm19_nha_dan'])] });
  K.block(p, [PQ.x1 + 2, PQ.y0, SAFE.x1 - 3, AH[0] - 1], 'R', { rows: [ok(['m19_nha_dan'])] });
  K.block(p, [PQ.x1 + 2, AH[1] + 1, SAFE.x1 - 3, PQ.y1], 'R', { rows: [ok(['m19_kho_cui', 'm19_nha_dan'])] });
  K.block(p, [SAFE.x0 + 3, 165, AV[0] - 7, SAFE.y1 - 3], 'R', { rows: [ok(['m19_nha_dan', 'm19_nha_dan', 'm19_kho_cui']), ok(['m19_nha_dan', 'm19_kho_cui'])] });
  K.block(p, [AV[1] + 1, PQ.y1 + 2, SAFE.x1 - 3, SAFE.y1 - 3], 'R', { rows: [ok(['m19_kho_cui', 'm19_chuong_thu']), ok(['m19_nha_dan'])], gap: 3 });
  p.npc('chuong_quay', AV[0] + 1, PQ.y1 + 6); p.npc('thuong_nhan', AV[0] + 1, PQ.y0 - 6); p.npc('tho_ren', PQ.x1 - 1, PQ.y1 + 1); p.npc('ruong_chua_do', PQ.x0 + 3, CY + 4);
  // --- cổng, bãi quái, cây
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(224, 10, 'tuyetson', back('tuyetson').toX ?? 8, back('tuyetson').toY ?? 6);
  p.portal(148, 290, 'duongchau', back('duongchau').toX ?? 25, back('duongchau').toY ?? 6);
  p.spawn = { x: PQ.x0 + 4, y: PQ.y0 + 4 };
  const reach = K.prune(p, P, p.spawn, SAFE), PINE = ok(['m19_cum_tung_tuyet', 'tl_thong_tuyet', 'm19_cum_tung_tuyet']), ROCK = ok(['tl_co_kho_va_da_tuyet']);
  const spawns = K.packs(p, P, { safe: SAFE, reach, chars: 'Aqr', sp: 11, clear: 3, gap: 12, rs, count: [5, 8] });
  const region = (x, y) => (x < 146 ? (y < 146 ? 'Vách băng bắc' : 'Vách băng nam') : x < 172 ? 'Đèo cổ ngựa' : y > SAFE.y1 && x < 205 ? 'Đường về Đế Đô' : y < SAFE.y0 ? (x > 240 ? 'Rừng tùng đông bắc' : 'Lối lên Tuyết Sơn') : y > SAFE.y1 ? 'Hồ băng đông nam' : x > SAFE.x1 ? 'Khe tùng đông' : 'Đèo cổ ngựa');
  for (const [x0, y0] of [[236, 206], [258, 230], [250, 70]]) K.raw(p, 'tl_ho_bang', x0, y0, { pass: true, ground: true, fp: 0 });
  for (const x of [214, 232]) K.raw(p, 'tl_thac_dong_bang', x, 8, { fp: 0 });   // thác băng hai bên lối lên Tuyết Sơn
  K.dress(p, P, (c, x) => (c === 'R' ? ROCK.concat(x < 150 ? ROCK : PINE) : PINE), { edge: 0.8, core: 0.4 });
  K.scatter(p, P, 'A', 0.014, (x) => (x < 150 ? ROCK.concat(ok(['m19_mai_trang'])) : ok(['m19_mai_trang', 'm19_tre_moc_tuyet'])));
  const m = p.finish({ safe: false, town: true, organic: true, safeZone: SAFE, monsterSpawns: spawns, spawn: p.spawn, plan: 'thanh-van-20261215', layout: 'hai-thuy-me-lo',
    zones: K.named(spawns, region), plaza: PQ, maze: { x0: 10, y0: 50, x1: 140, y1: 236, gate: { x: 124, y: 141 } } });
  K.retarget(m, { tuyetson: [224, 15], duongchau: [148, 285] });
})();
