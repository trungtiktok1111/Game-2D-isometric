(function () {
  // Công thức dựng 2 thôn, 1 trấn, 2 huyện, 4 thành, 10 sơn môn từ G.Places. Đế đô ở maps.js.
  const G = globalThis.Game, PL = G.Places, M = PL.MAT, Maps = G.Data.Maps;
  const ok = a => (a || []).filter(k => G.Data.Props[k]);   // bỏ id chưa đóng gói, tránh vỡ khi bộ sprite thay đổi
  const FR = PL.FOREST;

  // ---------- THÔN / TRẤN / HUYỆN (96×96): mặt bằng hiện hành, sẽ quy hoạch lại từng map ----------
  // Cổng ở rìa tây → đường chính chạy thẳng vào sân đình ở giữa (đình ở phía bắc sân, quay mặt về nam, trước đình là thềm đá, giếng, cây đa, ao ở phía nam).
  // Quanh sân là vòng ngõ; nhà xếp thành hàng thẳng, mỗi hàng chân nhà chạm một ngõ, tất cả cùng quay mặt về nam (tọa bắc hướng nam); sau nhà là vườn, ngoài cùng là ruộng và lũy cây.
  function settlement(o) {
    const N = 96, C = 46, p = new PL.Place({ id: o.id, name: o.name, w: N, h: N, kind: o.kind, theme: o.theme, seed: o.seed, base: M.grass });
    const houses = ok(o.houses), stalls = ok(o.stalls), trees = ok(o.trees), decor = ok(o.decor), fl = k => PL.FACE[k] === 'R';
    const X0 = C - 10, X1 = C + 10, Y0 = C - 10, Y1 = C + 7;   // sân đình 21×18
    p.rect(X0, Y0, X1 - X0 + 1, Y1 - Y0 + 1, M.dirt);
    const hall = ok([o.hall])[0], H = hall ? Math.max(1, PL.fpOf(hall)) : 0, hx = C - (H >> 1), hy = Y0 + 1;
    if (hall) { p.put(hall, hx, hy, fl(hall)); p.rect(C - 5, hy + H, 11, 3, M.stone); }   // thềm đá trước đình
    const flank = (dir, x) => { for (let i = 0; i < 2; i++) { const k = p.pick(stalls), fp = Math.max(1, PL.fpOf(k)); if (dir < 0) x -= fp + 1; if (p.put(k, x, hy, fl(k))) { if (dir > 0) x += fp + 1; } else if (dir > 0) x += 1; } };
    flank(-1, hx - 1); flank(1, hx + H + 1);   // quầy hai bên đình, quay mặt về nam
    p.put('kt1_gieng_da', X1 - 2, Y0 + 6, false); p.put(o.big || trees[0], X0 + 1, Y0 + 6, p.r() < .5);
    for (const x of [X0 + 1, X1 - 2]) { const k = p.pick(stalls); p.put(k, x, C + 2, fl(k)); }   // hai quầy bên bờ ao, quay mặt về nam
    // đường: đường chính từ cổng vào sân, bốn ngõ ngang, hai ngõ dọc ôm hai bên sân
    const LANES = [24, 35, 58, 69], ALLEY = [C - 12, C + 12];
    p.road([[3, C], [N - 4, C]], 2, M.dirt);
    for (const l of LANES) p.road([[8, l], [N - 9, l]], 1, M.dirt);
    for (const a of ALLEY) p.road([[a, 24], [a, 69]], 1, M.dirt);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2;   // sân là đất trống đi lại, không rải thêm gì
    p.water(C - 6, C + 4, 13, 4);   // ao trước sân
    if (o.river) { const [rx, ry, rw, rh] = o.river; p.water(rx, ry, rw, rh); for (const y of [C, ...LANES]) p.bridge(rx, y, rw, y === C ? 2 : 1); }
    // các hàng nhà
    const al = ALLEY.map(a => [a - 1, a + 1]), plaza = [[X0 - 3, X1 + 3]];
    for (const [lane, avoid] of [[24, al], [35, al], [C, plaza], [58, plaza], [69, al]]) p.row(lane, 8, N - 8, houses, 1, avoid);
    p.forest(ok(o.forest), 5, 0.75);   // lũy cây quanh khu dân cư
    // sau nhà: vườn cây; phía bắc: vườn; phía nam: ruộng
    for (const [y0, y1] of [[9, 19], [25, 30], [36, 41], [48, 53], [59, 64]]) { const a = (N - 20) * (y1 - y0 + 1); p.scatter(trees, Math.round(a / 22), 10, y0, N - 10, y1 + 1); p.scatter(decor, Math.round(a / 40), 10, y0, N - 10, y1 + 1); }
    p.scatter(trees, 14, 10, 71, N - 10, 86); p.scatter(decor, 10, 10, 71, N - 10, 86);
    if (o.field) { const k = o.field[4]; for (let y = 73; y < 84; y++) for (let x = 48; x < 86; x++) if ((x + y) % 2 === 0 && p.r() < .85) p.put(k, x, y); }
    p.npc('ruong_chua_do', X0 + 2, C - 2); p.npc('chuong_quay', X1 - 2, C - 2); p.npc('tho_ren', C - 4, C + 3); p.npc('thuong_nhan', C + 4, C + 3);
    p.portal(3, C, o.from, o.toX, o.toY);
    // Đường xuyên khu dân cư sang cổng Đế Đô. Điểm trở về được đặt theo nhánh D01–D06.
    p.portal(N - 4, C, 'duongchau', o.capitalX, o.capitalY);
    if (o.sectGate) p.portal(o.sectGate.x, o.sectGate.y, o.sectGate.to, 114, 49);
    p.spawn = { x: 6, y: C };
    return p.finish();
  }
  const VOPT = [
    { id: 'lang_hoa_binh', name: 'Thanh Thạch Thôn', kind: 'thon', seed: 101, hall: 'm21_dinh_nghi', from: 'huongthuy', fx: 6, fy: 6,
      houses: ['dq_nha_tranh', 'dq_nha_vach_dat', 'dq_nha_tranh', 'dq_kho_lua', 'dq_chuong_trau', 'dq_coi_xay_lua'],
      stalls: ['m20_sap_do_an', 'm20_sap_tra_kho', 'dq_choi_canh_ruong'], forest: FR.plain, trees: ['dq_cay_da', 'dq_bui_tre', 'dq_bui_tre', 'kt2_cay_lieu'],
      decor: ['dq_bu_nhin', 'dq_dong_rom', 'dq_xe_keo_thoc', 'dq_sap_phoi_lua', 'dq_bao_thoc', 'dq_gia_do_guong', 'dq_bo_co_hoa_dai', 'dq_cum_lau_say', 'dq_coi_gia_gao'],
      field: [60, 60, 26, 22, 'dq_khom_lua_chin'], river: [20, 2, 4, 92] },
    { id: 'lang_ngu_ben', name: 'Lâm Giang Huyện', kind: 'huyen', seed: 102, hall: 'm23_tong_da', from: 'bacthaonguyen', fx: 6, fy: 6,
      houses: ['m23_nha_nghi', 'm23_nha_luoi', 'm23_nha_cuu_te', 'm23_kho_chung'],
      stalls: ['m23_sap_ca', 'm23_quay_chao', 'm23_sap_dan', 'm23_quan_tra'], forest: FR.plain, trees: ['m23_lieu_bo_song', 'm17_cum_co', 'dq_bui_tre'],
      decor: ['m23_gia_luoi', 'm23_ke_ro', 'm23_vuon_rau', 'm23_vo_san', 'm23_coc_neo', 'm23_da_ben_bo', 'm23_ban_ghe_thap', 'm23_gia_gay_tap', 'm17_thung_troi', 'm17_hang_hoa', 'm17_rao_day'],
      river: [16, 2, 6, 92] },
    { id: 'lang_truc_lam', name: 'Thanh Khê Trấn', kind: 'tran', seed: 103, hall: 'rt_mieu_rung', from: 'thanhthanh', fx: 6, fy: 6,
      houses: ['m20_nha_phoi_gom', 'm20_nha_tho_gom', 'm20_lo_gom', 'm20_xuong_det', 'rt_choi_tre'],
      stalls: ['m20_sap_bat_dia', 'm20_sap_do_an', 'm20_sap_tra_kho', 'm20_sap_vai_cham'], forest: ['dq_bui_tre', 'rt_bui_truc', 'm20_khom_truc', 'rt_da_co_thu', 'dq_bui_tre'], trees: ['m20_cay_dau', 'm20_moc_huong', 'm20_khom_truc', 'rt_bui_truc'],
      decor: ['m20_xe_bo', 'm20_khung_cui', 'm20_ban_xoay_gom', 'm20_ke_phoi_gom', 'm20_gia_phoi_vai', 'm20_hang_che', 'm20_cay_canh_chau'], field: [60, 60, 26, 22, 'm20_hang_che'] },
    { id: 'lang_tuyet_linh', name: 'Thanh Vân Huyện', kind: 'huyen', seed: 104, theme: 'snow', hall: 'm19_nha_tam_khoang', from: 'tuyetson', fx: 6, fy: 6,
      houses: ['m19_nha_dan', 'm19_kho_cui', 'm19_chuong_thu', 'm19_quan_mi'],
      stalls: ['m19_sap_duoc_thao', 'm19_sap_rau_cu', 'm19_sap_tra_am', 'm19_sap_vai'], forest: FR.snow, trees: ['m19_cum_tung_tuyet', 'm19_mai_trang', 'm19_tre_moc_tuyet'],
      decor: ['m19_xe_keo_hang', 'm19_khom_cu_cai', 'm19_luong_sam', 'm19_khung_phoi_thao_duoc', 'm19_bon_ngam_go', 'm19_den_va_bien_go'] },
    { id: 'lang_oc_dao', name: 'Lạc Nhật Thôn', kind: 'thon', seed: 105, theme: 'sand', hall: 'm21_dinh_nghi', big: 'm17_cum_hoa_duong', from: 'sa_mac', fx: 6, fy: 6,
      houses: ['m17_choi_mai_la', 'dq_nha_tranh', 'dq_kho_lua', 'm17_choi_mai_la'],
      stalls: ['m23_sap_dan', 'm23_quay_chao', 'm23_sap_do_kho'], forest: ['m17_cum_co', 'm17_cum_da_ngam', 'm17_vach_da', 'm17_cum_co'], trees: ['m17_cum_co', 'm17_cum_hoa_duong', 'm17_da_ven_bo'],
      decor: ['m17_thung_troi', 'm17_hang_hoa', 'm17_cot_neo', 'm17_co_hieu', 'm17_den_cam_tay', 'm17_rao_day'], river: [20, 2, 4, 92] },
  ];

  // ---------- THÀNH (144×144): lưới đại lộ lát đá, quảng trường giữa, kênh đào và công viên ----------
  const GATE = { w: { at: [3, 71], in: [6, 71] }, e: { at: [140, 71], in: [137, 71] }, n: { at: [71, 3], in: [71, 6] }, n2: { at: [30, 3], in: [30, 6] }, s: { at: [71, 140], in: [71, 137] } };
  function city(o) {
    const N = 144, p = new PL.Place({ id: o.id, name: o.name, w: N, h: N, kind: 'city', theme: o.theme, seed: o.seed, base: M.grass });
    const houses = ok(o.houses), stalls = ok(o.stalls), R = [[16, 2], [34, 2], [52, 2], [70, 3], [88, 2], [106, 2], [124, 2]];   // [vị trí, bề rộng] cả ngang lẫn dọc
    if (o.landmark) p.put(o.landmark, 66, 40);
    for (const [x, y] of [[54, 49], [60, 49], [78, 49], [84, 49], [49, 58], [49, 80], [92, 58], [92, 80], [54, 92], [60, 92], [78, 92], [84, 92], [66, 49], [72, 92]]) if (stalls.length) { const k = p.pick(stalls); p.put(k, x, y, p.faceTo(k, x, y, 71, 71)); }
    for (const [a, wd] of R) { p.road([[3, a], [N - 5, a]], wd, M.stone); p.road([[a, 3], [a, N - 5]], wd, M.stone); }
    p.rect(55, 55, 33, 33, M.stone, 2);
    if (o.canal) { const cx = o.canal; p.water(cx, 2, 3, N - 4); for (const [y, wd] of R) p.bridge(cx, y, 3, wd); }
    p.forest(ok(o.forest), 14, 0.6);
    for (const [a, wd] of R) for (const side of [-1, 1]) { p.along('h', 6, N - 8, a, wd, side, houses, 1, .1); p.along('v', 6, N - 8, a, wd, side, houses, 1, .1); }
    p.scatter(houses, 160, 8, 8, N - 10, N - 10);   // nhà trong lòng các khu phố
    p.scatter(ok(o.trees), 200, 6, 6, N - 8, N - 8); p.scatter(ok(o.decor), 160, 6, 6, N - 8, N - 8);
    p.npc('ruong_chua_do', 62, 62); p.npc('chuong_quay', 80, 62); p.npc('tho_ren', 62, 80); p.npc('thuong_nhan', 80, 80);
    for (const [side, g] of Object.entries(o.gates || {})) { const gt = GATE[side]; p.portal(gt.at[0], gt.at[1], g[0], g[1], g[2], M.stone); }
    if (o.capitalGate) p.portal(48, N - 4, 'duongchau', o.capitalGate[0], o.capitalGate[1], M.stone);
    p.spawn = { x: 71, y: 76 };
    return p.finish();
  }
  const CITY = [
    { id: 'thanh_do', name: 'Phượng Hoàng Thành', seed: 201, canal: 43,
      houses: ['m20_nha_phoi_gom', 'm20_nha_tho_gom', 'm20_quan_com', 'm20_tra_quan', 'm21_khach_diem', 'm21_nha_dan', 'm21_quan_mi', 'm20_xuong_det', 'm21_xuong_den', 'm21_dinh_nghi'],
      stalls: ['m20_sap_bat_dia', 'm20_sap_do_an', 'm21_sap_dau', 'm21_sap_long_den', 'm21_sap_do_ngot'], forest: FR.plain, trees: ['m21_cay_lieu', 'kt2_cay_lieu', 'kt2_cay_moc_lan', 'm20_moc_huong', 'm21_cay_dau_qua'],
      decor: ['m21_gia_treo_den', 'm21_den_tru_do', 'm21_den_xanh_ngoc', 'kt1_den_long_pho', 'kt2_chau_mau_don', 'm20_cay_canh_chau', 'kt1_gieng_da'] },
    { id: 'bien_kinh', name: 'Huyền Vũ Thành', seed: 202, landmark: 'ht_dien_chau',
      houses: ['ht_phu_de', 'ht_nha_pho', 'pc_01', 'pc_02', 'ht_nha_pho', 'pc_01', 'ht_phu_de'],
      stalls: ['pc_05', 'kt1_sap_rau', 'kt1_sap_gom'], forest: FR.plain, trees: ['kt2_cay_lieu', 'kt2_cay_moc_lan', 'kt2_bui_truc', 'dq_cay_da'],
      decor: ['kt1_den_long_pho', 'kt2_chau_mau_don', 'kt2_bon_sen', 'kt1_gieng_da', 'kt1_thung_va_bao_hang', 'kt1_bien_hieu_go'] },
    { id: 'lam_an', name: 'Chu Tước Thành', seed: 203, canal: 92,
      houses: ['m23_nha_nghi', 'm23_tong_da', 'pc_01', 'pc_02', 'm21_khach_diem', 'm21_nha_dan', 'm23_kho_chung', 'pc_01', 'm21_xuong_ep'],
      stalls: ['m23_sap_ca', 'm23_quay_chao', 'pc_05', 'm21_sap_tra'], forest: FR.plain, trees: ['m21_cay_lieu', 'm23_lieu_bo_song', 'm17_cum_co', 'kt2_cay_lieu'],
      decor: ['m23_ke_ro', 'm23_gia_luoi', 'm21_gia_treo_den', 'm17_hang_hoa', 'kt1_den_long_pho', 'm23_coc_neo'] },
    { id: 'phuong_tuong', name: 'Bạch Hổ Thành', seed: 204, theme: 'snow',
      houses: ['m19_khach_diem', 'm19_nha_dan', 'm19_nha_tam_khoang', 'm19_quan_mi', 'm19_chuong_thu', 'm19_kho_cui', 'm19_nha_dan'],
      stalls: ['m19_sap_duoc_thao', 'm19_sap_rau_cu', 'm19_sap_tra_am', 'm19_sap_vai'], forest: FR.snow, trees: ['m19_cum_tung_tuyet', 'm19_mai_trang', 'm19_tre_moc_tuyet', 'tl_thong_tuyet'],
      decor: ['m19_xe_keo_hang', 'm19_den_va_bien_go', 'm19_bon_ngam_go', 'm19_khung_phoi_thao_duoc', 'm19_luong_sam'] },
  ];

  // ---------- SƠN MÔN (120×100): trục đá dọc từ cổng núi lên chính điện, sân nối sân ----------
  function sect(o) {
    const W = 120, H = 100, p = new PL.Place({ id: o.id, name: o.name, w: W, h: H, kind: 'sect', theme: o.theme, seed: o.seed, base: M.grass });
    const halls = ok(o.halls), stalls = ok(o.stalls), yard = ok(o.yard), deco = ok(o.deco), H_ = i => halls.length ? halls[i % halls.length] : null;
    // công trình đặt TRƯỚC khi lát sân để sân chỉ phủ nền, không nuốt chỗ của nhà
    p.put(o.hall, 8, 42, p.faceTo(o.hall, 8, 42, 52, 48));
    if (o.tower) p.put(o.tower, 50, 24);
    p.put(o.gate, 100, 46, false, true);
    [[24, 22, 1], [24, 66, 0], [50, 66, 1], [62, 22, 0], [58, 68, 1], [78, 26, 0], [76, 64, 1], [36, 8, 0], [70, 8, 1], [90, 10, 0], [36, 84, 1], [66, 84, 0], [92, 78, 1], [14, 78, 0], [14, 14, 1]].forEach(([x, y, f], i) => { if (H_(i)) p.put(H_(i), x, y, p.faceTo(H_(i), x, y, 52, 48)); });
    for (const [x, y] of [[86, 34], [86, 58], [92, 38], [92, 54], [96, 30], [96, 62]]) if (stalls.length) { const k = p.pick(stalls); p.put(k, x, y, p.faceTo(k, x, y, 74, 48)); }
    for (const [x, y] of [[32, 46], [32, 52], [28, 38], [28, 58], [60, 46], [66, 52], [44, 40], [44, 58]]) if (deco.length) p.put(p.pick(deco), x, y);   // lư hương/đèn đá giữa sân
    for (let i = 0; i < 16 && yard.length; i++) p.put(p.pick(yard), 62 + (i % 4) * 3, 72 + Math.floor(i / 4) * 2, p.r() < .5);
    p.npc('chuong_mon', 30, 48); p.npc('ruong_chua_do', 58, 44); p.npc('chuong_quay', 70, 52); p.npc('tho_ren', 66, 78);
    p.road([[14, 48], [W - 8, 48]], 2, M.stone); p.road([[52, 18], [52, 80]], 2, M.stone);
    p.rect(22, 34, 22, 30, M.stone, 2); p.rect(54, 40, 20, 18, M.stone, 2); p.rect(58, 70, 22, 14, M.stone, 2);
    if (o.pond) { p.water(16, 76, 22, 14); p.water(84, 12, 14, 10); }
    p.forest(ok(o.forest), 14, 0.6);
    p.scatter(halls, 60, 10, 10, 108, 90); p.scatter(yard.concat(deco), 90, 10, 10, 108, 90); p.scatter(stalls, 10, 10, 10, 108, 90);
    p.scatter(deco, 40, 10, 10, 108, 90); p.scatter(ok(o.trees), 120, 8, 8, 112, 92);
    p.portal(W - 3, 49, o.to[0], o.to[1], o.to[2], M.stone); p.clear(W - 6, 49, 2, M.stone);
    p.spawn = { x: W - 6, y: 49 };
    return p.finish({ sectId: o.sectId, req: o.sectReq ? { sect: o.sectReq } : undefined });
  }
  const SECT = [
    { id: 'son_mon_thieu_lam', name: 'Bồ Đề Thiền Viện', seed: 301, sectId: 'thieulam', sectReq: 'thieulam', city: 'lam_an', gate: 's',
      hall: 'm22_chinh_dien', tower: 'm22_thap_chuong', gate_: 'm22_son_mon', halls: ['m22_tang_kinh_cac', 'm22_vo_duong', 'm22_trai_duong', 'm22_nha_khach', 'm22_nha_kho'],
      yard: ['m22_gia_con_tap', 'm22_tru_go_tap', 'm22_trong_chua'], deco: ['m22_den_da', 'm22_dinh_huong', 'm22_tram_huong', 'm22_su_tu_da', 'm22_chuong_dong', 'm22_hoa_cuc'],
      stalls: ['m22_quan_chay', 'm22_sap_thao_duoc', 'm22_sap_tra', 'm22_sap_vat_tu'], forest: FR.mount, trees: ['m22_bach_qua', 'm22_tung_nui', 'm22_khom_truc', 'm22_da_reu'], pond: true },
    { id: 'son_mon_vo_dang', name: 'Thanh Hư Đạo Quán', seed: 302, sectId: 'vodang', sectReq: 'vodang', city: 'bien_kinh', gate: 'n',
      hall: 'vs_chinh_dien', gate_: 'vs_son_mon', halls: ['vs_dinh_thien', 'vs_gac_chuong', 'vs_thap_da'], yard: ['vs_lu_huong', 'm22_gia_con_tap'], deco: ['vs_den_da', 'vs_lu_huong', 'vs_duoc_thao'],
      stalls: ['m22_sap_thao_duoc', 'm22_sap_tra'], forest: ['vs_thong_nui', 'vs_mom_da', 'vs_thong_nui', 'm22_tung_nui'], trees: ['vs_thong_nui', 'vs_mom_da', 'vs_duoc_thao'], pond: true },
    { id: 'son_mon_cai_bang', name: 'Trúc Hải Tổng Đà', seed: 303, sectId: 'caibang', sectReq: 'caibang', city: 'lam_an', gate: 'e',
      hall: 'm23_tong_da', gate_: 'm23_cong_ben', halls: ['m23_nha_nghi', 'm23_kho_chung', 'm23_nha_luoi', 'm23_nha_cuu_te'], yard: ['m23_vo_san', 'm23_gia_gay_tap'], deco: ['m23_gia_luoi', 'm23_ke_ro', 'm23_ban_ghe_thap', 'm23_cot_co_vai', 'm23_vuon_rau'],
      stalls: ['m23_quay_chao', 'm23_sap_ca', 'm23_sap_dan', 'm23_quan_tra'], forest: FR.plain, trees: ['m23_lieu_bo_song', 'dq_bui_tre', 'dq_cay_da'], pond: true },
    { id: 'son_mon_nga_mi', name: 'Tịnh Liên Am', seed: 304, sectId: 'nga_mi', sectReq: 'nga_mi', city: 'lang_truc_lam', gate: 'n',
      hall: 'm22_tang_kinh_cac', gate_: 'm22_son_mon', halls: ['rt_choi_tre', 'rt_mieu_rung', 'm22_nha_khach'], yard: ['m22_gia_con_tap', 'm22_trong_chua'], deco: ['m22_hoa_cuc', 'm22_den_da', 'rt_duong_xi_va_hoa', 'm22_dinh_huong'],
      stalls: ['m22_sap_tra', 'm22_sap_thao_duoc'], forest: ['rt_bui_truc', 'rt_da_co_thu', 'dq_bui_tre', 'm22_tung_nui'], trees: ['m22_bach_qua', 'rt_bui_truc', 'dq_bui_tre'], pond: true },
    { id: 'son_mon_duong_mon', name: 'Ám Khí Bảo', seed: 305, sectId: 'duongmon', sectReq: 'duongmon', city: 'lang_ngu_ben', gate: 's',
      hall: 'rt_mieu_rung', gate_: 'm22_son_mon', halls: ['rt_choi_tre', 'm20_xuong_det', 'm22_nha_kho', 'm20_lo_gom'], yard: ['m22_gia_con_tap', 'm22_tru_go_tap'], deco: ['rt_duong_xi_va_hoa', 'm22_den_da', 'm20_khom_truc'],
      stalls: ['m20_sap_tra_kho', 'm20_sap_do_an'], forest: ['rt_bui_truc', 'dq_bui_tre', 'm20_khom_truc', 'rt_da_co_thu'], trees: ['rt_bui_truc', 'dq_bui_tre', 'm20_khom_truc'] },
    { id: 'son_mon_minh_giao', name: 'Quang Minh Hỏa Đỉnh', seed: 306, sectId: 'minhgiao', sectReq: 'minhgiao', city: 'thanh_do', gate: 's',
      hall: 'm22_vo_duong', tower: 'm22_thap_chuong', gate_: 'm22_son_mon', halls: ['m22_trai_duong', 'm22_nha_kho', 'm22_nha_khach'], yard: ['tl_gia_binh_khi', 'm22_gia_con_tap', 'm22_tru_go_tap', 'm22_trong_chua'], deco: ['m22_den_da', 'm22_su_tu_da', 'm22_chuong_dong'],
      stalls: ['m22_sap_vat_tu', 'm22_quan_chay'], forest: FR.mount, trees: ['m22_tung_nui', 'm22_bach_qua', 'm22_da_reu'] },
    { id: 'son_mon_ngu_doc', name: 'Thất Độc Giáo Cốc', seed: 307, sectId: 'ngudoc', sectReq: 'ngudoc', city: 'thanh_do', gate: 'n',
      hall: 'kn_dien_do', gate_: 'kn_cong_do', halls: ['kn_dien_do', 'm22_nha_kho', 'rt_choi_tre'], yard: ['kn_ruong_da', 'kn_gieng_can', 'kn_tru_da_nut'], deco: ['kn_den_da_co', 'kn_da_khac_vo', 'kn_duong_xi', 'kn_co_thu'],
      stalls: ['m22_sap_thao_duoc'], forest: ['kn_co_thu', 'kn_duong_xi', 'rt_da_co_thu', 'm22_tung_nui'], trees: ['kn_co_thu', 'rt_da_co_thu', 'kn_duong_xi'], pond: true },
    { id: 'son_mon_hoa_son', name: 'Tử Hà Kiếm Phong', seed: 308, sectId: 'hoason', sectReq: 'hoason', city: 'thanh_do', gate: 'n2',
      hall: 'm22_tang_kinh_cac', gate_: 'm22_son_mon', halls: ['m22_nha_khach', 'rt_choi_tre', 'm22_vo_duong'], yard: ['m22_trong_chua', 'm22_gia_con_tap'], deco: ['m22_hoa_cuc', 'rt_duong_xi_va_hoa', 'm22_den_da', 'kt2_bon_sen'],
      stalls: ['m22_sap_tra', 'm23_quay_chao'], forest: ['kt2_cay_lieu', 'kt2_cay_moc_lan', 'rt_bui_truc', 'dq_bui_tre'], trees: ['kt2_cay_moc_lan', 'kt2_cay_lieu', 'm22_bach_qua'], pond: true },
    { id: 'son_mon_co_mo', name: 'U Lan Cổ Mộ', seed: 309, sectId: 'como', sectReq: 'como', city: 'phuong_tuong', gate: 'n', theme: 'lava',
      hall: 'm18_den_da', gate_: 'm18_ngoai_mon_song', halls: ['m18_lo_ren', 'm18_den_da', 'm18_lo_ren'], yard: ['m18_dung_cu_ren', 'm18_thung_quang', 'm18_co_rach'], deco: ['m18_long_den_sat', 'm18_ban_tho_thap', 'm18_bia_da', 'm18_cum_tinh_the'],
      stalls: ['m18_thung_quang'], forest: ['m18_cum_hac_diem', 'm18_tung_kho', 'm18_vach_bazan', 'm18_cum_tinh_the'], trees: ['m18_tung_kho', 'm18_cum_hac_diem'] },
    { id: 'son_mon_con_lon', name: 'Thiên Trì Tuyết Đỉnh', seed: 310, sectId: 'conlon', sectReq: 'conlon', city: 'phuong_tuong', gate: 's', theme: 'snow',
      hall: 'tl_vo_duong', gate_: 'tl_cong_son_mon', tower: 'tl_gac_chuong', halls: ['tl_lo_ren', 'tl_vo_duong', 'tl_lo_ren'], yard: ['tl_coc_tap_vo', 'tl_gia_binh_khi', 'tl_de_ren'], deco: ['tl_den_da', 'tl_co_hac', 'tl_co_kho_va_da_tuyet'],
      stalls: ['m19_sap_tra_am', 'm19_sap_duoc_thao'], forest: FR.snow, trees: ['tl_thong_tuyet', 'm19_cum_tung_tuyet', 'tl_co_kho_va_da_tuyet'], pond: true },
  ];

  // ---------- nối đồ thị ----------
  function link(from, x, y, to, toX, toY) {
    const m = Maps[from], mat = m.safe ? 2 : 0;
    for (let j = y - 2; j <= y + 2; j++) for (let i = x - 2; i <= x + 2; i++) if (m.tiles[j] && m.tiles[j][i] !== undefined) m.tiles[j][i] = mat;
    m.tiles[y][x] = m.safe ? 2 : 1; m.portals.push({ x, y, to, toX, toY });
  }
  G.Places.link = link;
  const cityOf = id => CITY.find(c => c.id === id);
  // phía thành nối sang: thành -> {cổng: [đích, toX, toY]}
  const gates = { thanh_do: {}, bien_kinh: {}, lam_an: {}, phuong_tuong: {} };
  // Các nhánh thành theo vị trí thực trên địa đồ: D08 Bắc, D10 Đông Nam, D11 Tây Nam.
  const dcGate = { thanh_do: [[11, 46], 'e'], bien_kinh: [[17, 3], 's'], lam_an: [[33, 46], 'n'] };
  for (const [cid, [at, cside]] of Object.entries(dcGate)) {
    const [x, y] = at, back = [x <= 3 ? 6 : x >= 46 ? 43 : x, y <= 3 ? 6 : y >= 46 ? 43 : y];
    gates[cid][cside] = ['duongchau', ...back];
    link('duongchau', x, y, cid, ...GATE[cside].in);
  }
  gates.thanh_do.w = ['phuong_tuong', ...GATE.e.in]; gates.phuong_tuong.e = ['thanh_do', ...GATE.w.in];
  gates.phuong_tuong.w = ['bacthaonguyen', 56, 6];
  for (const s of SECT) {
    if (gates[s.city]) { s.to = [s.city, ...GATE[s.gate].in]; gates[s.city][s.gate] = [s.id, 114, 49]; }
    else s.to = [s.city, 46, s.gate === 'n' ? 6 : 89];
  }
  cityOf('phuong_tuong').capitalGate = [6, 28]; // D07: Bạch Hổ Thành; cổng phụ tránh các cổng sơn môn
  for (const c of CITY) { c.gates = gates[c.id]; city(c); }
  link('duongchau', 3, 28, 'phuong_tuong', 48, 137);
  for (const s of SECT) { s.gate = s.gate_ || s.gate; }
  // (cổng đã dùng ở trên; tên sprite cổng nằm ở gate_)
  for (const s of SECT) { const o = Object.assign({}, s, { gate: s.gate_ }); sect(o); }
  const ruralRoads = {
    lang_hoa_binh: [3, 11], lang_oc_dao: [3, 39], lang_truc_lam: [39, 3],
    lang_tuyet_linh: [25, 3], lang_ngu_ben: [39, 46],
  };
  for (const v of VOPT) {
    const [x, y] = ruralRoads[v.id], back = [x <= 3 ? 6 : x >= 46 ? 43 : x, y <= 3 ? 6 : y >= 46 ? 43 : y];
    const sect = SECT.find(s => s.city === v.id);
    const sectGate = sect && { x: 46, y: sect.gate === 'n' ? 3 : 92, to: sect.id };
    settlement(Object.assign({ toX: v.fx + 2, toY: v.fy, capitalX: back[0], capitalY: back[1], sectGate }, v));
    link(v.from, v.fx, v.fy, v.id, 6, 46);
    link('duongchau', x, y, v.id, 89, 46);
  }
  link('bacthaonguyen', 56, 6, 'phuong_tuong', 6, 35);
  Maps.phuong_tuong.portals.find(p => p.to === 'bacthaonguyen').toX = 53;
  Object.assign(G.Places, { VOPT, CITY, SECT });
})();
