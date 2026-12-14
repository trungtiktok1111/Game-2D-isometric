(function () {
  // Phượng Hoàng Thành 900×900 — dáng phượng hoàng nghiêng cánh, ba đuôi dài (đất Thục: rừng trúc, cổ thụ, đồi chè): khu an toàn ở thân phượng,
  // bãi săn theo Phượng Thủ, Phượng Dực, Thượng/Trung/Hạ Vĩ, Phượng Thân, Hạ Vũ. Phường gốm, phường dệt; đồi chè trên cánh.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data; if (!PL || !PL.BeastCity || !D.Maps.thanh_do) return;
  const ok = K.ok, BAM = ok(['m20_khom_truc', 'rt_bui_truc', 'dq_bui_tre']), BIG = ok(['m20_cay_dau', 'm20_moc_huong', 'dq_cay_da', 'kt2_cay_moc_lan']), ROCK = ok(['m22_da_reu', 'rt_da_co_thu']);
  const POT = ok(['m20_lo_gom', 'm20_nha_tho_gom', 'm21_nha_dan']), SILK = ok(['m20_xuong_det', 'm21_nha_dan', 'm20_nha_tho_gom']), TEAH = ok(['m21_nha_dan', 'm20_nha_tho_gom', 'm21_xuong_den']);
  PL.BeastCity({ id: 'thanh_do', seed: 8305, theme: 'grass', moat: 4, sp: 10, palace: 'm22_tang_kinh_cac', palaceFace: 'L',
    names: { plaza: 'Phượng Hoàng Đài', palace: 'Phượng Nghi Các', markets: ['Cẩm Thị', 'Trà Thị'], garden: 'Ngô Đồng Viên' },
    th: (x, y, r) => (/Vĩ/.test(r) ? 0.56 : r === 'Phượng Dực' ? 0.68 : 0.6), rock: (x, y, r) => r === 'Phượng Thủ' && K.fbm(x / 15, y / 15, 8315) > 0.55,
    houses: (b, i) => [POT, SILK, TEAH][i % 3], faceOf: (b, i) => 'R', garden: ok(['m20_moc_huong', 'kt2_cay_moc_lan', 'm20_cay_canh_chau']),
    stalls: ok(['m20_sap_tra_kho', 'm20_sap_bat_dia', 'm20_sap_do_an', 'm20_sap_vai_cham', 'm21_sap_tra']),
    dress: (c, x, y, r) => (c === 'R' ? ROCK.concat(BIG) : /Vĩ/.test(r) ? BAM.concat(BIG) : BIG.concat(BAM)),
    scatter: () => ok(['dq_bo_co_hoa_dai', 'm22_hoa_cuc', 'rt_duong_xi_va_hoa']).concat(BAM),
    decor: ({ p, P, N, region, dU }) => { for (let y = 4; y < N - 4; y += 3) for (let x = 4; x < N - 4; x++) if ((x + y) % 2 === 0 && region(x, y) === 'Phượng Dực' && 'ABCDEFGH'.includes(P.C[y][x]) && p.occ[y][x] === 0 && p.ground[y][x] === 0 && dU(x, y) > 14 && K.fbm(x / 30, y / 30, 8320) > 0.45) K.raw(p, 'm20_hang_che', x, y, { fp: 0 }); } });
})();
