(function () {
  // Huyền Vũ Thành 900×900 — dáng rùa rắn Huyền Vũ (phương bắc, khí hậu núi lạnh): khu an toàn nằm giữa mai rùa (Quy Giáp),
  // bãi săn chia theo Quy Thủ, Xà Thủ, Xà Thân, bốn chân và mai. Rừng tùng, vách đá, bạch quả; phủ thành là Huyền Vũ Phủ (ht_dien_chau).
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data; if (!PL || !PL.BeastCity || !D.Maps.bien_kinh) return;
  const ok = K.ok, PINE = ok(['m22_tung_nui', 'vs_thong_nui', 'm22_tung_nui']), ROCK = ok(['m22_da_reu', 'vs_mom_da']), BQ = ok(['kt2_cay_moc_lan', 'm22_tung_nui', 'm22_bach_qua']);
  const NH = ok(['ht_nha_pho', 'm21_nha_dan', 'pc_01']), SNAKE = /^Xà/;
  PL.BeastCity({ id: 'bien_kinh', seed: 8101, theme: 'grass', moat: 4, palace: 'ht_dien_chau',
    names: { plaza: 'Quảng trường Huyền Vũ', palace: 'Huyền Vũ Phủ', markets: ['Tây Thị', 'Đông Thị'], garden: 'Ngự Uyển' },
    th: (x, y, r) => (SNAKE.test(r) ? 0.52 : r === 'Quy Thủ' ? 0.5 : 0.6), rock: (x, y, r) => (SNAKE.test(r) || r === 'Quy Thủ' || /Hậu Túc/.test(r)) && K.fbm(x / 17, y / 17, 8111) > 0.52,
    houses: () => NH, faceOf: () => 'R', garden: ok(['kt2_cay_moc_lan', 'm22_bach_qua', 'kt2_chau_mau_don']),
    stalls: ok(['m21_sap_tra', 'm21_sap_dau', 'm21_sap_do_ngot', 'm21_sap_long_den', 'm20_sap_bat_dia', 'm20_sap_tra_kho', 'm21_quan_mi']),
    dress: (c, x, y, r) => (c === 'R' ? ROCK.concat(PINE) : SNAKE.test(r) ? PINE.concat(ROCK) : PINE.concat(BQ)),
    scatter: (x, y, r) => (SNAKE.test(r) ? ROCK.concat(PINE) : PINE.concat(BQ, ok(['m22_hoa_cuc']))) });
})();
