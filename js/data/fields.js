(function () {
  // Bãi săn quái bao quanh mỗi thôn, thành, sơn môn (dựng bởi data/wild.js, trong CHÍNH bản đồ của nơi đó như Võ Lâm Truyền Kỳ: khu dân cư nằm giữa rừng, bước ra ngoài là bãi quái).
  // lo..hi: dải cấp quái, tăng dần từ rìa khu dân cư ra tới mép bản đồ (thôn 1–9, thành 10–19, sơn môn 10–90 theo tám khu); margin: bề rộng vành bãi quái (ô) mỗi phía.
  const G = globalThis.Game;
  // kind: 'thon', 'tran' hoặc 'huyen' (Lv1–9) | 'city' (Lv10–19) | 'sect' (Lv10–90 chia tám khu vực)
  const LV = { thon: [1, 9], tran: [1, 9], huyen: [1, 9], city: [10, 19], sect: [10, 90] }, MARGIN = { thon: 72, tran: 72, huyen: 72, city: 72, sect: 96 };
  const F = (town, kind, seed) => ({ town, kind, lo: LV[kind][0], hi: LV[kind][1], seed, margin: MARGIN[kind] });
  const FIELDS = [
    F('lang_hoa_binh', 'thon', 501), F('lang_ngu_ben', 'huyen', 502), F('lang_truc_lam', 'tran', 503), F('lang_tuyet_linh', 'huyen', 504), F('lang_oc_dao', 'thon', 505),
    F('thanh_do', 'city', 511), F('bien_kinh', 'city', 512), F('lam_an', 'city', 513), F('phuong_tuong', 'city', 514), F('thanh_long', 'city', 515),
    ...['thieu_lam', 'vo_dang', 'cai_bang', 'nga_mi', 'duong_mon', 'minh_giao', 'ngu_doc', 'hoa_son', 'co_mo', 'con_lon'].map((s, i) => F('son_mon_' + s, 'sect', 521 + i)),
  ];
  G.Places = G.Places || {};
  G.Places.FIELDS = FIELDS;
  G.Places.fieldOf = town => FIELDS.find(f => f.town === town) || null;
})();
