(function () {
  // Bạch Hổ Thành 900×900 — dáng hổ trắng vồ mồi (phương tây, gió cát, đất hoàng thổ, đá đen): khu an toàn ở lưng hổ (Hổ Bối), không hào nước;
  // bãi săn theo Hổ Đầu, Tiền/Trung/Hậu Trảo, Hổ Vĩ, Hổ Bối — cỏ khô, tùng khô, vách hoàng thổ, đá bazan. Võ đường giữa thành.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data; if (!PL || !PL.BeastCity || !D.Maps.phuong_tuong) return;
  const ok = K.ok, DRY = ok(['m17_cum_co', 'm18_tung_kho', 'm17_cum_hoa_duong']), BLACK = ok(['m18_vach_bazan', 'm18_cum_hac_diem', 'm17_cum_da_ngam']), LOESS = ok(['m17_vach_da', 'm17_cum_da_ngam', 'm17_da_ven_bo']);
  const HS = ok(['ht_nha_pho', 'm21_nha_dan', 'm21_xuong_den']);
  PL.BeastCity({ id: 'phuong_tuong', seed: 8407, theme: 'sand', moat: 0, pond: false, palace: 'm22_vo_duong', palaceFace: 'L',
    names: { plaza: 'Bạch Hổ Đường', palace: 'Bạch Hổ Võ Đường', markets: ['Mã Thị', 'Tây Vực Thị'], garden: 'Diễn Võ Trường' },
    th: (x, y, r) => (r === 'Hổ Vĩ' ? 0.55 : 0.64), rock: (x, y, r) => K.fbm(x / 16, y / 16, 8417) > (r === 'Hổ Đầu' || r === 'Hổ Vĩ' ? 0.45 : 0.55),
    houses: () => HS, faceOf: () => 'R', garden: DRY,
    stalls: ok(['m21_sap_dau', 'm21_sap_tra', 'm21_sap_long_den', 'm21_quan_mi']),
    dress: (c, x, y, r) => (c === 'R' ? (r === 'Hổ Đầu' || /Trảo/.test(r) ? BLACK : LOESS) : DRY),
    scatter: (x, y, r) => (/Trảo/.test(r) ? BLACK.concat(DRY) : LOESS.concat(DRY)) });
})();
