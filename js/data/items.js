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
    ['dao_tuyet_phach', 'Tuyết Phách Đao', 'thuy', 70, 155, 225, 70], ['con_cuu_thien', 'Cửu Thiên Thần Côn', 'moc', 80, 180, 262, 80],
    ['kiem_do_long', 'Đồ Long Bảo Kiếm', 'kim', 90, 210, 300, 90],
  ];
  for (const [id, name, el, lv, mn, mx, req] of weapons)
    add({ id, name, type: 'weapon', element: el, dmgMin: mn, dmgMax: mx, accuracy: 0.02 + lv / 1000, durability: 60 + lv, reqLevel: req, reqStrength: lv * 2, reqInternal: lv, stun: lv >= 30 ? 0.1 : 0, price: 200 * lv + 100, icon: '🗡️', desc: el ? `Binh khí thuộc hệ ${EL[el]}.` : 'Binh khí cơ bản cho tân thủ.' });
  // [id, tên, loại, cấp, icon, look, bộ]. look: mũ 'iron' | 'cloth'; áo { robe, trim, shoulder }
  const iron = { hat: 'iron' }, cloth = { hat: 'cloth' }, robe = (robe, trim, shoulder) => ({ robe, trim, shoulder: !!shoulder });
  const gear = [
    ['mu_vai', 'Mũ Vải Thô', 'helmet', 1, '🎩', cloth], ['mu_sat', 'Mũ Sắt Trấn Phái', 'helmet', 20, '⛑️', iron, 'tran_phai'],
    ['ao_vai', 'Áo Vải Võ Sinh', 'armor', 1, '👘'], ['ao_giap', 'Giáp Hoàng Kim', 'armor', 30, '🥋', robe('#c9a247', '#fff2b0', true)],
    ['giay_co', 'Giày Cỏ', 'boots', 1, '👟'], ['giay_van_ly', 'Hài Vạn Lý', 'boots', 25, '🥾'],
    ['day_chuyen_ngoc', 'Dây Chuyền Ngọc Bích', 'necklace', 15, '📿'],
    ['nhan_dong', 'Nhẫn Đồng', 'ring', 5, '💍'], ['nhan_bac', 'Nhẫn Bạc Hộ Thân', 'ring', 25, '💍'],
    // mỗi bậc 10 cấp một món cho mũ / áo / giày
    ['non_truc', 'Nón Trúc Hiệp Khách', 'helmet', 10, '👒', cloth], ['ao_da', 'Áo Da Lang Thang', 'armor', 10, '🧥', robe('#8a6a44', '#d8c49a')], ['giay_vai_gai', 'Giày Vải Gai', 'boots', 10, '👟'],
    ['ao_tran_phai', 'Giáp Trấn Phái', 'armor', 20, '🥋', robe('#5a6a8a', '#c9d4e8'), 'tran_phai'], ['hai_tran_phai', 'Hài Trấn Phái', 'boots', 20, '🥾', null, 'tran_phai'],
    ['khoi_dong', 'Khôi Đồng Hộ Pháp', 'helmet', 30, '⛑️', iron], ['hai_phi_van', 'Hài Phi Vân', 'boots', 30, '🥾'],
    ['khoi_huyen_thiet', 'Khôi Huyền Thiết', 'helmet', 40, '⛑️', iron, 'huyen_thiet'], ['giap_huyen_thiet', 'Giáp Huyền Thiết', 'armor', 40, '🥋', robe('#3a4254', '#9aa8c0', true), 'huyen_thiet'], ['hai_huyen_thiet', 'Hài Huyền Thiết', 'boots', 40, '🥾', null, 'huyen_thiet'],
    ['quan_ngoc', 'Ngọc Quan Thiên Sư', 'helmet', 50, '👑', cloth], ['phi_van_bao', 'Phi Vân Bào', 'armor', 50, '👘', robe('#5a3a8a', '#e8d070', true)], ['hai_dap_tuyet', 'Hài Đạp Tuyết', 'boots', 50, '🥾'],
    ['quan_long_van', 'Long Vân Quan', 'helmet', 60, '👑', cloth, 'long_van'], ['bao_long_van', 'Long Vân Bào', 'armor', 60, '👘', robe('#1f6a5a', '#ffd870', true), 'long_van'], ['hai_long_van', 'Hài Long Vân', 'boots', 60, '🥾', null, 'long_van'],
    ['khoi_hac_thiet', 'Hắc Thiết Chiến Khôi', 'helmet', 70, '⛑️', iron, 'hac_long'], ['giap_hac_long', 'Hắc Long Giáp', 'armor', 70, '🥋', robe('#20202c', '#ff6a2a', true), 'hac_long'], ['hai_than_hanh', 'Hài Thần Hành', 'boots', 70, '🥾', null, 'hac_long'],
    ['khoi_cuu_thien', 'Cửu Thiên Khôi', 'helmet', 80, '⛑️', iron, 'cuu_thien'], ['giap_cuu_thien', 'Cửu Thiên Chiến Giáp', 'armor', 80, '🥋', robe('#e8e8f4', '#ffd24a', true), 'cuu_thien'], ['hai_cuu_thien', 'Hài Cửu Thiên', 'boots', 80, '🥾', null, 'cuu_thien'],
    ['phuong_quan', 'Phượng Hoàng Quan', 'helmet', 90, '👑', cloth, 'thien_menh'], ['van_tieu_bao', 'Vân Tiêu Thần Bào', 'armor', 90, '👘', robe('#9a1f3a', '#fff0a0', true), 'thien_menh'], ['hai_dang_van', 'Hài Đằng Vân', 'boots', 90, '🥾', null, 'thien_menh'],
    ['day_ho_phach', 'Dây Hổ Phách', 'necklace', 35, '📿'], ['chuoi_chau_ngoc', 'Chuỗi Châu Hộ Mệnh', 'necklace', 55, '📿'], ['long_nha_boi', 'Long Nha Bội', 'necklace', 75, '📿'], ['thien_tinh_boi', 'Thiên Tinh Bội', 'necklace', 90, '📿'],
    ['nhan_vang', 'Nhẫn Vàng Phá Trận', 'ring', 45, '💍'], ['nhan_ngoc_bich', 'Nhẫn Ngọc Bích Hộ Tâm', 'ring', 65, '💍'], ['nhan_long_mach', 'Nhẫn Long Mạch', 'ring', 85, '💍'],
  ];
  for (const [id, name, type, lv, icon, look, set] of gear)
    add(Object.assign({ id, name, type, def: lv * 3 + 2, hpBonus: lv * 8, mpBonus: lv * 3, durability: 50 + lv, reqLevel: lv, reqStrength: lv, reqInternal: 0, price: 150 * lv + 60, icon, desc: 'Trang bị phòng hộ.' }, look ? { look } : {}, set ? { set, desc: 'Một mảnh của bộ trang bị.' } : {}));
  // Bộ trang bị 3 món (mũ + áo + giày): mặc 2 món / đủ 3 món được thưởng thêm
  const SETS = {
    tran_phai: { name: 'Bộ Trấn Phái', tier: 20 }, huyen_thiet: { name: 'Bộ Huyền Thiết', tier: 40 }, long_van: { name: 'Bộ Long Vân', tier: 60 }, hac_long: { name: 'Bộ Hắc Long', tier: 70 }, cuu_thien: { name: 'Bộ Cửu Thiên', tier: 80 }, thien_menh: { name: 'Bộ Thiên Mệnh', tier: 90 } };
  for (const [sid, s] of Object.entries(SETS)) { s.pieces = Object.values(I).filter(i => i.set === sid).map(i => i.id); s.bonus = { 2: { def: s.tier * 2 }, 3: { hp: s.tier * 12, dmg: Math.round(s.tier * 0.8) } }; }
  const GEARTYPES = ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'];
  const gearByTier = {};
  for (const it of Object.values(I)) if (GEARTYPES.includes(it.type) && it.reqLevel >= 10) (gearByTier[Math.floor(it.reqLevel / 10) * 10] = gearByTier[Math.floor(it.reqLevel / 10) * 10] || []).push(it.id);
  G.Data.Sets = SETS; G.Data.GearTiers = [10, 20, 30, 40, 50, 60, 70, 80, 90]; G.Data.GearByTier = gearByTier;
  add({ id: 'ngua_xich_tho', name: 'Ngựa Xích Thố', type: 'mount', reqLevel: 5, price: 1200, icon: '🐎', desc: 'Cưỡi lên tăng tốc độ di chuyển.' });
  add({ id: 'ngua_bach_long', name: 'Bạch Long Câu', type: 'mount', reqLevel: 30, price: 30, icon: '🐴', desc: 'Thần câu, mua bằng Kim Bính.' });
  add({ id: 'hp_potion', name: 'Kim Sang Dược', type: 'potion', stack: 99, price: 30, icon: '🧪', heal: { hp: 120, pct: 0.2 }, desc: 'Hồi 120 sinh lực và 20% sinh lực tối đa.' });
  add({ id: 'mp_potion', name: 'Hồi Khí Tán', type: 'potion', stack: 99, price: 30, icon: '🍶', heal: { mp: 80, pct: 0.2 }, desc: 'Hồi 80 nội lực và 20% nội lực tối đa.' });
  add({ id: 'huyen_tinh', name: 'Huyền Tinh', type: 'material', stack: 99, price: 50, icon: '💎', desc: 'Nguyên liệu rèn đúc.' });
  add({ id: 'manh_sach_ren', name: 'Mảnh Sách Rèn', type: 'material', stack: 99, price: 20, icon: '📜', desc: 'Ghép đủ mảnh thành Sách Rèn.' });
  add({ id: 'ruong_dong_sat', name: 'Rương Đồng Sắt', type: 'chest', stack: 99, price: 1300, icon: '🧰', desc: 'Mở ra nhận ngẫu nhiên vật phẩm.' });
  add({ id: 'ruong_hong_anh', name: 'Rương Hồng Ảnh', type: 'chest', stack: 99, price: 1300, icon: '🎁', desc: 'Mở ra nhận ngẫu nhiên vật phẩm quý.' });
  add({ id: 'hoi_thanh_phu', name: 'Hồi Thành Phù', type: 'scroll', stack: 99, price: 100, icon: '🔖', desc: 'Dùng để quay về thành trì mà bạn giao dịch hay gửi đồ vào rương gần nhất. Dùng một lần.' });
  add({ id: 'thong_thien_lenh', name: 'Thông Thiên Lệnh', type: 'token', stack: 1, price: 20, icon: '🎫', noSell: true, desc: 'Lệnh bài dùng vô hạn số lần: dịch chuyển tức thời đến bất cứ nơi nào trong thế giới (nơi có điều kiện vào thì vẫn phải đủ điều kiện). Không thể bán.' });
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
