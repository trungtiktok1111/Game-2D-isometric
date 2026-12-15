(function () {
  const G = globalThis.Game;
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
  const grid = (w, h, f) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => f(x, y)));
  const border = (x, y, w, h) => x === 0 || y === 0 || x === w - 1 || y === h - 1;
  function clear(tiles, x, y, r, v) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const tx = x + i, ty = y + j;
      if (ty >= 0 && ty < tiles.length && tx >= 0 && tx < tiles[0].length) tiles[ty][tx] = v;
    }
  }
  function town(w, h, seed) {
    const t = grid(w, h, (x, y) => border(x, y, w, h) ? 3 : 2);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (Math.abs(x - w / 2) < 3 || Math.abs(y - h / 2) < 3) t[y][x] = 1;
    // Houses occupy real 3×3 footprints. Keep the market cross and NPC plaza open.
    for (const x of [8, 15, 32, 39]) for (const y of [8, 15, 32, 39])
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) t[y + dy][x + dx] = 3;
    for (const [x, y] of [[13, 23], [34, 23], [23, 13], [23, 34]])
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) t[y + dy][x + dx] = 3;
    return t;
  }
  function field(w, h, seed, riverX) {
    const t = grid(w, h, (x, y) => {
      if (border(x, y, w, h)) return 3;
      const r = hash(x, y, seed);
      if (r < 0.045) return 3;
      return 0;
    });
    // A continuous winding road replaces randomly scattered contrasting soil tiles.
    for (let x = 1; x < w - 1; x++) {
      const cy = Math.round(h / 2 + 1.3 * Math.sin(x / 6));
      for (let dy = -1; dy <= 0; dy++) t[cy + dy][x] = 1;
    }
    for (let y = 1; y < h - 1; y++) {
      const rx = riverX + Math.round(3 * Math.sin(y / 5));
      for (let k = 0; k < 3; k++) t[y][rx + k] = (y >= h / 2 - 2 && y <= h / 2 + 1) ? 4 : 3;
    }
    return t;
  }
  const maps = {
    duongchau: { id: 'duongchau', name: 'Sơn Hà Đế Đô', w: 50, h: 50, safe: true, town: true, capital: true, spawn: { x: 25, y: 25 }, tiles: town(50, 50, 11), monsterSpawns: [],
      portals: [{ x: 47, y: 25, to: 'huongthuy', toX: 4, toY: 25 }],
      npcs: [{ id: 'quan_su', x: 23, y: 25 }, { id: 'tho_ren', x: 26, y: 25 }, { id: 'quan_phoban', x: 25, y: 29 }, { id: 'chuong_mon', x: 25, y: 20 }, { id: 'chuong_quay', x: 22, y: 22 }, { id: 'le_quan', x: 28, y: 22 }, { id: 'su_gia', x: 22, y: 28 }, { id: 'thuong_nhan', x: 28, y: 28 }, { id: 'ruong_chua_do', x: 21, y: 25 }] },
    huongthuy: { id: 'huongthuy', name: 'Lục Thủy Cốc', w: 50, h: 50, safe: false, spawn: { x: 4, y: 25 }, tiles: field(50, 50, 21, 24),
      monsterSpawns: [{ monster: 'heo_trang', x: 10, y: 20, count: 6 }, { monster: 'nhim_gai', x: 22, y: 11, count: 6 }, { monster: 'soi_xam', x: 12, y: 32, count: 6 }, { monster: 'gau_meo', x: 36, y: 18, count: 6 }, { monster: 'ran_doc', x: 38, y: 34, count: 5 }, { monster: 'hac_ho', x: 40, y: 10, count: 4 }],
      bossSpawn: { x: 40, y: 43 }, boss: 'thach_quy_vuong',
      portals: [{ x: 2, y: 25, to: 'duongchau', toX: 45, toY: 25 }, { x: 47, y: 25, to: 'bacthaonguyen', toX: 4, toY: 30 }], npcs: [] },
    bacthaonguyen: { id: 'bacthaonguyen', name: 'Thương Lãng Thảo Nguyên', w: 60, h: 60, safe: false, spawn: { x: 4, y: 30 }, tiles: field(60, 60, 33, 30),
      monsterSpawns: [{ monster: 'hac_ho', x: 14, y: 14, count: 6 }, { monster: 'linh_duong', x: 28, y: 12, count: 6 }, { monster: 'son_tac', x: 16, y: 44, count: 7 }, { monster: 'moc_nhan', x: 44, y: 16, count: 7 }, { monster: 'son_tac', x: 46, y: 46, count: 6 }],
      bossSpawn: { x: 48, y: 30 }, boss: 'hac_phong', portals: [{ x: 2, y: 30, to: 'huongthuy', toX: 45, toY: 25 }, { x: 57, y: 30, to: 'thanhthanh', toX: 4, toY: 30 }], npcs: [] },
    thanhthanh: { id: 'thanhthanh', name: 'Thúy Vân Sơn', w: 60, h: 60, safe: false, spawn: { x: 4, y: 30 }, tiles: field(60, 60, 45, 28),
      monsterSpawns: [{ monster: 'soi_den', x: 14, y: 16, count: 7 }, { monster: 'gau_den', x: 16, y: 44, count: 6 }, { monster: 'thach_quy', x: 27, y: 12, count: 5 }, { monster: 'thich_khach', x: 40, y: 14, count: 6 }, { monster: 'bach_vien', x: 38, y: 48, count: 5 }, { monster: 'soi_den', x: 44, y: 46, count: 6 }, { monster: 'gau_den', x: 28, y: 52, count: 5 }],
      bossSpawn: { x: 50, y: 30 }, boss: 'thanh_thanh', portals: [{ x: 2, y: 30, to: 'bacthaonguyen', toX: 55, toY: 30 }, { x: 57, y: 30, to: 'tuyetson', toX: 4, toY: 30 }], npcs: [] },
    tuyetson: { id: 'tuyetson', name: 'Hàn Ngọc Phong', w: 60, h: 60, safe: false, theme: 'snow', spawn: { x: 4, y: 30 }, tiles: field(60, 60, 57, 26),
      monsterSpawns: [{ monster: 'ho_tuyet', x: 14, y: 14, count: 6 }, { monster: 'mang_xa', x: 16, y: 46, count: 6 }, { monster: 'bang_bao', x: 30, y: 11, count: 5 }, { monster: 'bang_nhan', x: 42, y: 14, count: 6 }, { monster: 'ho_tuyet', x: 44, y: 46, count: 5 }, { monster: 'bang_nhan', x: 28, y: 52, count: 5 }],
      bossSpawn: { x: 50, y: 30 }, boss: 'tuyet_son', portals: [{ x: 2, y: 30, to: 'thanhthanh', toX: 55, toY: 30 }, { x: 57, y: 30, to: 'sa_mac', toX: 4, toY: 30 }], npcs: [] },
    sa_mac: { id: 'sa_mac', name: 'Kim Sa Cổ Đạo', w: 64, h: 64, safe: false, theme: 'sand', spawn: { x: 4, y: 32 }, tiles: field(64, 64, 69, 30),
      monsterSpawns: [{ monster: 'bo_cap', x: 14, y: 14, count: 7 }, { monster: 'xac_uop', x: 16, y: 48, count: 7 }, { monster: 'sa_bao', x: 30, y: 11, count: 6 }, { monster: 'sa_tac', x: 44, y: 14, count: 7 }, { monster: 'sa_xa', x: 46, y: 48, count: 6 }, { monster: 'xac_uop', x: 30, y: 10, count: 5 }],
      bossSpawn: { x: 52, y: 32 }, boss: 'sa_vuong', portals: [{ x: 2, y: 32, to: 'tuyetson', toX: 55, toY: 30 }, { x: 61, y: 32, to: 'hoa_dia', toX: 4, toY: 32 }], npcs: [] },
    hoa_dia: { id: 'hoa_dia', name: 'Xích Viêm Cốc', w: 64, h: 64, safe: false, theme: 'lava', spawn: { x: 4, y: 32 }, tiles: field(64, 64, 81, 30),
      monsterSpawns: [{ monster: 'hoa_xa', x: 14, y: 14, count: 7 }, { monster: 'hoa_lang', x: 16, y: 48, count: 7 }, { monster: 'viem_tich', x: 29, y: 11, count: 5 }, { monster: 'dung_nham', x: 44, y: 14, count: 6 }, { monster: 'ma_tuong', x: 46, y: 48, count: 6 }, { monster: 'viem_long', x: 38, y: 52, count: 4 }, { monster: 'hoa_lang', x: 30, y: 54, count: 5 }],
      bossSpawn: { x: 52, y: 32 }, boss: 'long_de', portals: [{ x: 2, y: 32, to: 'sa_mac', toX: 59, toY: 32 }], npcs: [] },
  };
  maps.phoban_hang = { id: 'phoban_hang', name: 'U Minh Quật (Phó Bản)', w: 36, h: 36, safe: false, dungeon: true, theme: 'snow', spawn: { x: 4, y: 18 }, tiles: grid(36, 36, (x, y) => border(x, y, 36, 36) ? 3 : (hash(x, y, 91) < 0.08 ? 3 : (hash(x, y, 92) < 0.25 ? 1 : 0))), monsterSpawns: [],
      portals: [{ x: 2, y: 18, to: 'duongchau', toX: 25, toY: 27 }], npcs: [] };
  // Two new species per outdoor region, spaced away from the portal and river.
  const additions = {
    huongthuy: [['linh_ho_rung', 14, 10, 5], ['nhen_doc', 36, 42, 4]],
    bacthaonguyen: [['ngua_hoang', 12, 30, 5], ['thao_nguyen_cuu', 42, 36, 5]],
    thanhthanh: [['son_quy', 13, 29, 5], ['kiem_linh', 46, 28, 4]],
    tuyetson: [['bang_ho', 12, 32, 5], ['tuyet_yeu', 44, 34, 5]],
    sa_mac: [['sa_trung', 14, 33, 5], ['linh_mieu_sa_mac', 44, 37, 5]],
    hoa_dia: [['hoa_bien', 13, 30, 5], ['hoa_vien', 49, 25, 5]],
  };
  for (const [id, species] of Object.entries(additions))
    for (const [monster, x, y, count] of species) maps[id].monsterSpawns.push({ monster, x, y, count });
  // Chiến trường Tống - Kim: bản đồ riêng ngoài thành (không phải khu an toàn nên dùng được kỹ năng); hai doanh trại cách nhau 24 ô, cờ đặt ở spawn ± 12
  maps.chientruong = { id: 'chientruong', name: 'Thiên Môn Quan', w: 64, h: 40, safe: false, battleground: true, theme: 'sand', spawn: { x: 32, y: 20 }, tiles: grid(64, 40, (x, y) => border(x, y, 64, 40) ? 3 : (hash(x, y, 71) < 0.045 ? 3 : (hash(x, y, 72) < 0.22 ? 1 : 0))), monsterSpawns: [],
      portals: [{ x: 2, y: 20, to: 'duongchau', toX: 25, toY: 27 }], npcs: [] };
  for (const m of Object.values(maps)) {
    const pts = [m.spawn, ...m.portals, ...m.monsterSpawns, ...m.npcs, ...(m.bossSpawn ? [m.bossSpawn] : [])];
    for (const p of pts) clear(m.tiles, p.x, p.y, 2, m.safe ? 2 : 0);
    for (const p of m.portals) { clear(m.tiles, p.toX, p.toY, 2, maps[p.to].safe ? 2 : 0); }
    for (const p of m.portals) m.tiles[p.y][p.x] = m.safe ? 2 : 1;
  }
  G.Data.Maps = maps;
  G.Data.Npcs = {
    quan_su: { id: 'quan_su', name: 'Quan Sư', dialogue: 'quan_su' },
    chuong_mon: { id: 'chuong_mon', name: 'Chưởng Môn', dialogue: 'chuong_mon' },
    chuong_quay: { id: 'chuong_quay', name: 'Chưởng Quầy', shop: 'tapHoa', dialogue: 'chuong_quay' },
    quan_phoban: { id: 'quan_phoban', name: 'Quản Phó Bản', dialogue: 'quan_phoban' },
    tho_ren: { id: 'tho_ren', name: 'Thợ Rèn', dialogue: 'tho_ren' },
    le_quan: { id: 'le_quan', name: 'Lễ Quan', dialogue: 'le_quan' },
    su_gia: { id: 'su_gia', name: 'Sứ Giả Chiến Trường', dialogue: 'su_gia' },
    thuong_nhan: { id: 'thuong_nhan', name: 'Thương Nhân Chợ', dialogue: 'thuong_nhan' },
    ruong_chua_do: { id: 'ruong_chua_do', name: 'Rương Chứa Đồ', dialogue: 'ruong_chua_do' },
  };
  G.Data.Shops = {
    tapHoa: { id: 'tapHoa', name: 'Tạp Hóa', tabs: ['Tiện ích', 'Quý Hiếm', 'Thú Cưỡi', 'Quà Tặng', 'Đề Cử', 'Trang Bị'], stock: [
      { item: 'hp_potion', cur: 'luong', tab: 0 }, { item: 'mp_potion', cur: 'luong', tab: 0 }, { item: 'hoi_thanh_phu', cur: 'luong', tab: 0 }, { item: 'giay_co', cur: 'luong', tab: 0 }, { item: 'mu_vai', cur: 'luong', tab: 0 }, { item: 'dai_vai', cur: 'luong', tab: 0 }, { item: 'ho_uyen_vai', cur: 'luong', tab: 0 }, { item: 'boi_go', cur: 'luong', tab: 0 }, { item: 'ao_vai', cur: 'luong', tab: 0 }, { item: 'nhan_dong', cur: 'luong', tab: 0 },
      { item: 'ruong_hong_anh', cur: 'kimBinh', tab: 1, price: 1300 }, { item: 'ruong_dong_sat', cur: 'kimBinh', tab: 1, price: 1300 }, { item: 'the_giao_dich', cur: 'kimBinh', tab: 1, price: 300 },
      { item: 'ngoc_lo_hoan_lau', cur: 'kimBinh', tab: 1, price: 80 }, ...['do', 'lam', 'luc', 'tim', 'vang'].map(k => ({ item: `ngoc_${k}_1`, cur: 'kimBinh', tab: 1, price: 6 })), { item: 'huyen_tinh', cur: 'kimBinh', tab: 1, price: 40 }, { item: 'thong_thien_lenh', cur: 'kimBinh', tab: 1, price: 20 }, { item: 'trung_thu_cung', cur: 'kimBinh', tab: 1, price: 60 },
      { item: 'ngua_xich_tho', cur: 'luong', tab: 2 }, { item: 'ngua_bach_long', cur: 'kimBinh', tab: 2, price: 30 },
      { item: 'kiem_kim', cur: 'luong', tab: 4 }, { item: 'day_chuyen_ngoc', cur: 'luong', tab: 4 },
      ...['non_truc', 'ao_da', 'giay_vai_gai', 'khoi_dong', 'hai_phi_van', 'quan_ngoc', 'hai_dap_tuyet', 'day_ho_phach', 'nhan_vang'].map(item => ({ item, cur: 'luong', tab: 5 })),
    ] },
  };
  // trang bị thường (không thuộc bộ) từ Lv10 đều mua được bằng lượng: giá ≈ 100/200/400 lần lượng thu mỗi con quái cùng cấp (Lv10–39 / 40–69 / 70+); bộ trang bị và đồ cực phẩm chỉ do trùm rơi
  if (G.Data.Items) { const T = G.Data.Shops.tapHoa.stock, GEAR = G.Data.GearTypes;
    for (const i of Object.values(G.Data.Items)) if (GEAR.includes(i.type) && !i.set && (i.reqLevel || 1) >= 10) {
      const L = i.reqLevel, price = Math.round((5 + 6 * L) * (L >= 70 ? 400 : L >= 40 ? 200 : 100) / 100) * 100, e = T.find(x => x.item === i.id);
      if (e) Object.assign(e, { cur: 'luong', price }); else T.push({ item: i.id, cur: 'luong', tab: 5, price });
    } }
  // gợi ý nơi luyện theo cấp: tên bản đồ thật của game, và tên khu vực trong bãi săn môn phái (xem G.Data.SectAreas)
  G.Data.LevelGuide = [
    { from: 10, to: 20, maps: ['Phượng Hoàng Thành (bãi quanh thành)', 'Huyền Vũ Thành (bãi quanh thành)', 'Chu Tước Thành (bãi quanh thành)', 'Bạch Hổ Thành (bãi quanh thành)', 'Ngoại Viên (bãi môn phái)'] },
    { from: 20, to: 30, maps: ['Lục Thủy Cốc', 'Sơn Đạo (bãi môn phái)', 'Thương Lãng Thảo Nguyên'] },
    { from: 30, to: 40, maps: ['Thương Lãng Thảo Nguyên', 'Lâm Hải (bãi môn phái)'] },
    { from: 40, to: 50, maps: ['Thúy Vân Sơn', 'Thạch Lâm (bãi môn phái)'] },
    { from: 50, to: 60, maps: ['Thúy Vân Sơn', 'Hàn Cốc (bãi môn phái)'] },
    { from: 60, to: 70, maps: ['Hàn Ngọc Phong', 'Mê Vụ Cốc (bãi môn phái)'] },
    { from: 70, to: 80, maps: ['Kim Sa Cổ Đạo', 'Cổ Điện Di Tích (bãi môn phái)'] },
    { from: 80, to: 90, maps: ['Xích Viêm Cốc', 'Tuyệt Đỉnh Cấm Địa (bãi môn phái)'] },
    { from: 90, to: 99, maps: ['Xích Viêm Cốc (boss Long Đế)', 'Phó bản U Minh Quật'] },
  ];

})();

