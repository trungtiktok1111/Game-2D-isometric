(function () {
  const G = globalThis.Game;
  const I = {};
  const add = o => { I[o.id] = Object.assign({ stack: 1, price: 100, element: null, icon: '📦', desc: '' }, o); };
  const EL = { kim: 'Kim', moc: 'Mộc', thuy: 'Thủy', hoa: 'Hỏa', tho: 'Thổ' };
  const weapons = [
    ['kiem_go', 'Kiếm Gỗ Tập Võ', null, 1, 6, 10, 1], ['kiem_kim', 'Kim Quang Kiếm', 'kim', 10, 22, 34, 10],
    ['dao_moc', 'Thanh Mộc Đao', 'moc', 20, 40, 62, 20], ['kiem_thuy', 'Huyền Thủy Kiếm', 'thuy', 30, 58, 90, 30],
    ['con_hoa', 'Liệt Hỏa Côn', 'hoa', 40, 80, 120, 40], ['dao_tho', 'Hoàng Thổ Đại Đao', 'tho', 50, 100, 150, 50],
    ['kiem_thai_cuc', 'Thái Cực Kiếm', 'tho', 60, 130, 190, 60],
  ];
  for (const [id, name, el, lv, mn, mx, req] of weapons)
    add({ id, name, type: 'weapon', element: el, dmgMin: mn, dmgMax: mx, accuracy: 0.02 + lv / 1000, durability: 60 + lv, reqLevel: req, reqStrength: lv * 2, reqInternal: lv, stun: lv >= 30 ? 0.1 : 0, price: 200 * lv + 100, icon: '🗡️', desc: el ? `Binh khí thuộc hệ ${EL[el]}.` : 'Binh khí cơ bản cho tân thủ.' });
  const gear = [
    ['mu_vai', 'Mũ Vải Thô', 'helmet', 1, '🎩'], ['mu_sat', 'Mũ Sắt Trấn Phái', 'helmet', 20, '⛑️'],
    ['ao_vai', 'Áo Vải Võ Sinh', 'armor', 1, '👘'], ['ao_giap', 'Giáp Hoàng Kim', 'armor', 30, '🥋'],
    ['giay_co', 'Giày Cỏ', 'boots', 1, '👟'], ['giay_van_ly', 'Hài Vạn Lý', 'boots', 25, '🥾'],
    ['day_chuyen_ngoc', 'Dây Chuyền Ngọc Bích', 'necklace', 15, '📿'],
    ['nhan_dong', 'Nhẫn Đồng', 'ring', 5, '💍'], ['nhan_bac', 'Nhẫn Bạc Hộ Thân', 'ring', 25, '💍'],
  ];
  for (const [id, name, type, lv, icon] of gear)
    add({ id, name, type, def: lv * 3 + 2, hpBonus: lv * 8, mpBonus: lv * 3, durability: 50 + lv, reqLevel: lv, reqStrength: lv, reqInternal: 0, price: 150 * lv + 60, icon, desc: 'Trang bị phòng hộ.' });
  add({ id: 'ngua_xich_tho', name: 'Ngựa Xích Thố', type: 'mount', reqLevel: 5, price: 1200, icon: '🐎', desc: 'Cưỡi lên tăng tốc độ di chuyển.' });
  add({ id: 'ngua_bach_long', name: 'Bạch Long Câu', type: 'mount', reqLevel: 30, price: 30, icon: '🐴', desc: 'Thần câu, mua bằng Kim Bính.' });
  add({ id: 'hp_potion', name: 'Kim Sang Dược', type: 'potion', stack: 99, price: 30, icon: '🧪', heal: { hp: 120 }, desc: 'Hồi 120 sinh lực.' });
  add({ id: 'mp_potion', name: 'Hồi Khí Tán', type: 'potion', stack: 99, price: 30, icon: '🍶', heal: { mp: 80 }, desc: 'Hồi 80 nội lực.' });
  add({ id: 'huyen_tinh', name: 'Huyền Tinh', type: 'material', stack: 99, price: 50, icon: '💎', desc: 'Nguyên liệu rèn đúc.' });
  add({ id: 'manh_sach_ren', name: 'Mảnh Sách Rèn', type: 'material', stack: 99, price: 20, icon: '📜', desc: 'Ghép đủ mảnh thành Sách Rèn.' });
  add({ id: 'ruong_dong_sat', name: 'Rương Đồng Sắt', type: 'chest', stack: 99, price: 1300, icon: '🧰', desc: 'Mở ra nhận ngẫu nhiên vật phẩm.' });
  add({ id: 'ruong_hong_anh', name: 'Rương Hồng Ảnh', type: 'chest', stack: 99, price: 1300, icon: '🎁', desc: 'Mở ra nhận ngẫu nhiên vật phẩm quý.' });
  add({ id: 'the_giao_dich', name: 'Thẻ Giao Dịch', type: 'material', stack: 99, price: 300, icon: '🪪', desc: 'Dùng để mở giao dịch.' });
  add({ id: 'ngoc_lo_hoan_lau', name: 'Túi Ngọc Lộ Hoàn-Lâu', type: 'material', stack: 99, price: 80, icon: '👝', desc: 'Túi ngọc quý.' });
  add({ id: 'trung_thu_cung', name: 'Trứng Thú Cưng', type: 'egg', stack: 99, price: 600, icon: '🥚', desc: 'Dùng để ấp ra một thú cưng ngẫu nhiên. Thú cưng đi theo, hỗ trợ đánh quái và tăng sức mạnh cho chủ.' });
  const GEMS = { do: ['Hồng Ngọc', 'dmg', [4, 10, 22], '🔴', 'Tăng sát thương'], lam: ['Lam Ngọc', 'def', [4, 10, 22], '🔵', 'Tăng phòng thủ'], luc: ['Lục Ngọc', 'hp', [40, 100, 220], '🟢', 'Tăng sinh lực tối đa'], tim: ['Tử Ngọc', 'mp', [20, 50, 110], '🟣', 'Tăng nội lực tối đa'], vang: ['Hoàng Ngọc', 'acc', [0.01, 0.02, 0.04], '🟡', 'Tăng chính xác'] };
  const TIERN = ['Sơ', 'Trung', 'Cao'];
  for (const [k, [nm, stat, vals, icon, d]] of Object.entries(GEMS))
    vals.forEach((value, i) => add({ id: `ngoc_${k}_${i + 1}`, name: `${nm} ${TIERN[i]} Cấp`, type: 'gem', stack: 99, price: 300 * Math.pow(3, i), icon, gem: { stat, value, tier: i + 1, kind: k }, desc: `Khảm vào trang bị: ${d}. Ghép 3 viên cùng cấp thành 1 viên cấp cao hơn.` }));
  G.Data.Items = I;
  G.Data.Elements = EL;
})();
