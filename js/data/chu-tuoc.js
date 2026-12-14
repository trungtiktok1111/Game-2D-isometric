(function () {
  // Chu Tước Thành 900×900 — dáng chim Chu Tước dang cánh (phương nam, sông nước): khu an toàn ở ngực chim, có kênh trong thành, hào nước, cầu đá;
  // bãi săn theo Tước Thủ, Tả Dực, Hữu Dực, Tước Vĩ, Tước Thân — đầm sen, bãi lau, liễu, trúc. Thuyền nhỏ neo trên kênh, lục bình trên mặt nước.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data; if (!PL || !PL.BeastCity || !D.Maps.lam_an) return;
  const ok = K.ok, WIL = ok(['m23_lieu_bo_song', 'kt2_cay_lieu', 'm21_cay_lieu']), BAM = ok(['dq_bui_tre', 'm20_khom_truc', 'kt2_bui_truc', 'm22_khom_truc']), REED = ok(['m23_lau_say', 'dq_cum_lau_say']);
  const NHL = ok(['m23_nha_nghi', 'm21_khach_diem', 'm23_tong_da']), NHR = ok(['pc_01', 'm21_nha_dan', 'pc_01']);
  PL.BeastCity({ id: 'lam_an', seed: 8203, theme: 'grass', moat: 5, canals: true, palace: 'm23_tong_da', palaceFace: 'L',
    names: { plaza: 'Chu Tước Quảng Trường', palace: 'Chu Tước Lâu', markets: ['Ngư Thị', 'Hoa Thị'], garden: 'Liên Trì' },
    wet: (x, y, r) => r !== 'Tước Thân' && K.fbm(x / 23, y / 23, 8213) > 0.7, th: (x, y, r) => (/Dực/.test(r) ? 0.6 : 0.64),
    houses: (b, i) => (i % 3 === 1 ? NHL : NHR), faceOf: (b, i) => (i % 3 === 1 ? 'L' : 'R'), garden: WIL,
    stalls: ok(['m23_sap_ca', 'm23_quay_chao', 'm23_sap_dan', 'm21_sap_tra', 'm21_sap_do_ngot', 'm23_sap_do_kho']),
    dress: (c, x, y, r) => (/Dực/.test(r) ? WIL.concat(REED) : r === 'Tước Vĩ' ? BAM : WIL.concat(BAM)),
    scatter: (x, y, r) => (r === 'Tước Thủ' ? REED : ok(['dq_bo_co_hoa_dai', 'm22_hoa_cuc']).concat(WIL)),
    decor: ({ p, P, N, rs, inS }) => { let b = 0; for (let y = 4; y < N - 4; y++) for (let x = 4; x < N - 4; x++) if (P.C[y][x] === 'w' && P.C[y][x + 1] === 'w' && P.C[y + 1][x] === 'w') {
      const r = rs(); if (inS(x, y) ? r < 0.012 && b++ < 40 : r < 0.0025) K.raw(p, 'm17_thuyen_nho', x, y, { fp: 0, pass: true, ground: true }); else if (!inS(x, y) && r < 0.03) K.raw(p, 'm23_luc_binh', x, y, { fp: 0 }); } } });
})();
