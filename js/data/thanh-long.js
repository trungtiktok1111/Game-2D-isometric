(function () {
  // Thanh Long Thành 900×900 (map mới D09) — rồng xanh cuộn quanh ngọc (phương đông, ven biển): khu an toàn là viên ngọc giữa vòng thân rồng,
  // nước quanh ngọc là hào biển, cầu đá nối ngọc ra thân rồng; bãi săn theo Long Thủ, Long Giác, ba Long Trảo, Long Vĩ, Long Thân — tùng, đá ven biển.
  // Thuyền trên nước quanh ngọc, hải đăng ở bờ ngoài. Nối về Sơn Hà Đế Đô.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data; if (!PL || !PL.BeastCity || !D.Maps.duongchau) return;
  const ok = K.ok, PINE = ok(['m22_tung_nui', 'vs_thong_nui']), ROCK = ok(['m17_da_ven_bo', 'm23_da_ben_bo', 'm17_cum_da_ngam', 'm22_da_reu']), GRASS = ok(['m17_cum_co', 'dq_bo_co_hoa_dai']), BIG = ok(['dq_cay_da', 'kt2_cay_lieu']);
  const HS = ok(['pc_01', 'm21_nha_dan', 'ht_nha_pho']), HF = ok(['m23_nha_nghi', 'm21_khach_diem', 'm23_nha_luoi']);
  PL.BeastCity({ id: 'thanh_long', name: 'Thanh Long Thành', seed: 8509, theme: 'grass', moat: 0, sp: 12, palace: 'm22_chinh_dien', gates: 4, back: { duongchau: [43, 14] }, link: ['duongchau', 47, 14],
    names: { plaza: 'Long Châu Quảng Trường', palace: 'Long Vương Điện', markets: ['Hải Thị', 'Châu Thị'], garden: 'Ngọc Trì' },
    th: (x, y, r) => (r === 'Long Giác' || r === 'Long Thủ' ? 0.55 : 0.62), rock: (x, y, r) => (r === 'Long Giác' || /Trảo/.test(r)) && K.fbm(x / 15, y / 15, 8519) > 0.55,
    houses: (b, i) => (i % 3 === 2 ? HF : HS), faceOf: (b, i) => (i % 3 === 2 ? 'L' : 'R'), garden: BIG,
    stalls: ok(['m23_sap_ca', 'm23_sap_do_kho', 'm23_quay_chao', 'm21_sap_tra', 'm23_sap_dan']),
    dress: (c, x, y, r) => (c === 'R' ? ROCK.concat(PINE) : /Trảo|Giác/.test(r) ? PINE.concat(ROCK) : PINE.concat(BIG)),
    scatter: (x, y, r) => (/Trảo|Giác/.test(r) ? ROCK.concat(GRASS) : GRASS),
    decor: ({ p, P, N, rs, H, gates }) => { for (let y = 4; y < N - 4; y++) for (let x = 4; x < N - 4; x++) if (H(x, y) && P.C[y][x] === 'w' && P.C[y + 2] && P.C[y + 2][x + 2] === 'w' && P.C[y - 2][x - 2] === 'w' && rs() < 0.0012) K.raw(p, 'm17_thuyen_nho', x, y, { fp: 0, pass: true, ground: true });
      const gt = gates[0]; if (!gt) return; const [dx, dy] = gt.dir, ox = gt.out[0] + 3 * dx + (dy ? 9 : 0), oy = gt.out[1] + 3 * dy + (dx ? 9 : 0);
      for (let j = oy; j < oy + 2; j++) for (let i = ox; i < ox + 2; i++) { p.tiles[j][i] = 3; p.occ[j][i] = 1; P.C[j][i] = 'X'; } K.raw(p, 'm17_den_bao_dao', ox, oy); } });
})();
