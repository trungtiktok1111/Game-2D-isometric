(function () {
  // Chuỗi nhiệm vụ chính (19 bước) + 2 nhiệm vụ ngày. Mục tiêu: kill / collect / visit / sect / boss / level.
  const G = globalThis.Game;
  const kill = (monster, n) => ({ type: 'kill', monster, n });
  const Q = {};
  const add = (id, o) => { Q[id] = Object.assign({ id, giver: 'quan_su', objectives: [], reward: {} }, o); };
  add('q01', { name: 'Nhập Giang Hồ', minLevel: 1, desc: 'Heo rừng phá hoại ruộng vườn quanh Lục Thủy Cốc. Hãy dẹp bớt chúng để làm quen với võ công.', objectives: [kill('heo_trang', 6)], reward: { exp: 150, luong: 600, items: [['hp_potion', 5]] } });
  add('q02', { name: 'Sói Rừng', minLevel: 3, after: 'q01', desc: 'Bầy sói xám thường tấn công người qua đường. Hạ 8 con.', objectives: [kill('soi_xam', 8)], reward: { exp: 400, luong: 900, items: [['mp_potion', 5]] } });
  add('q03', { name: 'Gấu Mèo Phá Rẫy', minLevel: 8, after: 'q02', desc: 'Hạ 8 gấu mèo và mang về 2 Mảnh Sách Rèn chúng làm rơi.', objectives: [kill('gau_meo', 8), { type: 'collect', item: 'manh_sach_ren', n: 2 }], reward: { exp: 900, luong: 1500, items: [['nhan_dong', 1]] } });
  add('q04', { name: 'Nhập Môn', minLevel: 10, after: 'q03', desc: 'Đã đến lúc chọn một môn phái. Gặp Chưởng Môn ở Lạc Hà Thành và gia nhập.', objectives: [{ type: 'sect' }], reward: { exp: 1500, luong: 3000, items: [['hp_potion', 10]] } });
  add('q05', { name: 'Rắn Độc Hoành Hành', minLevel: 15, after: 'q04', desc: 'Rắn độc đầy khắp bờ sông. Tiêu diệt 10 con.', objectives: [kill('ran_doc', 10)], reward: { exp: 3200, luong: 4000, items: [['huyen_tinh', 3]] } });
  add('q06', { name: 'Hổ Dữ', minLevel: 22, after: 'q05', desc: 'Hắc hổ ăn thịt dân vùng này. Hạ 8 con.', objectives: [kill('hac_ho', 8)], reward: { exp: 6500, luong: 6000, items: [['ruong_dong_sat', 1]] } });
  add('q07', { name: 'Hạ Trại Chủ', minLevel: 30, after: 'q06', desc: 'Hắc Phong Trại Chủ chiếm cứ Thương Lãng Thảo Nguyên. Cùng đồng đạo hạ hắn (cần gây sát thương).', objectives: [{ type: 'boss', boss: 'hac_phong' }], reward: { exp: 14000, luong: 12000, items: [['ruong_hong_anh', 1]] } });
  add('q08', { name: 'Dẹp Sơn Tặc', minLevel: 32, after: 'q07', desc: 'Tàn quân của Trại Chủ còn lẩn trốn. Diệt 12 sơn tặc.', objectives: [kill('son_tac', 12)], reward: { exp: 18000, luong: 15000, items: [['giay_van_ly', 1]] } });
  add('q09', { name: 'Tiến Về Thúy Vân', minLevel: 40, after: 'q08', desc: 'Đi qua cổng phía đông Thương Lãng để đến Thúy Vân Sơn, rồi diệt 10 sói đen.', objectives: [{ type: 'visit', map: 'thanhthanh' }, kill('soi_den', 10)], reward: { exp: 30000, luong: 22000, items: [['huyen_tinh', 8]] } });
  add('q10', { name: 'Thích Khách Bóng Đêm', minLevel: 46, after: 'q09', desc: 'Thích khách từ Thúy Vân Sơn đe dọa dân lành. Diệt 8 thích khách và 6 gấu đen.', objectives: [kill('thich_khach', 8), kill('gau_den', 6)], reward: { exp: 45000, luong: 30000, items: [['nhan_bac', 1]] } });
  add('q11', { name: 'Kiếm Chủ Thúy Vân', minLevel: 52, after: 'q10', desc: 'Thúy Vân Kiếm Chủ cầm đầu đám thích khách. Hạ hắn.', objectives: [{ type: 'boss', boss: 'thanh_thanh' }], reward: { exp: 80000, luong: 50000, items: [['ruong_hong_anh', 2]] } });
  add('q12', { name: 'Hàn Ngọc', minLevel: 56, after: 'q11', desc: 'Vượt cổng phía đông Thúy Vân đến Hàn Ngọc Phong, diệt 10 hổ tuyết.', objectives: [{ type: 'visit', map: 'tuyetson' }, kill('ho_tuyet', 10)], reward: { exp: 110000, luong: 70000, items: [['ngoc_lo_hoan_lau', 3]] } });
  add('q13', { name: 'Lão Yêu Hàn Ngọc', minLevel: 68, after: 'q12', desc: 'Hàn Ngọc Lão Yêu là mối họa cuối cùng. Hạ hắn để danh chấn giang hồ.', objectives: [{ type: 'boss', boss: 'tuyet_son' }], reward: { exp: 250000, luong: 150000, kimBinh: 30, items: [['kiem_thai_cuc', 1], ['ruong_hong_anh', 3]] } });
  add('q14', { name: 'Kim Sa Cổ Đạo', minLevel: 68, after: 'q13', desc: 'Phía đông Hàn Ngọc là sa mạc Kim Sa. Vượt cổng đến đó, diệt 12 bọ cạp sa mạc.', objectives: [{ type: 'visit', map: 'sa_mac' }, kill('bo_cap', 12)], reward: { exp: 80000, luong: 90000, items: [['ruong_hong_anh', 2]] } });
  add('q15', { name: 'Cổ Mộ Đạo Tặc', minLevel: 72, after: 'q14', desc: 'Xác ướp và đạo tặc cướp bóc thương đội. Diệt 10 xác ướp và 8 đạo tặc.', objectives: [kill('xac_uop', 10), kill('sa_tac', 8)], reward: { exp: 110000, luong: 110000, items: [['huyen_tinh', 10]] } });
  add('q16', { name: 'Sa Mạc Vương', minLevel: 78, after: 'q15', desc: 'Sa Mạc Vương cai quản cả vùng cát. Cùng đồng đạo hạ hắn.', objectives: [{ type: 'boss', boss: 'sa_vuong' }], reward: { exp: 200000, luong: 160000, kimBinh: 20, items: [['ruong_hong_anh', 3]] } });
  add('q17', { name: 'Xích Viêm Cốc', minLevel: 82, after: 'q16', desc: 'Vượt cổng đông Kim Sa đến Xích Viêm Cốc, diệt 12 hỏa xà.', objectives: [{ type: 'visit', map: 'hoa_dia' }, kill('hoa_xa', 12)], reward: { exp: 180000, luong: 200000, items: [['ngoc_lo_hoan_lau', 4]] } });
  add('q18', { name: 'Ma Tướng Hỏa Ngục', minLevel: 86, after: 'q17', desc: 'Dung nham cự nhân và ma tướng canh giữ hang rồng. Diệt 8 cự nhân và 8 ma tướng.', objectives: [kill('dung_nham', 8), kill('ma_tuong', 8)], reward: { exp: 220000, luong: 260000, items: [['huyen_tinh', 15]] } });
  add('q19', { name: 'Hỏa Long Đế', minLevel: 90, after: 'q18', desc: 'Hỏa Long Đế là kẻ thù cuối cùng của võ lâm. Hạ hắn để trở thành huyền thoại.', objectives: [{ type: 'boss', boss: 'long_de' }], reward: { exp: 400000, luong: 400000, kimBinh: 60, items: [['kiem_do_long', 1], ['ruong_hong_anh', 5]] } });
  // ba ô nhiệm vụ ngày: nội dung do G.Daily dựng mỗi ngày (xem js/daily.js); đây chỉ là khung
  for (const [id, o] of [['d_1', {}], ['d_2', {}], ['d_3', { alt: ['chuong_mon'], minLevel: 10, needSect: true }]]) add(id, Object.assign({ name: 'Nhiệm Vụ Ngày', daily: true, minLevel: 1, desc: '', kind: '', objectives: [kill(null, 1)], reward: { exp: 1, luong: 1 } }, o));
  // Nhiệm vụ khám phá: đến từng thôn, thành, và sơn môn của phái mình (không theo chuỗi chính, làm lúc nào cũng được)
  const places = k => Object.values(G.Data.Maps).filter(m => m.place === k).map(m => m.id), visitAll = ids => ids.map(map => ({ type: 'visit', map }));
  add('e_thon', { name: 'Du Lãm Thôn Huyện', minLevel: 5, desc: 'Giang hồ không chỉ có Lạc Hà Thành. Hãy đặt chân đến An Hòa Thôn, Ngư Giang Thôn, Trúc Diêu Thôn, Tuyết Lĩnh Huyện và Sa Tuyền Huyện. Đường xa, có Hồi Thành Phù hay Thông Thiên Lệnh (Tạp Hóa) thì đỡ cực.', explore: true, objectives: visitAll([...places('thon'), ...places('huyen')]), reward: { exp: 2500, luong: 6000 } });
  add('e_thanh', { name: 'Du Lãm Tứ Đại Thành', minLevel: 15, after: 'e_thon', desc: 'Bốn đại thành Cẩm Tú Thành, Long Hưng Thành, Thủy Nguyệt Thành và Phong Lăng Thành phồn hoa hơn hẳn Lạc Hà Thành. Hãy ghé từng nơi để mở mang tầm mắt và nhận phần thưởng.', explore: true, objectives: visitAll(places('city')), reward: { exp: 12000, luong: 20000, kimBinh: 10 } });
  for (const m of Object.values(G.Data.Maps).filter(x => x.place === 'sect' && x.req && x.req.sect)) {
    const s = G.Data.Sects[m.req.sect];
    add('e_son_' + m.req.sect, { name: 'Về Thăm Sơn Môn ' + s.name, minLevel: 10, sect: m.req.sect, explore: true, desc: `Đã là đệ tử ${s.name}, hãy về sơn môn thăm Chưởng Môn và các sư huynh đệ (vào cổng sơn môn từ thành lớn gần nhất).`, objectives: visitAll([m.id]), reward: { exp: 3000, luong: 3000, kimBinh: 5 } });
  }
  // EXP chuỗi nhiệm vụ chính theo đường cong cấp (data/balance.js): nhiệm vụ thường ≈ 0,8 cấp, đánh trùm ≈ 1,2 cấp — hai nhiệm vụ đầu giữ nguyên để người mới có cú hích
  for (const q of Object.values(Q)) if (/^q\d/.test(q.id) && q.minLevel >= 5) q.reward.exp = Math.round(G.Balance.expToNext(q.minLevel) * (q.objectives.some(o => o.type === 'boss') ? 1.2 : 0.8) / 100) * 100;
  G.Data.Quests = Q;
})();
