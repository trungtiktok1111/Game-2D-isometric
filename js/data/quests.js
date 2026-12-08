(function () {
  // Chuỗi nhiệm vụ chính (13 bước) + 2 nhiệm vụ ngày. Mục tiêu: kill / collect / visit / sect / boss / level.
  const G = globalThis.Game;
  const kill = (monster, n) => ({ type: 'kill', monster, n });
  const Q = {};
  const add = (id, o) => { Q[id] = Object.assign({ id, giver: 'quan_su', objectives: [], reward: {} }, o); };
  add('q01', { name: 'Nhập Giang Hồ', minLevel: 1, desc: 'Heo rừng phá hoại ruộng vườn quanh Hương Thủy Động. Hãy dẹp bớt chúng để làm quen với võ công.', objectives: [kill('heo_trang', 6)], reward: { exp: 150, luong: 600, items: [['hp_potion', 5]] } });
  add('q02', { name: 'Sói Rừng', minLevel: 3, after: 'q01', desc: 'Bầy sói xám thường tấn công người qua đường. Hạ 8 con.', objectives: [kill('soi_xam', 8)], reward: { exp: 400, luong: 900, items: [['mp_potion', 5]] } });
  add('q03', { name: 'Gấu Mèo Phá Rẫy', minLevel: 8, after: 'q02', desc: 'Hạ 8 gấu mèo và mang về 2 Mảnh Sách Rèn chúng làm rơi.', objectives: [kill('gau_meo', 8), { type: 'collect', item: 'manh_sach_ren', n: 2 }], reward: { exp: 900, luong: 1500, items: [['nhan_dong', 1]] } });
  add('q04', { name: 'Nhập Môn', minLevel: 10, after: 'q03', desc: 'Đã đến lúc chọn một môn phái. Gặp Chưởng Môn ở Dương Châu và gia nhập.', objectives: [{ type: 'sect' }], reward: { exp: 1500, luong: 3000, items: [['hp_potion', 10]] } });
  add('q05', { name: 'Rắn Độc Hoành Hành', minLevel: 15, after: 'q04', desc: 'Rắn độc đầy khắp bờ sông. Tiêu diệt 10 con.', objectives: [kill('ran_doc', 10)], reward: { exp: 3200, luong: 4000, items: [['huyen_tinh', 3]] } });
  add('q06', { name: 'Hổ Dữ', minLevel: 22, after: 'q05', desc: 'Hắc hổ ăn thịt dân làng. Hạ 8 con.', objectives: [kill('hac_ho', 8)], reward: { exp: 6500, luong: 6000, items: [['ruong_dong_sat', 1]] } });
  add('q07', { name: 'Hạ Trại Chủ', minLevel: 30, after: 'q06', desc: 'Hắc Phong Trại Chủ chiếm cứ Mạc Bắc Thảo Nguyên. Cùng đồng đạo hạ hắn (cần gây sát thương).', objectives: [{ type: 'boss', boss: 'hac_phong' }], reward: { exp: 14000, luong: 12000, items: [['ruong_hong_anh', 1]] } });
  add('q08', { name: 'Dẹp Sơn Tặc', minLevel: 32, after: 'q07', desc: 'Tàn quân của Trại Chủ còn lẩn trốn. Diệt 12 sơn tặc.', objectives: [kill('son_tac', 12)], reward: { exp: 18000, luong: 15000, items: [['giay_van_ly', 1]] } });
  add('q09', { name: 'Tiến Về Thanh Thành', minLevel: 40, after: 'q08', desc: 'Đi qua cổng phía đông Mạc Bắc để đến Thanh Thành Sơn, rồi diệt 10 sói đen.', objectives: [{ type: 'visit', map: 'thanhthanh' }, kill('soi_den', 10)], reward: { exp: 30000, luong: 22000, items: [['huyen_tinh', 8]] } });
  add('q10', { name: 'Thích Khách Bóng Đêm', minLevel: 46, after: 'q09', desc: 'Thích khách từ Thanh Thành Sơn đe dọa dân lành. Diệt 8 thích khách và 6 gấu đen.', objectives: [kill('thich_khach', 8), kill('gau_den', 6)], reward: { exp: 45000, luong: 30000, items: [['nhan_bac', 1]] } });
  add('q11', { name: 'Kiếm Chủ Thanh Thành', minLevel: 52, after: 'q10', desc: 'Thanh Thành Kiếm Chủ cầm đầu đám thích khách. Hạ hắn.', objectives: [{ type: 'boss', boss: 'thanh_thanh' }], reward: { exp: 80000, luong: 50000, items: [['ruong_hong_anh', 2]] } });
  add('q12', { name: 'Tuyết Sơn', minLevel: 56, after: 'q11', desc: 'Vượt cổng phía đông Thanh Thành đến Tuyết Sơn Đỉnh, diệt 10 hổ tuyết.', objectives: [{ type: 'visit', map: 'tuyetson' }, kill('ho_tuyet', 10)], reward: { exp: 110000, luong: 70000, items: [['ngoc_lo_hoan_lau', 3]] } });
  add('q13', { name: 'Lão Yêu Tuyết Sơn', minLevel: 65, after: 'q12', desc: 'Tuyết Sơn Lão Yêu là mối họa cuối cùng. Hạ hắn để danh chấn giang hồ.', objectives: [{ type: 'boss', boss: 'tuyet_son' }], reward: { exp: 250000, luong: 150000, kimBinh: 30, items: [['kiem_thai_cuc', 1], ['ruong_hong_anh', 3]] } });
  add('d_kill', { name: 'Nhiệm Vụ Ngày: Trừ Hại', daily: true, minLevel: 5, desc: 'Tiêu diệt 30 quái bất kỳ. Làm lại được mỗi ngày.', objectives: [kill(null, 30)], reward: { exp: 2000, luong: 3000, items: [['hp_potion', 5]] } });
  add('d_sect', { name: 'Môn Phái Hàng Ngày', daily: true, minLevel: 10, needSect: true, desc: 'Vì danh dự môn phái, tiêu diệt 20 quái bất kỳ. Làm lại được mỗi ngày.', objectives: [kill(null, 20)], reward: { exp: 3000, luong: 2000, items: [['huyen_tinh', 2]] } });
  G.Data.Quests = Q;
})();
