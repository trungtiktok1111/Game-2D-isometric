(function () {
  // Bãi săn quái bao quanh mỗi thôn, thành, sơn môn (dựng bởi data/wild.js, trong CHÍNH bản đồ của nơi đó như Võ Lâm Truyền Kỳ: khu dân cư nằm giữa rừng, bước ra ngoài là bãi quái).
  // lo..hi: dải cấp quái, tăng dần từ rìa khu dân cư ra tới mép bản đồ; margin: bề rộng vành bãi quái (ô) mỗi phía.
  const G = globalThis.Game;
  const F = (town, lo, hi, seed, margin) => ({ town, lo, hi, seed, margin: margin || 72 });
  const FIELDS = [
    F('lang_hoa_binh', 1, 14, 501), F('lang_ngu_ben', 26, 38, 502), F('lang_truc_lam', 42, 53, 503), F('lang_tuyet_linh', 58, 67, 504), F('lang_oc_dao', 70, 78, 505),
    F('thanh_do', 10, 22, 511), F('bien_kinh', 18, 30, 512), F('lam_an', 26, 38, 513), F('phuong_tuong', 44, 56, 514),
    F('son_mon_thieu_lam', 20, 32, 521), F('son_mon_vo_dang', 24, 36, 522), F('son_mon_cai_bang', 16, 28, 523), F('son_mon_nga_mi', 28, 40, 524), F('son_mon_duong_mon', 32, 44, 525),
    F('son_mon_minh_giao', 36, 48, 526), F('son_mon_ngu_doc', 40, 52, 527), F('son_mon_hoa_son', 30, 42, 528), F('son_mon_co_mo', 48, 60, 529), F('son_mon_con_lon', 52, 64, 530),
  ];
  G.Places = G.Places || {};
  G.Places.FIELDS = FIELDS;
  G.Places.fieldOf = town => FIELDS.find(f => f.town === town) || null;
})();
