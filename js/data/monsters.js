(function () {
  const G = globalThis.Game;
  const m = (id, name, level, element, drops) => ({ id, name, level, element, hp: 40 + level * 38, dmg: 4 + level * 3, exp: 20 + level * 14, luong: 5 + level * 6, aggroRange: 4 + (level > 20 ? 2 : 0), speed: 1.6 + level * 0.02, drops });
  const list = [
    m('heo_trang', 'Heo Trắng', 1, 'tho', [{ item: 'hp_potion', rate: 0.15 }, { item: 'giay_co', rate: 0.03 }]),
    m('soi_xam', 'Sói Xám', 5, 'kim', [{ item: 'hp_potion', rate: 0.2 }, { item: 'nhan_dong', rate: 0.05 }]),
    m('gau_meo', 'Gấu Mèo', 10, 'moc', [{ item: 'mp_potion', rate: 0.2 }, { item: 'kiem_kim', rate: 0.03 }, { item: 'manh_sach_ren', rate: 0.2 }]),
    m('ran_doc', 'Rắn Độc', 18, 'thuy', [{ item: 'huyen_tinh', rate: 0.15 }, { item: 'mu_sat', rate: 0.04 }]),
    m('hac_ho', 'Hắc Hổ', 25, 'hoa', [{ item: 'huyen_tinh', rate: 0.2 }, { item: 'dao_moc', rate: 0.03 }, { item: 'ruong_dong_sat', rate: 0.05 }]),
    m('son_tac', 'Sơn Tặc', 32, 'kim', [{ item: 'ruong_hong_anh', rate: 0.04 }, { item: 'giay_van_ly', rate: 0.04 }, { item: 'ngoc_lo_hoan_lau', rate: 0.1 }]),
    m('moc_nhan', 'Mộc Nhân Trận', 38, 'moc', [{ item: 'ao_giap', rate: 0.03 }, { item: 'nhan_bac', rate: 0.05 }, { item: 'huyen_tinh', rate: 0.25 }]),
  ];
  G.Data.Monsters = Object.fromEntries(list.map(x => [x.id, x]));
  G.Data.Boss = { id: 'hac_phong', name: 'Hắc Phong Trại Chủ', level: 35, element: 'hoa', hp: 60000, dmg: 120, exp: 8000, luong: 5000, drops: [{ item: 'kiem_thuy', rate: 0.5 }, { item: 'ruong_hong_anh', rate: 1 }, { item: 'ngua_xich_tho', rate: 0.3 }] };
})();
