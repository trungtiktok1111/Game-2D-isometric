(function () {
  // Bãi săn quái RỘNG nằm ngoài mỗi thôn, thành, sơn môn (dựng bởi data/wild.js). Bảng này nằm trước world.js để thôn/thành/sơn môn biết cổng ra bãi của mình.
  // lo..hi: dải cấp quái, tăng dần từ cổng vào sâu trong bãi. Chủ trương: bản đồ lớn cho nhiều người cùng luyện, không phải tranh nhau từng con quái.
  const G = globalThis.Game;
  const F = (town, id, name, size, lo, hi, seed, theme) => ({ town, id, name, w: size, h: size, lo, hi, seed, theme: theme || 'grass' });
  const FIELDS = [
    F('lang_hoa_binh', 'bai_hoa_binh', 'Đồng Hoang Hòa Bình', 160, 1, 14, 501),
    F('lang_ngu_ben', 'bai_ngu_ben', 'Bãi Lau Ngư Bến', 176, 26, 38, 502),
    F('lang_truc_lam', 'bai_truc_lam', 'Rừng Trúc Lâm', 176, 42, 53, 503),
    F('lang_tuyet_linh', 'bai_tuyet_linh', 'Tuyết Nguyên Tuyết Linh', 192, 58, 67, 504, 'snow'),
    F('lang_oc_dao', 'bai_oc_dao', 'Sa Mạc Ốc Đảo', 192, 70, 78, 505, 'sand'),
    F('thanh_do', 'bai_thanh_do', 'Ngoại Ô Thành Đô', 224, 10, 22, 511),
    F('bien_kinh', 'bai_bien_kinh', 'Ngoại Ô Biện Kinh', 224, 18, 30, 512),
    F('lam_an', 'bai_lam_an', 'Ngoại Ô Lâm An', 240, 26, 38, 513),
    F('phuong_tuong', 'bai_phuong_tuong', 'Ngoại Ô Phượng Tường', 240, 44, 56, 514, 'snow'),
    F('son_mon_thieu_lam', 'bai_thieu_lam', 'Hậu Sơn Thiếu Lâm', 176, 20, 32, 521),
    F('son_mon_vo_dang', 'bai_vo_dang', 'Hậu Sơn Võ Đang', 176, 24, 36, 522),
    F('son_mon_cai_bang', 'bai_cai_bang', 'Bãi Hoang Cái Bang', 176, 16, 28, 523),
    F('son_mon_nga_mi', 'bai_nga_mi', 'Hậu Sơn Nga Mi', 176, 28, 40, 524),
    F('son_mon_duong_mon', 'bai_duong_mon', 'Rừng Đường Môn', 176, 32, 44, 525),
    F('son_mon_minh_giao', 'bai_minh_giao', 'Hậu Sơn Minh Giáo', 192, 36, 48, 526),
    F('son_mon_ngu_doc', 'bai_ngu_doc', 'Đầm Độc Ngũ Độc', 192, 40, 52, 527),
    F('son_mon_hoa_son', 'bai_hoa_son', 'Hậu Sơn Hoa Sơn', 192, 30, 42, 528),
    F('son_mon_co_mo', 'bai_co_mo', 'Hoang Mộ Cổ Mộ', 208, 48, 60, 529, 'lava'),
    F('son_mon_con_lon', 'bai_con_lon', 'Tuyết Lĩnh Côn Lôn', 208, 52, 64, 530, 'snow'),
  ];
  G.Places = G.Places || {};
  G.Places.FIELDS = FIELDS;
  G.Places.fieldOf = town => FIELDS.find(f => f.town === town) || null;
  // cổng ra bãi trong thôn (đầu đường ngang phía Đông), thành (cổng Bắc thứ hai, đúng một đại lộ) và sơn môn (đầu trục đá phía Bắc); `in` = chỗ đứng khi từ bãi quay về
  G.Places.fieldDoor = f => f.town.startsWith('lang_') ? { at: [92, 46], in: [89, 46] } : f.town.startsWith('son_mon_') ? { at: [53, 3], in: [53, 6] } : { at: [34, 3], in: [34, 6] };
  G.Places.fieldKindOf = f => f.town.startsWith('lang_') ? 'village' : f.town.startsWith('son_mon_') ? 'sect' : 'city';
})();
