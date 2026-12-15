(function () {
  const G = globalThis.Game;
  const m = (id, name, level, element, drops) => Object.assign({ id, name, level, element, aggroRange: 4 + (level > 20 ? 2 : 0), speed: 1.6 + level * 0.02, drops }, G.Balance.monster(level));   // máu / sát thương / EXP / tiền: data/balance.js
  const list = [
    m('heo_trang', 'Heo Trắng', 1, 'tho', [{ item: 'hp_potion', rate: 0.15 }, { item: 'giay_co', rate: 0.03 }]),
    m('nhim_gai', 'Nhím Gai', 8, 'moc', [{ item: 'hp_potion', rate: 0.16 }, { item: 'giay_co', rate: 0.04 }]),
    m('soi_xam', 'Sói Xám', 5, 'kim', [{ item: 'hp_potion', rate: 0.2 }, { item: 'nhan_dong', rate: 0.05 }]),
    m('gau_meo', 'Gấu Mèo', 10, 'moc', [{ item: 'mp_potion', rate: 0.2 }, { item: 'kiem_kim', rate: 0.03 }, { item: 'manh_sach_ren', rate: 0.2 }]),
    m('ran_doc', 'Rắn Độc', 18, 'thuy', [{ item: 'huyen_tinh', rate: 0.15 }, { item: 'mu_sat', rate: 0.04 }]),
    m('hac_ho', 'Hắc Hổ', 25, 'hoa', [{ item: 'huyen_tinh', rate: 0.2 }, { item: 'dao_moc', rate: 0.03 }, { item: 'ruong_dong_sat', rate: 0.05 }]),
    m('linh_duong', 'Linh Dương Thảo Nguyên', 29, 'moc', [{ item: 'hp_potion', rate: 0.24 }, { item: 'huyen_tinh', rate: 0.12 }]),
    m('son_tac', 'Sơn Tặc', 32, 'kim', [{ item: 'ruong_hong_anh', rate: 0.04 }, { item: 'giay_van_ly', rate: 0.04 }, { item: 'ngoc_lo_hoan_lau', rate: 0.1 }]),
    m('moc_nhan', 'Mộc Nhân Trận', 38, 'moc', [{ item: 'ao_giap', rate: 0.03 }, { item: 'nhan_bac', rate: 0.05 }, { item: 'huyen_tinh', rate: 0.25 }]),
    m('soi_den', 'Sói Đen', 42, 'thuy', [{ item: 'huyen_tinh', rate: 0.25 }, { item: 'dao_tho', rate: 0.02 }, { item: 'manh_sach_ren', rate: 0.25 }]),
    m('gau_den', 'Gấu Đen', 46, 'tho', [{ item: 'ruong_dong_sat', rate: 0.06 }, { item: 'mp_potion', rate: 0.3 }, { item: 'giay_van_ly', rate: 0.04 }]),
    m('thach_quy', 'Thạch Quy', 44, 'tho', [{ item: 'huyen_tinh', rate: 0.23 }, { item: 'ruong_dong_sat', rate: 0.06 }]),
    m('bach_vien', 'Sơn Viên', 52, 'kim', [{ item: 'hp_potion', rate: 0.28 }, { item: 'manh_sach_ren', rate: 0.22 }]),
    m('thich_khach', 'Thích Khách', 50, 'kim', [{ item: 'nhan_bac', rate: 0.06 }, { item: 'ruong_hong_anh', rate: 0.05 }, { item: 'huyen_tinh', rate: 0.25 }]),
    m('ho_tuyet', 'Hổ Tuyết', 58, 'thuy', [{ item: 'ruong_hong_anh', rate: 0.07 }, { item: 'kiem_thai_cuc', rate: 0.02 }, { item: 'huyen_tinh', rate: 0.3 }]),
    m('bang_bao', 'Băng Báo', 64, 'thuy', [{ item: 'huyen_tinh', rate: 0.3 }, { item: 'ruong_hong_anh', rate: 0.07 }]),
    m('mang_xa', 'Mãng Xà', 62, 'moc', [{ item: 'ngoc_lo_hoan_lau', rate: 0.12 }, { item: 'huyen_tinh', rate: 0.3 }, { item: 'bao_long_van', rate: 0.05 }]),
    m('bang_nhan', 'Băng Nhân', 66, 'thuy', [{ item: 'kiem_thai_cuc', rate: 0.03 }, { item: 'ruong_hong_anh', rate: 0.08 }, { item: 'ngoc_lo_hoan_lau', rate: 0.15 }]),
    // Kim Sa Cổ Đạo (Lv70-80) và Xích Viêm Cốc (Lv80-90)
    m('bo_cap', 'Bọ Cạp Sa Mạc', 70, 'hoa', [{ item: 'huyen_tinh', rate: 0.3 }, { item: 'ruong_hong_anh', rate: 0.08 }, { item: 'ngoc_lo_hoan_lau', rate: 0.15 }]),
    m('sa_bao', 'Sa Báo', 76, 'kim', [{ item: 'huyen_tinh', rate: 0.31 }, { item: 'ruong_hong_anh', rate: 0.09 }]),
    m('xac_uop', 'Xác Ướp Cổ Mộ', 73, 'tho', [{ item: 'huyen_tinh', rate: 0.3 }, { item: 'ruong_hong_anh', rate: 0.09 }, { item: 'ngoc_lo_hoan_lau', rate: 0.15 }]),
    m('sa_tac', 'Sa Mạc Đạo Tặc', 75, 'kim', [{ item: 'ruong_hong_anh', rate: 0.1 }, { item: 'huyen_tinh', rate: 0.3 }, { item: 'ngoc_lo_hoan_lau', rate: 0.16 }]),
    m('sa_xa', 'Kim Sa Cự Xà', 78, 'moc', [{ item: 'ruong_hong_anh', rate: 0.1 }, { item: 'huyen_tinh', rate: 0.32 }, { item: 'ngoc_lo_hoan_lau', rate: 0.16 }]),
    m('hoa_xa', 'Hỏa Xà', 82, 'hoa', [{ item: 'ruong_hong_anh', rate: 0.11 }, { item: 'huyen_tinh', rate: 0.35 }, { item: 'ngoc_lo_hoan_lau', rate: 0.18 }]),
    m('hoa_lang', 'Hỏa Lang', 84, 'hoa', [{ item: 'ruong_hong_anh', rate: 0.11 }, { item: 'huyen_tinh', rate: 0.35 }, { item: 'ngoc_lo_hoan_lau', rate: 0.18 }]),
    m('viem_tich', 'Viêm Tích', 85, 'hoa', [{ item: 'huyen_tinh', rate: 0.35 }, { item: 'ruong_hong_anh', rate: 0.1 }]),
    m('viem_long', 'Ấu Viêm Long', 89, 'hoa', [{ item: 'huyen_tinh', rate: 0.38 }, { item: 'ruong_hong_anh', rate: 0.12 }, { item: 'ngoc_lo_hoan_lau', rate: 0.16 }]),
    m('dung_nham', 'Dung Nham Cự Nhân', 87, 'tho', [{ item: 'ruong_hong_anh', rate: 0.12 }, { item: 'huyen_tinh', rate: 0.38 }, { item: 'ngoc_lo_hoan_lau', rate: 0.2 }]),
    m('ma_tuong', 'Ma Tướng Hỏa Ngục', 90, 'hoa', [{ item: 'ruong_hong_anh', rate: 0.12 }, { item: 'huyen_tinh', rate: 0.4 }, { item: 'ngoc_lo_hoan_lau', rate: 0.2 }]),
    m('linh_ho_rung', 'Linh Hồ Lục Diệp', 14, 'moc', [{ item: 'hp_potion', rate: 0.2 }, { item: 'huyen_tinh', rate: 0.1 }]),
    m('nhen_doc', 'Độc Chu Lâm', 22, 'moc', [{ item: 'mp_potion', rate: 0.22 }, { item: 'huyen_tinh', rate: 0.18 }]),
    m('ngua_hoang', 'Ngựa Hoang Thương Lãng', 27, 'tho', [{ item: 'hp_potion', rate: 0.24 }, { item: 'huyen_tinh', rate: 0.13 }]),
    m('thao_nguyen_cuu', 'Bàn Giác Cừu', 34, 'tho', [{ item: 'hp_potion', rate: 0.24 }, { item: 'huyen_tinh', rate: 0.18 }]),
    m('son_quy', 'Sơn Quỷ Rêu Phong', 47, 'tho', [{ item: 'ruong_dong_sat', rate: 0.07 }, { item: 'huyen_tinh', rate: 0.24 }]),
    m('kiem_linh', 'Kiếm Linh Cổ Thành', 53, 'kim', [{ item: 'kiem_thai_cuc', rate: 0.02 }, { item: 'huyen_tinh', rate: 0.27 }]),
    m('bang_ho', 'Băng Hồ', 59, 'thuy', [{ item: 'hp_potion', rate: 0.28 }, { item: 'huyen_tinh', rate: 0.29 }]),
    m('tuyet_yeu', 'Tuyết Yêu', 67, 'thuy', [{ item: 'ruong_hong_anh', rate: 0.07 }, { item: 'huyen_tinh', rate: 0.3 }]),
    m('sa_trung', 'Sa Trùng Giáp Vàng', 72, 'tho', [{ item: 'huyen_tinh', rate: 0.3 }, { item: 'ruong_hong_anh', rate: 0.08 }]),
    m('linh_mieu_sa_mac', 'Linh Miêu Sa Mạc', 77, 'kim', [{ item: 'huyen_tinh', rate: 0.32 }, { item: 'ruong_hong_anh', rate: 0.09 }]),
    m('hoa_bien', 'Hỏa Biến Tích', 83, 'hoa', [{ item: 'huyen_tinh', rate: 0.35 }, { item: 'ruong_hong_anh', rate: 0.1 }]),
    m('hoa_vien', 'Hỏa Viên', 88, 'hoa', [{ item: 'huyen_tinh', rate: 0.38 }, { item: 'ruong_hong_anh', rate: 0.12 }]),
  ];
  // quái mới của bãi săn thôn/thành/sơn môn (data/field-monsters.js): phần thưởng tăng theo cấp
  for (const f of G.Data.FieldMonsterDefs || []) list.push(Object.assign(m(f.id, f.name, f.level, f.element, G.Balance.drops(f.level)), { field: f.field, band: f.band, art: f.art }));
  // ngọc khảm: quái cấp cao rơi ngọc cấp cao hơn
  const GEMK = ['do', 'lam', 'luc', 'tim', 'vang'];
  list.forEach((x, i) => { if (x.level >= 5) x.drops.push({ item: `ngoc_${GEMK[i % 5]}_${x.level >= 55 ? 3 : x.level >= 30 ? 2 : 1}`, rate: x.level >= 55 ? 0.06 : 0.1 }); });
  // trang bị rơi: mỗi quái rơi tối đa 5 món thường (không thuộc bộ) có cấp trong [cấp quái − 15, cấp quái + 5], xoay vòng theo thứ tự quái để mọi món đều có nguồn rơi (bộ trang bị chỉ do trùm rơi)
  const GB = G.Data.GearByTier || {}, GEARTYPES = ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'], pool = Object.values(G.Data.Items).filter(i => GEARTYPES.includes(i.type) && !i.set && (i.reqLevel || 1) >= 1).sort((a, b) => a.reqLevel - b.reqLevel || (a.id < b.id ? -1 : 1));
  const cover = {};
  [...list].sort((a, b) => a.level - b.level || (a.id < b.id ? -1 : 1)).forEach((x, j) => {
    const cand = pool.filter(i => i.reqLevel >= x.level - 15 && i.reqLevel <= x.level + 5), have = new Set(x.drops.map(d => d.item));
    const order = cand.map((i, k) => cand[(j * 3 + k) % cand.length]).sort((a, b) => (cover[a.id] || 0) - (cover[b.id] || 0));   // món còn ít nguồn rơi được ưu tiên, để mọi món đều rơi ra được
    for (let k = 0, n = 0; k < order.length && n < 5; k++) { const i = order[k]; if (have.has(i.id)) continue; have.add(i.id); n++; cover[i.id] = (cover[i.id] || 0) + 1; x.drops.push({ item: i.id, rate: Math.round(G.Balance.gearRate(x.level, i.reqLevel <= x.level) * 1000) / 1000 }); }
  });
  for (const x of list) x.drops = x.drops.filter(d => G.Data.Items[d.item].type !== 'potion');   // quái không rơi thuốc: thuốc mua ở cửa hàng
  G.Data.Monsters = Object.fromEntries(list.map(x => [x.id, x]));
  G.Data.Bosses = {
    thach_quy_vuong: { id: 'thach_quy_vuong', name: 'Thạch Quy Vương', level: 27, element: 'tho', hp: 30000, dmg: 65, exp: 4000, luong: 2600, drops: [{ item: 'huyen_tinh', rate: 0.7 }, { item: 'ruong_dong_sat', rate: 1 }, { item: 'nhan_dong', rate: 0.5 }] },
    hac_phong: { id: 'hac_phong', name: 'Hắc Phong Trại Chủ', level: 35, element: 'hoa', hp: 60000, dmg: 120, exp: 8000, luong: 5000, drops: [{ item: 'kiem_thuy', rate: 0.5 }, { item: 'ruong_hong_anh', rate: 1 }, { item: 'ngua_xich_tho', rate: 0.3 }] },
    thanh_thanh: { id: 'thanh_thanh', name: 'Thúy Vân Kiếm Chủ', level: 55, element: 'kim', hp: 110000, dmg: 210, exp: 20000, luong: 12000, drops: [{ item: 'kiem_thai_cuc', rate: 0.4 }, { item: 'ruong_hong_anh', rate: 1 }, { item: 'nhan_bac', rate: 0.5 }] },
    tuyet_son: { id: 'tuyet_son', name: 'Hàn Ngọc Lão Yêu', level: 70, element: 'thuy', hp: 160000, dmg: 300, exp: 40000, luong: 25000, drops: [{ item: 'kiem_thai_cuc', rate: 0.6 }, { item: 'ruong_hong_anh', rate: 1 }, { item: 'ngua_bach_long', rate: 0.2 }] },
    sa_vuong: { id: 'sa_vuong', name: 'Sa Mạc Vương', level: 78, element: 'kim', hp: 175000, dmg: 320, exp: 70000, luong: 40000, drops: [{ item: 'ruong_hong_anh', rate: 1 }, { item: 'nhan_long_mach', rate: 0.3 }, { item: 'long_nha_boi', rate: 0.3 }] },
    long_de: { id: 'long_de', name: 'Hỏa Long Đế', level: 90, element: 'hoa', hp: 260000, dmg: 400, exp: 140000, luong: 80000, drops: [{ item: 'ruong_hong_anh', rate: 1 }, { item: 'thien_tinh_boi', rate: 0.3 }, { item: 'ngua_bach_long', rate: 0.4 }] },
  };
  for (const b of Object.values(G.Data.Bosses)) { Object.assign(b, G.Balance.boss(b.level)); b.drops.push({ item: 'trung_thu_cung', rate: 0.5 }); }   // máu / sát thương trùm: data/balance.js
  // boss rơi trọn bộ trang bị cùng bậc (tỉ lệ cao hơn quái thường)
  const BOSSSET = { thach_quy_vuong: 'tran_phai', hac_phong: 'huyen_thiet', thanh_thanh: 'long_van', tuyet_son: 'hac_long', sa_vuong: 'cuu_thien', long_de: 'thien_menh' };
  for (const [bid, sid] of Object.entries(BOSSSET)) for (const id of (G.Data.Sets[sid] || { pieces: [] }).pieces) G.Data.Bosses[bid].drops.push({ item: id, rate: 0.2 });
  G.Data.Bosses.tuyet_son.drops.push({ item: 'dao_tuyet_phach', rate: 0.25 });
  G.Data.Bosses.sa_vuong.drops.push({ item: 'con_cuu_thien', rate: 0.25 });
  G.Data.Bosses.long_de.drops.push({ item: 'kiem_do_long', rate: 0.25 });
  G.Data.Boss = G.Data.Bosses.hac_phong;
})();

