(function () {
  // Thanh Vân Huyện 288×288 — huyện vùng tuyết phía bắc Đế Đô, trên đường lên Tuyết Sơn. Huyện gọn hình chữ thập: hai đại lộ bắc–nam, đông–tây cắt nhau ở sân đá tuyết;
  // bốn khu: tây bắc là hồ băng và nhà tắm suối nóng, đông bắc là khách điếm và nhà dân, tây nam là xóm dân, đông nam là lán rèn, kho củi, chuồng thú.
  // Sạp xếp một hàng dọc đại lộ, quầy nhìn ra đường. Lũy rừng tùng phủ tuyết bao quanh huyện. Chỉ dùng bộ hình vùng tuyết (m19, tl tuyết): không cây, nhà vùng khác.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data, Maps = D.Maps;
  if (!K || !Maps.lang_tuyet_linh) return;
  const M = PL.MAT, ok = K.ok, N = 288, ID = 'lang_tuyet_linh', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'huyen', theme: 'snow', seed: 7404, base: M.grass }), rs = PL.rngf(7404 + 7919);
  const SAFE = { x0: 96, y0: 96, x1: 192, y1: 192 }, AV = [142, 146], PQ = { x0: 130, y0: 130, x1: 158, y1: 158 }, LAKE = [102, 102, 124, 118];
  const ZN = { A: 'Ruộng củ cải', B: 'Đồng tuyết nam', C: 'Trúc tuyết tây', D: 'Rừng mai trắng', E: 'Đèo tuyết nam', F: 'Rừng tùng tây', G: 'Rừng tùng đông', H: 'Hồ băng bắc' };
  const out = (x, y) => Math.max(SAFE.x0 - x, x - SAFE.x1, SAFE.y0 - y, y - SAFE.y1, 0);
  const zoneOf = (x, y) => {
    if (!out(x, y)) return 'c';
    const dx = Math.max(SAFE.x0 - x, x - SAFE.x1, 0), dy = Math.max(SAFE.y0 - y, y - SAFE.y1, 0), far = Math.max(dx, dy) > 40;
    if (dy >= dx) return y < SAFE.y0 ? (far ? 'H' : 'A') : (far ? 'E' : 'B'); return x < SAFE.x0 ? (far ? 'F' : 'C') : (far ? 'G' : 'D');
  };
  const P = K.plan(N, zoneOf), { fill, road, at } = P;
  fill(LAKE[0], LAKE[1], LAKE[2], LAKE[3], 'w');
  // hồ băng phía bắc ngoài huyện: ao đóng băng rải trong vùng Hồ băng bắc
  const ponds = []; for (let t = 0; t < 600 && ponds.length < 12; t++) { const w = 7 + Math.floor(rs() * 6), h = 6 + Math.floor(rs() * 5), x0 = 14 + Math.floor(rs() * (N - 28 - w)), y0 = 12 + Math.floor(rs() * 36);
    let clear = true; for (let y = y0 - 4; y <= y0 + h + 3 && clear; y++) for (let x = x0 - 4; x <= x0 + w + 3; x++) if (at(x, y) !== 'H') { clear = false; break; }
    if (clear) { fill(x0, y0, x0 + w - 1, y0 + h - 1, 'w'); ponds.push([x0, y0, w, h]); } }
  road(AV[0], 0, AV[1], N - 1); road(51, AV[0], 237, AV[1]);                        // hai đại lộ
  for (const v of [SAFE.x0, SAFE.x1 - 2]) { road(v, SAFE.y0, v + 2, SAFE.y1); road(SAFE.x0, v, SAFE.x1, v + 2); }   // vành huyện
  road(99, 127, 129, 129);                                                           // ngõ suối nóng dưới hồ
  road(51, 51, 237, 53); road(51, 235, 237, 237); road(51, 51, 53, 237); road(235, 51, 237, 237);   // đường vòng ngoài
  P.stone(PQ.x0, PQ.y0, PQ.x1, PQ.y1);
  K.paint(p, P);
  // --- sân đá tuyết giữa ngã tư (hình nền, đi xuyên được)
  K.raw(p, 'tl_san_da_tuyet', 143, 143, { pass: true, ground: true, fp: 2, s: 1.25 });
  for (const [k, x, y] of [['m19_xe_keo_hang', PQ.x0 + 2, PQ.y0 + 2], ['m19_bon_ngam_go', PQ.x1 - 2, PQ.y0 + 2], ['m19_luong_sam', PQ.x0 + 2, PQ.y1 - 2], ['m19_xe_keo_hang', PQ.x1 - 2, PQ.y1 - 2]]) K.spot(p, k, x, y);
  // --- dải sạp dọc đại lộ bắc–nam (bờ tây), quầy nhìn ra đại lộ
  const strip = (y0, y1, kinds) => { for (let y = y0; y <= y1; y++) for (let x = 136; x <= 141; x++) { p.ground[y][x] = M.grass; p.occ[y][x] = 0; } K.stalls(p, kinds, 141, y0 + 1, y1 - 1); for (let y = y0; y <= y1; y++) for (let x = 136; x <= 141; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2; };
  strip(99, 126, ok(['m19_sap_rau_cu', 'm19_sap_vai', 'm19_sap_tra_am'])); strip(160, 189, ok(['m19_sap_duoc_thao', 'm19_quan_mi', 'm19_sap_rau_cu', 'm19_sap_tra_am']));
  // --- tây bắc: hồ băng, nhà tắm suối nóng quay ra ngõ dưới hồ, hai gian tắm ngoài trời bên hồ
  for (let y = 119; y <= 126; y++) for (let x = 99; x <= 133; x++) if (at(x, y) === 'c') { p.occ[y][x] = 0; }
  K.spot(p, 'm19_nha_tam_khoang', 104, 123); K.spot(p, 'm19_gian_tam_ngoai_troi', 112, 124); K.spot(p, 'm19_gian_tam_ngoai_troi', 117, 124);
  for (let y = 99; y <= 126; y++) for (let x = 99; x <= 135; x++) if (at(x, y) === 'c' && p.occ[y][x] === 0) p.occ[y][x] = 2;
  for (let y = 99; y <= 126; y++) for (let x = 125; x <= 135; x++) if (at(x, y) === 'c') p.occ[y][x] = 0;
  K.block(p, [126, 99, 135, 126], 'R', { rows: [ok(['m19_nha_dan'])] });
  // --- ba khu nhà còn lại, mỗi khu một hướng R, dãy thẳng
  K.block(p, [99, 132, 129, 141], 'R', { rows: [ok(['m19_nha_dan'])] });
  K.block(p, [147, 99, 189, 141], 'R', { rows: [ok(['m19_khach_diem']), ok(['m19_nha_dan', 'm19_nha_dan', 'm19_kho_cui'])] });
  K.block(p, [99, 147, 135, 189], 'R', { rows: [ok(['m19_nha_dan', 'm19_nha_dan', 'm19_kho_cui']), ok(['m19_nha_dan', 'm19_kho_cui', 'm19_nha_dan'])] });
  K.block(p, [147, 147, 189, 189], 'R', { rows: [ok(['m19_kho_cui', 'm19_chuong_thu']), ok(['m19_nha_dan'])], gap: 3 });
  p.npc('chuong_quay', 140, 128); p.npc('thuong_nhan', 132, 136); p.npc('tho_ren', 156, 156); p.npc('ruong_chua_do', 132, 152);
  // --- vùng săn
  const ZONE = {
    A: { lv: [1, 2], trees: ok(['tl_co_kho_va_da_tuyet']), dens: 0.004 },
    B: { lv: [2, 3], trees: ok(['tl_co_kho_va_da_tuyet', 'm19_mai_trang']), dens: 0.014 },
    C: { lv: [3, 4], trees: ok(['m19_tre_moc_tuyet', 'm19_tre_moc_tuyet', 'm19_mai_trang']), dens: 0.05 },
    D: { lv: [4, 5], trees: ok(['m19_mai_trang', 'm19_mai_trang', 'm19_tre_moc_tuyet']), dens: 0.04 },
    E: { lv: [5, 6], trees: ok(['tl_co_kho_va_da_tuyet', 'm19_cum_tung_tuyet']), dens: 0.02 },
    F: { lv: [6, 7], trees: ok(['m19_cum_tung_tuyet', 'tl_thong_tuyet']), dens: 0.06 },
    G: { lv: [7, 8], trees: ok(['tl_thong_tuyet', 'm19_cum_tung_tuyet']), dens: 0.06 },
    H: { lv: [8, 9], trees: ok(['tl_co_kho_va_da_tuyet', 'm19_cum_tung_tuyet']), dens: 0.014 },
  };
  // ruộng củ cải mùa đông: luống 9×5 ô như ruộng, bãi quái ở ngã tư giữa ruộng
  const RAD = ok(['m19_khom_cu_cai'])[0], groups = [];
  if (RAD) for (let by = 4; by < N - 9; by += 18) for (let bx = 4; bx < N - 9; bx += 34) {
    for (let py = 0; py < 2; py++) for (let px = 0; px < 3; px++) { const x = bx + px * 10, y = by + py * 6; let inside = true;
      for (let j = y - 1; j <= y + 5 && inside; j++) for (let i = x - 1; i <= x + 9; i++) { const bund = j === y - 1 || j === y + 5 || i === x - 1 || i === x + 9; if (at(i, j) !== 'A' || (bund ? p.occ[j][i] === 1 : p.occ[j][i] !== 0)) { inside = false; break; } }
      if (!inside) continue;
      for (let j = y; j < y + 5; j += 2) for (let i = x; i < x + 9; i += 2) p.put(RAD, i, j, false);
      for (let j = y; j < y + 5; j++) for (let i = x; i < x + 9; i++) if (p.occ[j][i] === 0) p.occ[j][i] = 2;
      for (let i = x - 1; i <= x + 9; i++) for (const j of [y - 1, y + 5]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; }
      for (let j = y - 1; j <= y + 5; j++) for (const i of [x - 1, x + 9]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; } }
    const gx = bx + 31, gy = by + 15; if (!P.near(gx, gy, 3, c => c !== 'A')) { for (let j = gy - 3; j <= gy + 3; j++) for (let i = gx - 3; i <= gx + 3; i++) if (p.occ[j][i] === 0) p.occ[j][i] = 2; groups.push({ x: gx, y: gy, z: 'A' }); }
  }
  K.lattice(p, P, ZONE, groups, { skip: ['A'], clear: z => (z === 'H' ? 3 : 5), extra: [[16, 14, 272, 50, 12]] });
  for (const [x0, y0, w, h] of ponds) for (let i = 0; i < 2; i++) K.raw(p, 'tl_ho_bang', x0 - 3 + Math.floor(rs() * (w + 6)), y0 + h + 2, { pass: true, ground: true, fp: 0 });   // mặt băng tràn bờ ao
  const okT = K.plant(p, P, ZONE, { buf: ok(['m19_cum_tung_tuyet', 'tl_thong_tuyet']), town: ok(['m19_mai_trang']), townDens: 0.02 });
  // lũy tùng: dải rừng tùng 2–12 ô ngoài vành huyện, chừa đại lộ
  const PINE = ok(['m19_cum_tung_tuyet', 'tl_thong_tuyet', 'm19_cum_tung_tuyet']);
  for (let y = SAFE.y0 - 12; y <= SAFE.y1 + 12; y++) for (let x = SAFE.x0 - 12; x <= SAFE.x1 + 12; x++) { const d = out(x, y); if (d >= 2 && d <= 12 && rs() < 0.3 && okT(x, y)) p.put(p.pick(PINE), x, y, rs() < 0.5); }
  for (let x = 6; x < N - 6; x += 22 + Math.floor(rs() * 10)) if (Math.abs(x - 144) > 8) K.raw(p, 'tl_thac_dong_bang', x, 2, { fp: 0 });   // thác băng trên vách tuyết mép bắc
  K.edge(p);
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(144, 3, 'tuyetson', back('tuyetson').toX ?? 8, back('tuyetson').toY ?? 6);
  p.portal(144, N - 4, 'duongchau', back('duongchau').toX ?? 25, back('duongchau').toY ?? 6);
  p.spawn = { x: 138, y: 150 };
  const m = p.finish({ safe: false, town: true, safeZone: SAFE, monsterSpawns: K.spawns(groups, ZONE, SAFE, rs), spawn: p.spawn, wildRing: 96, plan: 'thanh-van-20261214', layout: 'thap-tu',
    zones: K.zones(P, ZONE, ZN), plaza: PQ });
  K.retarget(m, { tuyetson: [144, 8], duongchau: [144, N - 9] });
})();
