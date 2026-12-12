(function () {
  // Cân bằng chiến đấu: MỘT nơi duy nhất quyết định máu / sát thương / kinh nghiệm / tiền của quái theo cấp.
  // Cách làm: lấy "người chơi chuẩn" (bảng REF: sức đánh, máu, phòng thủ của người chơi điển hình cấp L, đo bằng tests/sim/balance.js, trung vị 10 phái, trang bị chậm 5 cấp)
  // rồi suy ra quái từ MỤC TIÊU THIẾT KẾ: hạ một con cùng cấp mất ttk(L) giây, mỗi con lấy đi SOLO_LOSS máu của người chơi, lên cấp cần killsToLevel(L) con.
  // Bảng REF được kiểm bằng tests/balance.test.js: đổi sức mạnh người chơi (kỹ năng, trang bị, chỉ số) mà không cập nhật REF thì test báo đỏ → chạy `node tools/balance-report.js` để đo lại.
  const G = globalThis.Game, B = G.Balance = {};
  B.REF = [  // [cấp, sát thương/giây hiệu dụng (trung vị 10 phái, đo trên quái thật), máu tối đa, phòng thủ]
    [1, 22, 198, 15], [3, 34, 283, 15], [5, 52, 390, 15], [8, 70, 561, 15], [10, 94, 754, 49], 
    [15, 284, 1264, 130], [20, 542, 1671, 177], [25, 1095, 1948, 177], [30, 1301, 2701, 342], [35, 2233, 3367, 477], 
    [40, 2318, 3817, 537], [45, 4297, 4094, 537], [50, 4454, 4717, 657], [55, 8080, 5513, 837], [60, 8852, 5964, 897], 
    [65, 12210, 6240, 897], [70, 14215, 6863, 1017], [75, 18157, 7141, 1017], [80, 19891, 7591, 1077], [85, 21130, 7869, 1077], 
    [90, 22969, 8491, 1197],
  ];
  // Hệ số sát thương theo phái: cân sức đánh bền (đánh liên tục, hết nội lực vẫn phải đánh tiếp) giữa 10 phái về cùng một mức, bù cho phái thiên về hộ thân/hỗ trợ (Thiếu Lâm, Cái Bang, Nga Mi…). Do `tools/balance-report.js --calibrate` đo và ghi lại.
  B.SECT = { thieulam: 1.81, vodang: 0.97, caibang: 1.69, nga_mi: 1.18, duongmon: 0.9, ngudoc: 0.93, minhgiao: 1, hoason: 1, conlon: 1.13, como: 0.99 };
  B.sectMul = sect => (sect && B.SECT[sect]) || 1;
  B.ATTACK_CD = 1.2;     // quái đánh mỗi 1,2 giây (entities.js)
  B.SOLO_LOSS = 0.055;    // (đã trừ phần hiệu ứng độc/đốt/chảy máu của quái) một con quái cùng cấp lấy đi ~6% máu tối đa của người chơi chuẩn (bãi quái đông, hay xúm 3–5 con nên một con phải nhẹ)
  B.K_HP = 1;            // hệ số hiệu chỉnh sau khi đo thực tế (hụt đòn, thời gian áp sát...)
  B.K_DMG = 1;
  B.ttk = L => 3 + 0.03 * L;                                    // giây hạ một con cùng cấp (người chơi chuẩn): 3 s (Lv1) → 5,7 s (Lv90); người cộng điểm/trang bị kém chậm gấp ~2
  B.killsToLevel = L => 6 + 1.7 * L;                            // số con cùng cấp cần hạ để lên cấp L → L+1: 8 → 160
  B.expToNext = lv => Math.round(100 * Math.pow(lv, 1.5));
  const ref = (L, i) => { const R = B.REF; if (L <= R[0][0]) return R[0][i]; for (let k = 1; k < R.length; k++) if (L <= R[k][0]) { const a = R[k - 1], b = R[k], t = (L - a[0]) / (b[0] - a[0]); return i === 1 ? a[1] * Math.pow(b[1] / a[1], t) : a[i] + (b[i] - a[i]) * t; } return R[R.length - 1][i]; };
  B.player = L => ({ dps: ref(L, 1), hp: ref(L, 2), def: ref(L, 3) });
  // đánh thường (không kỹ năng) vào quái: sàn sát thương một đòn = BASIC_SHARE sức đánh của người chơi chuẩn → đánh tay/hết nội lực/cộng điểm kém vẫn hạ được quái (không phải 3 phút/con)
  B.BASIC_SHARE = 0.3; B.PLAYER_CD = 0.9;
  B.basicFloor = L => Math.round(B.BASIC_SHARE * ref(L, 1) * B.PLAYER_CD);
  // sát thương một đòn của quái sao cho sau khi trừ phòng thủ (G.Combat.mitigation: def/(def+6·raw)) tổng số đòn trong thời gian hạ quái lấy đi SOLO_LOSS máu
  B.rawDamage = (L, loss) => { const p = B.player(L), n = B.ttk(L) / B.ATTACK_CD, X = (loss == null ? B.SOLO_LOSS : loss) * p.hp / n; return (6 * X + Math.sqrt(36 * X * X + 24 * X * p.def)) / 12; };
  // quái thường theo cấp
  B.monster = L => ({ hp: Math.max(20, Math.round(ref(L, 1) * B.ttk(L) * B.K_HP)), dmg: Math.max(2, Math.round(B.rawDamage(L) * B.K_DMG)), exp: Math.round(B.expToNext(L) / B.killsToLevel(L)), luong: 5 + 6 * L });
  // chênh cấp (cấp người chơi − cấp quái) → hệ số kinh nghiệm: quái cao hơn thưởng thêm (tối đa +30%), thấp hơn nhiều gần như vô giá trị
  B.expMult = gap => gap >= 20 ? 0.05 : gap >= 15 ? 0.1 : gap >= 10 ? 0.3 : gap >= 5 ? 0.7 : gap > -5 ? 1 : Math.min(1.3, 1 + 0.04 * -gap);
  // chênh cấp (cấp người chơi − cấp quái): quái cao cấp hơn đánh đau hơn (+5%/cấp, tối đa +50%) và khó trúng hơn (−1,5%/cấp, tối đa −15%); quái thấp cấp yếu đi (−4%/cấp, tối thiểu ×0,3)
  B.dmgInMult = gap => gap < 0 ? Math.min(1.5, 1 - 0.05 * gap) : Math.max(0.3, 1 - 0.04 * gap);
  // cấp người chơi cao hơn quái thì đánh mạnh hơn (+2%/cấp, tối đa ×1,5): cấp 99 đánh quái cấp 82 nhanh rõ rệt chứ không ngang quái cùng cấp
  B.dmgOutMult = gap => gap > 0 ? Math.min(1.5, 1 + 0.02 * gap) : 1;
  B.accGap = gap => gap < 0 ? -Math.min(0.15, -0.015 * gap) : 0;
  // trùm: đánh một mình ~ bossSecs(L) giây; đòn mạnh hơn quái thường 1,5 lần
  B.bossSecs = L => 150 + 1.5 * L;
  B.BOSS_PAY = 2;   // một phút đánh trùm trả gấp đôi một phút cày quái thường (EXP và lượng); phần thưởng chính của trùm là đồ rơi
  B.boss = L => { const m = B.monster(L), k = B.BOSS_PAY * B.bossSecs(L) / (B.ttk(L) + 3); return { hp: Math.round(ref(L, 1) * B.bossSecs(L) * B.K_HP), dmg: Math.round(B.rawDamage(L) * 1.5 * B.K_DMG), exp: Math.round(m.exp * k), luong: Math.round(m.luong * k) }; };
  // Bảng rơi đồ của quái bãi săn theo cấp (xác suất mỗi con); trang bị rơi do data/monsters.js dùng B.gearRate.
  // đồ rơi của quái thường: KHÔNG có thuốc (thuốc mua ở cửa hàng); chỉ trang bị, nguyên liệu, ngọc, rương
  B.drops = L => {
    const d = [];
    if (L <= 6) d.push({ item: 'giay_co', rate: 0.025 }); if (L >= 5 && L < 10) d.push({ item: 'nhan_dong', rate: 0.025 });
    if (L >= 10) d.push({ item: 'huyen_tinh', rate: Math.min(0.4, 0.08 + L * 0.004) }); if (L < 40) d.push({ item: 'manh_sach_ren', rate: L < 10 ? 0.06 : 0.12 });
    if (L >= 20) d.push(L >= 50 ? { item: 'ruong_hong_anh', rate: 0.03 + (L - 50) * 0.001 } : { item: 'ruong_dong_sat', rate: 0.03 }); if (L >= 40) d.push({ item: 'ngoc_lo_hoan_lau', rate: 0.1 + (L - 40) * 0.002 });
    return d.map(x => ({ item: x.item, rate: Math.round(x.rate * 1000) / 1000 }));
  };
  // hồi sinh: quái thường luôn cùng một thời gian ngắn (không phân biệt cấp); trùm hồi rất chậm và mỗi lần ở một chỗ ngẫu nhiên (js/bossfight.js)
  B.RESPAWN_MOB = 15; B.RESPAWN_BOSS = 600;
  B.gearRate = (L, onLevel) => (L < 10 ? 0.015 : 0.012) * (onLevel ? 1 : 0.6);   // mỗi món trang bị; món cao hơn cấp quái một chút rơi ít hơn
})();
