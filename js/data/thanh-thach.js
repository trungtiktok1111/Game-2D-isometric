(function () {
  // Bản dựng thử Thanh Thạch Thôn: mặt bằng 96×96, chèn vào bãi săn 240×240 ở wild.js.
  // Tọa độ trong bản vẽ docs/maps/thanh-thach-thon.md là tọa độ lõi; lúc chơi cộng 72 vào x,y.
  const G = globalThis.Game, PL = G.Places, M = PL.MAT, Maps = G.Data.Maps;
  const p = new PL.Place({ id: 'lang_hoa_binh', name: 'Thanh Thạch Thôn', w: 96, h: 96, kind: 'thon', seed: 101, base: M.grass });
  const place = (k, x, y) => { if (!p.put(k, x, y, PL.FACE[k] === 'R')) throw Error('Thanh Thạch: vị trí tài nguyên bị chặn ' + k + ' ' + x + ',' + y); };

  // Địa hình và luồng di chuyển trước; không có đường đi xuyên suối ngoài hai cầu.
  p.water(23, 2, 4, 92);
  p.road([[3, 47], [92, 47]], 3);
  p.road([[4, 69], [35, 69], [35, 48]], 2);
  p.road([[32, 29], [70, 29], [70, 48]], 2);
  p.road([[35, 48], [35, 66], [68, 66], [68, 48]], 2);
  p.road([[55, 48], [55, 76], [82, 76]], 2);
  p.road([[69, 48], [69, 63], [82, 63]], 2);
  p.bridge(23, 47, 4, 3);
  p.bridge(23, 69, 4, 2);
  place('kt1_gieng_da', 54, 40); // giếng đá trung tính; cần duyệt hoặc vẽ giếng Thanh Thạch
  p.rect(38, 36, 21, 19, M.dirt, 2); // sân tụ họp và vùng tạo nhân vật
  p.rect(43, 35, 10, 1, M.stone, 2); // thềm đình, tách khỏi footprint

  // Cụm nhà có chức năng rõ; nhà ở mép bắc ngõ quay ra lối đi, không lấn đường.
  for (const [k, x, y] of [
    ['dq_nha_tranh', 30, 23], ['dq_nha_vach_dat', 38, 23], ['dq_kho_lua', 60, 23],
    ['dq_nha_tranh', 72, 34], ['dq_nha_vach_dat', 80, 34], ['dq_chuong_trau', 83, 56],
    ['dq_nha_tranh', 40, 59], ['dq_nha_vach_dat', 49, 59], ['dq_coi_xay_lua', 61, 58],
    ['dq_nha_tranh', 39, 70], ['dq_kho_lua', 47, 70], ['dq_choi_canh_ruong', 71, 69],
    ['dq_nha_vach_dat', 32, 39], ['dq_nha_tranh', 75, 40],
    ['dq_nha_tranh', 31, 15], ['dq_nha_vach_dat', 40, 15], ['dq_nha_tranh', 50, 17],
    ['dq_nha_vach_dat', 72, 21], ['dq_nha_tranh', 81, 21],
    ['dq_nha_vach_dat', 62, 36], ['dq_nha_tranh', 84, 43],
    ['dq_nha_tranh', 40, 77],
    ['dq_nha_vach_dat', 31, 57], ['dq_nha_tranh', 32, 73],
  ]) place(k, x, y);
  // Đình trong bản mẫu dùng nhà mái tranh cùng họ với thôn; cần vẽ đình chuyên dụng để thay.
  place('dq_nha_vach_dat', 45, 31);
  place('dq_cay_da', 38, 32);
  for (const [k, x, y] of [
    ['dq_dong_rom', 63, 53], ['dq_xe_keo_thoc', 72, 55], ['dq_sap_phoi_lua', 59, 72],
    ['dq_bao_thoc', 75, 72], ['dq_bu_nhin', 85, 82], ['dq_coi_gia_gao', 65, 71],
    ['dq_bui_tre', 30, 31], ['dq_bui_tre', 81, 29], ['dq_bui_tre', 32, 78],
  ]) place(k, x, y);
  // Ruộng nằm theo khoảnh, không rải đều trên sân/đường; các bụi lúa là sprite cùng bộ dq.
  for (let y = 79; y < 89; y += 2) for (let x = 53; x < 85; x += 3) p.put('dq_khom_lua_chin', x, y);
  // Ba khoảnh cây có ranh rõ; khoảng trống quanh cổng, cầu và đường giữ nguyên.
  for (const [x0, x1, y0, y1] of [[5, 19, 9, 41], [6, 18, 75, 88], [33, 88, 6, 12], [79, 91, 8, 30]]) {
    for (let y = y0; y < y1; y += 3) for (let x = x0; x < x1; x += 3) {
      if ((x * 7 + y * 11) % 5 !== 0) p.put((x + y) % 7 === 0 ? 'dq_cay_da' : 'dq_bui_tre', x, y);
    }
  }
  for (let y = 81; y < 90; y += 2) for (let x = 30; x < 41; x += 2) p.put('dq_khom_lua_chin', x, y);
  p.npc('ruong_chua_do', 44, 43);
  p.npc('chuong_quay', 51, 43);
  p.npc('tho_ren', 41, 51);
  p.npc('thuong_nhan', 55, 51);
  p.spawn = { x: 48, y: 49 };
  // Giữ ID và hai đích cũ để bản lưu, cổng Đế Đô và Lục Thủy Cốc tiếp tục khớp.
  const old = Maps.lang_hoa_binh;
  for (const q of old.portals) p.portal(q.x, q.y, q.to, q.toX, q.toY);
  Maps.lang_hoa_binh = p.finish({ layout: 'thanh-thach-v1-draft' });
})();
