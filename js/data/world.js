(function () {
  // Công thức dựng 5 thôn, 5 thành, 10 sơn môn từ G.Places. Chỉ chọn sprite nhìn chéo isometric, mỗi nơi một bộ riêng.
  const G = globalThis.Game, PL = G.Places, M = PL.MAT, Maps = G.Data.Maps;
  const ok = a => (a || []).filter(k => G.Data.Props[k]);   // bỏ id chưa đóng gói, tránh vỡ khi bộ sprite thay đổi
  const FR = PL.FOREST;

  // ---------- THÔN (48×48): đường chữ thập, quảng trường đất, nhà dọc đường, ruộng/sông tùy nơi ----------
  function village(o) {
    const p = new PL.Place({ id: o.id, name: o.name, w: 48, h: 48, kind: 'village', theme: o.theme, seed: o.seed, base: M.grass });
    const sq = [19, 19, 10, 9];
    p.road([[3, 23], [44, 23]], 2, M.dirt); p.road([[23, 7], [23, 40]], 2, M.dirt);
    p.rect(sq[0], sq[1], sq[2], sq[3], M.dirt, 2);
    if (o.river) { const [rx, ry, rw, rh] = o.river; p.water(rx, ry, rw, rh); p.bridge(rx, 23, rw, 2); }
    p.forest(ok(o.forest), 7, 0.55);
    const stalls = ok(o.stalls), houses = ok(o.houses);
    for (const [x, y] of [[sq[0] - 2, sq[1] + 1], [sq[0] + sq[2], sq[1] + 1], [sq[0] - 2, sq[1] + 6], [sq[0] + sq[2], sq[1] + 6]]) p.put(p.pick(stalls), x, y, p.r() < .5);
    for (const [d, a0, a1, at] of [['h', 4, 18, 23], ['h', 30, 44, 23], ['v', 8, 19, 23], ['v', 29, 40, 23]]) { p.along(d, a0, a1, at, 2, -1, houses, 2, .15); p.along(d, a0, a1, at, 2, 1, houses, 2, .15); }
    p.scatter(houses, 3, 6, 6, 42, 42);
    if (o.field) { const [fx, fy, fw, fh, k] = o.field; for (let y = fy; y < fy + fh; y++) for (let x = fx; x < fx + fw; x++) if ((x + y) % 2 === 0 && p.r() < .85) p.put(k, x, y); }
    p.scatter(ok(o.trees), 16, 5, 5, 43, 43);
    p.scatter(ok(o.decor), 22, 5, 5, 43, 43);
    p.npc('ruong_chua_do', sq[0] + 2, sq[1] + 2); p.npc('chuong_quay', sq[0] + sq[2] - 3, sq[1] + 2); p.npc('tho_ren', sq[0] + 2, sq[1] + sq[3] - 3); p.npc('thuong_nhan', sq[0] + sq[2] - 3, sq[1] + sq[3] - 3);
    p.portal(3, 23, o.from, o.toX, o.toY);
    p.spawn = { x: 6, y: 23 };
    return p.finish();
  }
  const VOPT = [
    { id: 'lang_hoa_binh', name: 'Làng Hòa Bình', seed: 101, from: 'huongthuy', fx: 6, fy: 6,
      houses: ['dq_nha_tranh', 'dq_nha_vach_dat', 'dq_nha_tranh', 'dq_kho_lua', 'dq_chuong_trau', 'dq_coi_xay_lua'],
      stalls: ['m20_sap_do_an', 'm20_sap_tra_kho', 'dq_choi_canh_ruong'], forest: FR.plain, trees: ['dq_cay_da', 'dq_bui_tre', 'dq_bui_tre', 'kt2_cay_lieu'],
      decor: ['dq_bu_nhin', 'dq_dong_rom', 'dq_xe_keo_thoc', 'dq_sap_phoi_lua', 'dq_bao_thoc', 'dq_gia_do_guong', 'dq_bo_co_hoa_dai', 'dq_cum_lau_say', 'dq_coi_gia_gao'],
      field: [30, 30, 13, 11, 'dq_khom_lua_chin'], river: [10, 2, 3, 44] },
    { id: 'lang_ngu_ben', name: 'Làng Chài Ngư Bến', seed: 102, from: 'bacthaonguyen', fx: 6, fy: 6,
      houses: ['m23_nha_nghi', 'm23_nha_luoi', 'm23_nha_cuu_te', 'm23_kho_chung', 'm23_tong_da'],
      stalls: ['m23_sap_ca', 'm23_quay_chao', 'm23_sap_dan', 'm23_quan_tra'], forest: FR.plain, trees: ['m23_lieu_bo_song', 'm17_cum_co', 'dq_bui_tre'],
      decor: ['m23_gia_luoi', 'm23_ke_ro', 'm23_vuon_rau', 'm23_vo_san', 'm23_coc_neo', 'm23_da_ben_bo', 'm23_ban_ghe_thap', 'm23_gia_gay_tap', 'm17_thung_troi', 'm17_hang_hoa', 'm17_rao_day'],
      river: [8, 2, 5, 44] },
    { id: 'lang_truc_lam', name: 'Làng Gốm Trúc Lâm', seed: 103, from: 'thanhthanh', fx: 6, fy: 6,
      houses: ['m20_nha_phoi_gom', 'm20_nha_tho_gom', 'm20_lo_gom', 'm20_xuong_det', 'rt_choi_tre'],
      stalls: ['m20_sap_bat_dia', 'm20_sap_do_an', 'm20_sap_tra_kho', 'm20_sap_vai_cham'], forest: ['dq_bui_tre', 'rt_bui_truc', 'm20_khom_truc', 'rt_da_co_thu', 'dq_bui_tre'], trees: ['m20_cay_dau', 'm20_moc_huong', 'm20_khom_truc', 'rt_bui_truc'],
      decor: ['m20_xe_bo', 'm20_khung_cui', 'm20_ban_xoay_gom', 'm20_ke_phoi_gom', 'm20_gia_phoi_vai', 'm20_hang_che', 'm20_cay_canh_chau'], field: [30, 30, 13, 11, 'm20_hang_che'] },
    { id: 'lang_tuyet_linh', name: 'Làng Tuyết Linh', seed: 104, theme: 'snow', from: 'tuyetson', fx: 6, fy: 6,
      houses: ['m19_nha_dan', 'm19_kho_cui', 'm19_chuong_thu', 'm19_nha_tam_khoang', 'm19_quan_mi'],
      stalls: ['m19_sap_duoc_thao', 'm19_sap_rau_cu', 'm19_sap_tra_am', 'm19_sap_vai'], forest: FR.snow, trees: ['m19_cum_tung_tuyet', 'm19_mai_trang', 'm19_tre_moc_tuyet'],
      decor: ['m19_xe_keo_hang', 'm19_khom_cu_cai', 'm19_luong_sam', 'm19_khung_phoi_thao_duoc', 'm19_bon_ngam_go', 'm19_den_va_bien_go'] },
    { id: 'lang_oc_dao', name: 'Làng Ốc Đảo', seed: 105, theme: 'sand', from: 'sa_mac', fx: 6, fy: 6,
      houses: ['m17_choi_mai_la', 'dq_nha_tranh', 'dq_kho_lua', 'm17_choi_mai_la'],
      stalls: ['m23_sap_dan', 'm23_quay_chao', 'm23_sap_do_kho'], forest: ['m17_cum_co', 'm17_cum_da_ngam', 'm17_vach_da', 'm17_cum_co'], trees: ['m17_cum_co', 'm17_cum_hoa_duong', 'm17_da_ven_bo'],
      decor: ['m17_thung_troi', 'm17_hang_hoa', 'm17_cot_neo', 'm17_co_hieu', 'm17_den_cam_tay', 'm17_rao_day'], river: [10, 2, 3, 44] },
  ];

  // ---------- THÀNH (72×72): lưới đại lộ lát đá, quảng trường giữa, kênh đào và công viên ----------
  const GATE = { w: { at: [3, 35], in: [6, 35] }, e: { at: [68, 35], in: [65, 35] }, n: { at: [35, 3], in: [35, 6] }, s: { at: [35, 68], in: [35, 65] } };
  function city(o) {
    const p = new PL.Place({ id: o.id, name: o.name, w: 72, h: 72, kind: 'city', theme: o.theme, seed: o.seed, base: M.grass });
    const houses = ok(o.houses), stalls = ok(o.stalls);
    if (o.landmark) p.put(o.landmark, 33, 21);
    for (const [x, y] of [[27, 25], [30, 25], [38, 25], [41, 25], [25, 29], [25, 40], [45, 29], [45, 40], [27, 45], [30, 45], [38, 45], [41, 45]]) if (stalls.length) p.put(p.pick(stalls), x, y, p.r() < .5);
    p.road([[3, 34], [66, 34]], 3, M.stone); p.road([[34, 3], [34, 66]], 3, M.stone);
    for (const a of [16, 52]) { p.road([[3, a], [66, a]], 2, M.stone); p.road([[a, 3], [a, 66]], 2, M.stone); }
    p.rect(27, 27, 17, 17, M.stone, 2);
    if (o.canal) {
      const cx = o.canal; p.water(cx, 2, 3, 68);
      for (const [y, wd] of [[16, 2], [34, 3], [52, 2]]) p.bridge(cx, y, 3, wd);
    }
    p.forest(ok(o.forest), 8, 0.6);
    for (const [y, wd] of [[16, 2], [34, 3], [52, 2]]) for (const side of [-1, 1]) p.along('h', 4, 66, y, wd, side, houses, 1, .12);
    for (const [x, wd] of [[16, 2], [34, 3], [52, 2]]) for (const side of [-1, 1]) p.along('v', 4, 66, x, wd, side, houses, 1, .12);
    p.scatter(ok(o.trees), 60, 4, 4, 68, 68); p.scatter(ok(o.decor), 40, 4, 4, 68, 68);
    p.npc('ruong_chua_do', 30, 31); p.npc('chuong_quay', 41, 31); p.npc('tho_ren', 30, 40); p.npc('thuong_nhan', 41, 40);
    for (const [side, g] of Object.entries(o.gates || {})) { const gt = GATE[side]; p.portal(gt.at[0], gt.at[1], g[0], g[1], g[2], M.stone); }
    p.spawn = { x: 35, y: 38 };
    return p.finish();
  }
  const CITY = [
    { id: 'thanh_do', name: 'Thành Đô', seed: 201, canal: 24,
      houses: ['m20_nha_phoi_gom', 'm20_nha_tho_gom', 'm20_quan_com', 'm20_tra_quan', 'm21_khach_diem', 'm21_nha_dan', 'm21_quan_mi', 'm20_xuong_det', 'm21_xuong_den', 'm21_dinh_nghi'],
      stalls: ['m20_sap_bat_dia', 'm20_sap_do_an', 'm21_sap_dau', 'm21_sap_long_den', 'm21_sap_do_ngot'], forest: FR.plain, trees: ['m21_cay_lieu', 'kt2_cay_lieu', 'kt2_cay_moc_lan', 'm20_moc_huong', 'm21_cay_dau_qua'],
      decor: ['m21_gia_treo_den', 'm21_den_tru_do', 'm21_den_xanh_ngoc', 'kt1_den_long_pho', 'kt2_chau_mau_don', 'm20_cay_canh_chau', 'kt1_gieng_da'] },
    { id: 'bien_kinh', name: 'Biện Kinh', seed: 202, landmark: 'ht_dien_chau',
      houses: ['ht_phu_de', 'ht_nha_pho', 'pc_01', 'pc_02', 'ht_nha_pho', 'pc_01', 'ht_phu_de'],
      stalls: ['pc_05', 'kt1_sap_rau', 'kt1_sap_gom'], forest: FR.plain, trees: ['kt2_cay_lieu', 'kt2_cay_moc_lan', 'kt2_bui_truc', 'dq_cay_da'],
      decor: ['kt1_den_long_pho', 'kt2_chau_mau_don', 'kt2_bon_sen', 'kt1_gieng_da', 'kt1_thung_va_bao_hang', 'kt1_bien_hieu_go'] },
    { id: 'lam_an', name: 'Lâm An', seed: 203, canal: 44,
      houses: ['m23_nha_nghi', 'm23_tong_da', 'pc_01', 'pc_02', 'm21_khach_diem', 'm21_nha_dan', 'm23_kho_chung', 'pc_01', 'm21_xuong_ep'],
      stalls: ['m23_sap_ca', 'm23_quay_chao', 'pc_05', 'm21_sap_tra'], forest: FR.plain, trees: ['m21_cay_lieu', 'm23_lieu_bo_song', 'm17_cum_co', 'kt2_cay_lieu'],
      decor: ['m23_ke_ro', 'm23_gia_luoi', 'm21_gia_treo_den', 'm17_hang_hoa', 'kt1_den_long_pho', 'm23_coc_neo'] },
    { id: 'phuong_tuong', name: 'Phượng Tường', seed: 204, theme: 'snow',
      houses: ['m19_khach_diem', 'm19_nha_dan', 'm19_nha_tam_khoang', 'm19_quan_mi', 'm19_chuong_thu', 'm19_kho_cui', 'm19_nha_dan'],
      stalls: ['m19_sap_duoc_thao', 'm19_sap_rau_cu', 'm19_sap_tra_am', 'm19_sap_vai'], forest: FR.snow, trees: ['m19_cum_tung_tuyet', 'm19_mai_trang', 'm19_tre_moc_tuyet', 'tl_thong_tuyet'],
      decor: ['m19_xe_keo_hang', 'm19_den_va_bien_go', 'm19_bon_ngam_go', 'm19_khung_phoi_thao_duoc', 'm19_luong_sam'] },
  ];

  // ---------- SƠN MÔN (60×50): trục đá dọc từ cổng núi lên chính điện, sân nối sân ----------
  function sect(o) {
    const p = new PL.Place({ id: o.id, name: o.name, w: 60, h: 50, kind: 'sect', theme: o.theme, seed: o.seed, base: M.grass });
    const halls = ok(o.halls), stalls = ok(o.stalls), yard = ok(o.yard), deco = ok(o.deco), H = i => halls.length ? halls[i % halls.length] : null;
    // công trình đặt TRƯỚC khi lát sân để sân chỉ phủ nền, không nuốt chỗ của nhà
    p.put(o.hall, 4, 21);
    if (o.tower) p.put(o.tower, 25, 12);
    p.put(o.gate, 50, 23, false, true);
    [[12, 11, 1], [12, 33, 0], [25, 33, 1], [31, 11, 0], [29, 34, 1], [39, 13, 0], [38, 32, 1]].forEach(([x, y, f], i) => { if (H(i)) p.put(H(i), x, y, !!f); });
    for (const [x, y] of [[43, 17], [43, 29], [46, 19], [46, 27]]) if (stalls.length) p.put(p.pick(stalls), x, y, p.r() < .5);
    for (const [x, y] of [[16, 23], [16, 26], [14, 19], [14, 29], [30, 23], [33, 26]]) if (deco.length) p.put(p.pick(deco), x, y);   // lư hương/đèn đá giữa sân
    for (let i = 0; i < 9 && yard.length; i++) p.put(p.pick(yard), 31 + (i % 3) * 3, 36 + Math.floor(i / 3) * 2, p.r() < .5);
    p.road([[7, 24], [52, 24]], 2, M.stone);
    p.rect(11, 17, 11, 15, M.stone, 2); p.rect(27, 20, 10, 9, M.stone, 2); p.rect(29, 35, 11, 7, M.stone, 2);
    if (o.pond) p.water(8, 38, 11, 7);
    p.forest(ok(o.forest), 9, 0.6);
    p.scatter(deco, 16, 6, 6, 54, 44); p.scatter(ok(o.trees), 40, 6, 6, 54, 44);
    p.npc('chuong_mon', 15, 24); p.npc('ruong_chua_do', 29, 22); p.npc('chuong_quay', 35, 26); p.npc('tho_ren', 33, 33);
    p.portal(57, 24, o.to[0], o.to[1], o.to[2], M.stone); p.clear(54, 24, 2, M.stone);
    p.spawn = { x: 54, y: 24 };
    return p.finish({ sectId: o.sectId, req: o.sectReq ? { sect: o.sectReq } : undefined });
  }
  const SECT = [
    { id: 'son_mon_thieu_lam', name: 'Thiếu Lâm Tự', seed: 301, sectId: 'thieulam', sectReq: 'thieulam', city: 'bien_kinh', gate: 'e',
      hall: 'm22_chinh_dien', tower: 'm22_thap_chuong', gate_: 'm22_son_mon', halls: ['m22_tang_kinh_cac', 'm22_vo_duong', 'm22_trai_duong', 'm22_nha_khach', 'm22_nha_kho'],
      yard: ['m22_gia_con_tap', 'm22_tru_go_tap', 'm22_trong_chua'], deco: ['m22_den_da', 'm22_dinh_huong', 'm22_tram_huong', 'm22_su_tu_da', 'm22_chuong_dong', 'm22_hoa_cuc'],
      stalls: ['m22_quan_chay', 'm22_sap_thao_duoc', 'm22_sap_tra', 'm22_sap_vat_tu'], forest: FR.mount, trees: ['m22_bach_qua', 'm22_tung_nui', 'm22_khom_truc', 'm22_da_reu'], pond: true },
    { id: 'son_mon_vo_dang', name: 'Võ Đang Sơn', seed: 302, sectId: 'vodang', sectReq: 'vodang', city: 'duongchau', gate: 'e1',
      hall: 'vs_chinh_dien', gate_: 'vs_son_mon', halls: ['vs_dinh_thien', 'vs_gac_chuong', 'vs_thap_da'], yard: ['vs_lu_huong', 'm22_gia_con_tap'], deco: ['vs_den_da', 'vs_lu_huong', 'vs_duoc_thao'],
      stalls: ['m22_sap_thao_duoc', 'm22_sap_tra'], forest: ['vs_thong_nui', 'vs_mom_da', 'vs_thong_nui', 'm22_tung_nui'], trees: ['vs_thong_nui', 'vs_mom_da', 'vs_duoc_thao'], pond: true },
    { id: 'son_mon_cai_bang', name: 'Cái Bang Tổng Đà', seed: 303, sectId: 'caibang', sectReq: 'caibang', city: 'duongchau', gate: 'e2',
      hall: 'm23_tong_da', gate_: 'm23_cong_ben', halls: ['m23_nha_nghi', 'm23_kho_chung', 'm23_nha_luoi', 'm23_nha_cuu_te'], yard: ['m23_vo_san', 'm23_gia_gay_tap'], deco: ['m23_gia_luoi', 'm23_ke_ro', 'm23_ban_ghe_thap', 'm23_cot_co_vai', 'm23_vuon_rau'],
      stalls: ['m23_quay_chao', 'm23_sap_ca', 'm23_sap_dan', 'm23_quan_tra'], forest: FR.plain, trees: ['m23_lieu_bo_song', 'dq_bui_tre', 'dq_cay_da'], pond: true },
    { id: 'son_mon_nga_mi', name: 'Nga Mi Sơn', seed: 304, sectId: 'nga_mi', sectReq: 'nga_mi', city: 'thanh_do', gate: 'n',
      hall: 'm22_tang_kinh_cac', gate_: 'm22_son_mon', halls: ['rt_choi_tre', 'rt_mieu_rung', 'm22_nha_khach'], yard: ['m22_gia_con_tap', 'm22_trong_chua'], deco: ['m22_hoa_cuc', 'm22_den_da', 'rt_duong_xi_va_hoa', 'm22_dinh_huong'],
      stalls: ['m22_sap_tra', 'm22_sap_thao_duoc'], forest: ['rt_bui_truc', 'rt_da_co_thu', 'dq_bui_tre', 'm22_tung_nui'], trees: ['m22_bach_qua', 'rt_bui_truc', 'dq_bui_tre'], pond: true },
    { id: 'son_mon_duong_mon', name: 'Đường Môn Bảo', seed: 305, sectId: 'duongmon', sectReq: 'duongmon', city: 'thanh_do', gate: 's',
      hall: 'rt_mieu_rung', gate_: 'm22_son_mon', halls: ['rt_choi_tre', 'm20_xuong_det', 'm22_nha_kho', 'm20_lo_gom'], yard: ['m22_gia_con_tap', 'm22_tru_go_tap'], deco: ['rt_duong_xi_va_hoa', 'm22_den_da', 'm20_khom_truc'],
      stalls: ['m20_sap_tra_kho', 'm20_sap_do_an'], forest: ['rt_bui_truc', 'dq_bui_tre', 'm20_khom_truc', 'rt_da_co_thu'], trees: ['rt_bui_truc', 'dq_bui_tre', 'm20_khom_truc'] },
    { id: 'son_mon_thien_vuong', name: 'Thiên Vương Bang', seed: 306, sectId: 'thienvuong', city: 'bien_kinh', gate: 'w',
      hall: 'm22_vo_duong', tower: 'm22_thap_chuong', gate_: 'm22_son_mon', halls: ['m22_trai_duong', 'm22_nha_kho', 'm22_nha_khach'], yard: ['tl_gia_binh_khi', 'm22_gia_con_tap', 'm22_tru_go_tap', 'm22_trong_chua'], deco: ['m22_den_da', 'm22_su_tu_da', 'm22_chuong_dong'],
      stalls: ['m22_sap_vat_tu', 'm22_quan_chay'], forest: FR.mount, trees: ['m22_tung_nui', 'm22_bach_qua', 'm22_da_reu'] },
    { id: 'son_mon_ngu_doc', name: 'Ngũ Độc Giáo', seed: 307, sectId: 'ngudoc', city: 'lam_an', gate: 'w',
      hall: 'kn_dien_do', gate_: 'kn_cong_do', halls: ['kn_dien_do', 'm22_nha_kho', 'rt_choi_tre'], yard: ['kn_ruong_da', 'kn_gieng_can', 'kn_tru_da_nut'], deco: ['kn_den_da_co', 'kn_da_khac_vo', 'kn_duong_xi', 'kn_co_thu'],
      stalls: ['m22_sap_thao_duoc'], forest: ['kn_co_thu', 'kn_duong_xi', 'rt_da_co_thu', 'm22_tung_nui'], trees: ['kn_co_thu', 'rt_da_co_thu', 'kn_duong_xi'], pond: true },
    { id: 'son_mon_thuy_yen', name: 'Thúy Yên Môn', seed: 308, sectId: 'thuyyen', city: 'lam_an', gate: 'e',
      hall: 'm22_tang_kinh_cac', gate_: 'm22_son_mon', halls: ['m22_nha_khach', 'rt_choi_tre', 'm22_vo_duong'], yard: ['m22_trong_chua', 'm22_gia_con_tap'], deco: ['m22_hoa_cuc', 'rt_duong_xi_va_hoa', 'm22_den_da', 'kt2_bon_sen'],
      stalls: ['m22_sap_tra', 'm23_quay_chao'], forest: ['kt2_cay_lieu', 'kt2_cay_moc_lan', 'rt_bui_truc', 'dq_bui_tre'], trees: ['kt2_cay_moc_lan', 'kt2_cay_lieu', 'm22_bach_qua'], pond: true },
    { id: 'son_mon_thien_nhan', name: 'Thiên Nhẫn Giáo', seed: 309, sectId: 'thiennhan', city: 'phuong_tuong', gate: 'n', theme: 'lava',
      hall: 'm18_den_da', gate_: 'm18_ngoai_mon_song', halls: ['m18_lo_ren', 'm18_den_da', 'm18_lo_ren'], yard: ['m18_dung_cu_ren', 'm18_thung_quang', 'm18_co_rach'], deco: ['m18_long_den_sat', 'm18_ban_tho_thap', 'm18_bia_da', 'm18_cum_tinh_the'],
      stalls: ['m18_thung_quang'], forest: ['m18_cum_hac_diem', 'm18_tung_kho', 'm18_vach_bazan', 'm18_cum_tinh_the'], trees: ['m18_tung_kho', 'm18_cum_hac_diem'] },
    { id: 'son_mon_con_lon', name: 'Côn Lôn Phái', seed: 310, sectId: 'conlon', city: 'phuong_tuong', gate: 's', theme: 'snow',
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
  // cổng của Dương Châu (bản đồ cũ 50×50): hướng -> [vị trí cổng, chỗ đứng khi quay về]
  const DC = { w: [[2, 25], [5, 25]], n: [[25, 2], [25, 5]], s: [[25, 47], [25, 44]], e1: [[47, 12], [44, 12]], e2: [[47, 38], [44, 38]] };
  const cityOf = id => CITY.find(c => c.id === id);
  // phía thành nối sang: thành -> {cổng: [đích, toX, toY]}
  const gates = { thanh_do: {}, bien_kinh: {}, lam_an: {}, phuong_tuong: {} };
  const dcGate = { thanh_do: ['w', 'e'], bien_kinh: ['n', 's'], lam_an: ['s', 'n'] };   // [cổng bên Dương Châu, cổng bên thành]
  for (const [cid, [dside, cside]] of Object.entries(dcGate)) {
    gates[cid][cside] = ['duongchau', ...DC[dside][1]];
    link('duongchau', ...DC[dside][0], cid, ...GATE[cside].in);
  }
  gates.thanh_do.w = ['phuong_tuong', ...GATE.e.in]; gates.phuong_tuong.e = ['thanh_do', ...GATE.w.in];
  gates.phuong_tuong.w = ['bacthaonguyen', 56, 6];
  for (const s of SECT) {
    if (s.city === 'duongchau') { s.to = ['duongchau', ...DC[s.gate][1]]; link('duongchau', ...DC[s.gate][0], s.id, 54, 24); }
    else { s.to = [s.city, ...GATE[s.gate].in]; gates[s.city][s.gate] = [s.id, 54, 24]; }
  }
  for (const c of CITY) { c.gates = gates[c.id]; city(c); }
  for (const s of SECT) { s.gate = s.gate_ || s.gate; }
  // (cổng đã dùng ở trên; tên sprite cổng nằm ở gate_)
  for (const s of SECT) { const o = Object.assign({}, s, { gate: s.gate_ }); sect(o); }
  for (const v of VOPT) { village(Object.assign({ toX: v.fx + 2, toY: v.fy }, v)); link(v.from, v.fx, v.fy, v.id, 6, 23); }
  link('bacthaonguyen', 56, 6, 'phuong_tuong', 6, 35);
  Maps.phuong_tuong.portals.find(p => p.to === 'bacthaonguyen').toX = 53;
  Object.assign(G.Places, { VOPT, CITY, SECT });
})();
