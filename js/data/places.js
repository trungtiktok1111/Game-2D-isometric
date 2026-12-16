(function () {
  // Thôn, thành thị, sơn môn: dựng từ sprite lẻ (G.Data.Props) lên nền do game tự vẽ. Mỗi nơi là một công thức xác định theo seed,
  // cùng một kết quả trên client và máy chủ. Ô chặn (tiles=3) suy ra từ chân công trình nên đường đi luôn khớp hình vẽ.
  const G = globalThis.Game, P = G.Data.Props || {}, Maps = G.Data.Maps;
  // Chỉ dùng hình vẽ góc nhìn isometric. Các hình vẽ nhìn ngang / nhìn thẳng (hàng rào, guồng nước, cầu nhìn từ trên, giá, cờ, cột đèn...) bị loại khỏi mọi bản đồ.
  const NON_ISO = ['dq_banh_guong_roi', 'dq_cau_da_doc', 'dq_cau_tre', 'dq_gia_do_guong', 'dq_goc_hang_rao_tre', 'dq_hang_rao_tre_thang', 'dq_guong_nuoc', 'dq_nha_vach_dat', 'dq_bu_nhin',
    'kn_tru_da_nut', 'kt1_den_long_pho', 'm17_den_cam_tay', 'm17_co_hieu', 'm17_cot_neo', 'm17_thung_troi', 'm18_co_rach', 'm18_long_den_sat', 'm19_den_va_bien_go', 'm19_khung_phoi_thao_duoc',
    'm20_gia_phoi_vai', 'm21_den_tru_do', 'm21_den_xanh_ngoc', 'm21_gia_treo_den', 'm22_gia_con_tap', 'm22_trong_chua', 'm22_tru_go_tap', 'm22_xe_day', 'm23_cot_co_vai', 'm23_gia_luoi',
    'm23_hang_rao_tre', 'm23_gia_gay_tap', 'tl_co_hac', 'tl_coc_tap_vo', 'tl_gia_binh_khi', 'tl_bang_trang_khuyet',
    'ht_cua_cung', 'ht_phu_de', 'ht_dien_chau', 'tl_cong_son_mon', 'tl_gac_chuong', 'tl_lo_ren', 'tl_vo_duong', 'tl_san_da_tuyet', 'tl_thac_dong_bang', 'tl_san_hac_bat_giac',
    'dq_chuong_trau', 'dq_coi_xay_lua', 'dq_nha_tranh', 'kt1_gieng_da'];
  for (const k of NON_ISO) delete P[k];   // ảnh và khai báo của các hình này đã xóa khỏi kho; danh sách giữ lại làm hàng rào kiểm thử
  const grid = (w, h, v) => Array.from({ length: h }, () => Array(w).fill(v));
  const rngf = seed => { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 1013904223) >>> 0; return s / 4294967296; }; };
  // Nhân vật cao ~65px trên màn hình, ô rộng 64px: ảnh gốc của gói vẽ nhà chỉ cao hơn người ~1,6 lần nên phóng lên theo loại để nhà cao ~3 người, cây to hơn người, đồ nhỏ vẫn vừa tay
  const SCALE = { b: 1.75, s: 1.55, w: 1.55, f: 1.5, t: 1.35, p: 1.35 };
  const scaleOf = k => { const p = P[k]; return p ? (SCALE[p.tag] || 1) : 1; };
  // ô chiếm theo loại sprite (theo cỡ đã phóng): b nhà, s quầy, w tường/cổng, f cảnh lớn, t cây, p đồ nhỏ
  function fpOf(k) {
    const p = P[k]; if (!p) return -1;
    const w = p.w * scaleOf(k), t = p.tag;
    if (t === 'b') return Math.max(2, Math.round(w / 64));
    if (t === 's') return Math.max(1, Math.round(w / 64));
    if (t === 'w') return Math.max(1, Math.round(w / 64));
    if (t === 'f') return w >= 100 ? 2 : 1;
    if (t === 't') return w >= 80 ? 1 : 0;
    if (t === 'p') return w >= 60 ? 1 : 0;
    return 0;
  }
  // Mặt tiền (cửa, bậc thềm, quầy) của ảnh gốc quay về góc dưới-trái ('L', hướng Tây Nam = +y) hay dưới-phải ('R', hướng Đông Nam = +x). Ảnh không ghi ở đây là mặt tiền nhìn thẳng, lật thế nào cũng được.
  // Camera chỉ thấy hai mặt này, nên lật ngang là cách duy nhất xoay mặt tiền cho hợp đường.
  const FACE = { dq_kho_lua: 'L', dq_choi_canh_ruong: 'L', m23_nha_nghi: 'L', m23_tong_da: 'L', m19_nha_tam_khoang: 'L', m20_tra_quan: 'L', m22_vo_duong: 'L', vs_dinh_thien: 'L', m18_lo_ren: 'L', kn_dien_do: 'L',
    pc_01: 'R', pc_02: 'L', m17_choi_mai_la: 'R', ht_nha_pho: 'R', m22_nha_kho: 'R' };
  const flipFor = (k, want, r) => FACE[k] && want ? FACE[k] !== want : r() < 0.5;   // want: 'L' | 'R' | undefined (không ưu tiên)
  const MAT = { grass: 0, dirt: 1, stone: 2, water: 3, plank: 4 };
  class Place {
    constructor(o) {
      Object.assign(this, { id: o.id, name: o.name, w: o.w, h: o.h, kind: o.kind, theme: o.theme || 'grass', seed: o.seed });
      this.r = rngf(o.seed);
      this.tiles = grid(o.w, o.h, 0); this.ground = grid(o.w, o.h, o.base ?? 0); this.occ = grid(o.w, o.h, 0);   // occ: 0 trống, 1 công trình, 2 đường, 3 nước
      this.props = []; this.npcs = []; this.portals = [];
    }
    inb(x, y, m = 1) { return x >= m && y >= m && x < this.w - m && y < this.h - m; }
    rect(x, y, w, h, mat, occ) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.inb(i, j, 0)) { this.ground[j][i] = mat; if (occ !== undefined && (this.occ[j][i] === 0 || this.occ[j][i] === 2)) this.occ[j][i] = occ; } }
    road(pts, wd, mat = MAT.dirt) {   // đường gấp khúc theo trục
      for (let k = 0; k + 1 < pts.length; k++) {
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
        this.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + wd, Math.abs(y1 - y0) + wd, mat, 2);
      }
    }
    water(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.inb(i, j, 1)) { this.ground[j][i] = MAT.water; this.tiles[j][i] = 3; this.occ[j][i] = 3; } }
    bridge(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.inb(i, j, 0)) { this.ground[j][i] = MAT.plank; this.tiles[j][i] = 4; this.occ[j][i] = 2; } }
    put(k, x, y, flip, pass) {   // pass: cổng/vòm cho đi xuyên, không chặn ô
      const fp = fpOf(k); if (fp < 0) return false;
      const n = Math.max(1, fp);
      for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (!this.inb(i, j, 1) || this.occ[j][i] !== 0) return false;
      if (fp > 0) for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) { this.occ[j][i] = pass ? 2 : 1; if (!pass) this.tiles[j][i] = 3; }
      this.props.push({ k, x, y, fp, flip: !!flip, pass: !!pass }); return true;
    }
    faceTo(k, x, y, tx, ty) { const dx = tx - x, dy = ty - y; return flipFor(k, dy >= dx ? 'L' : 'R', this.r); }   // lật cho mặt tiền quay về điểm (tx,ty) (quảng trường, sân chính...)
    pick(a) { return a[Math.floor(this.r() * a.length)]; }
    // dãy nhà dọc theo đường nằm ngang (row, các cột x0..x1, bề rộng wd) hoặc đường đứng (kiểu 'v'); side: -1 phía trên/trái, +1 phía dưới/phải
    along(dir, a0, a1, at, wd, side, kinds, gap = 0, skip = 0.0) {
      let c = a0;
      while (c < a1) {
        const k = this.pick(kinds), fp = Math.max(1, fpOf(k)); if (fpOf(k) < 0) continue;
        let x, y;
        if (dir === 'h') { x = c; y = side < 0 ? at - fp : at + wd; } else { y = c; x = side < 0 ? at - fp : at + wd; }
        const want = dir === 'h' ? (side < 0 ? 'L' : undefined) : (side < 0 ? 'R' : undefined);   // phía thấy được mặt tiền: nhà bắc đường ngang quay Tây Nam, nhà tây đường dọc quay Đông Nam
        if (this.r() >= skip && this.put(k, x, y, flipFor(k, want, this.r))) c += fp + gap; else c += 1;
      }
    }
    // hàng nhà thẳng hàng: mép nam của nhà chạm ngõ y=lane, mặt tiền quay nam (SW), cách nhau gap ô, né các đoạn x trong avoid. Trả về số nhà đã dựng
    row(lane, x0, x1, kinds, gap = 1, avoid = []) {
      let c = x0, n = 0;
      while (c < x1) {
        const k = this.pick(kinds), fp = Math.max(1, fpOf(k)); if (fpOf(k) < 0) continue;
        const bad = avoid.find(([a, b]) => c + fp - 1 >= a && c <= b);
        if (bad) { c = bad[1] + 1; continue; }
        if (c + fp > x1) break;
        if (this.put(k, c, lane - fp, FACE[k] === 'R')) { n++; c += fp + gap; } else c++;
      }
      return n;
    }
    scatter(kinds, n, x0, y0, x1, y1) {   // rải cảnh vật ngẫu nhiên trong vùng, né chỗ đã có
      for (let i = 0, t = 0; i < n && t < n * 8; t++) { const x = x0 + Math.floor(this.r() * (x1 - x0)), y = y0 + Math.floor(this.r() * (y1 - y0)); if (this.put(this.pick(kinds), x, y, this.r() < 0.5)) i++; }
    }
    forest(kinds, band, density) {   // viền rừng/núi: hai ô ngoài cùng là đá/cây chặn, các ô sau thưa dần
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const d = Math.min(x, y, this.w - 1 - x, this.h - 1 - y);
        if (d < 2) { this.tiles[y][x] = 3; this.occ[y][x] = this.occ[y][x] || 1; continue; }
      }
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const d = Math.min(x, y, this.w - 1 - x, this.h - 1 - y);
        if (d < band && this.r() < density * (1 - d / (band + 1))) this.put(this.pick(kinds), x, y, this.r() < 0.5);
      }
      for (let x = 0; x < this.w; x++) for (const y of [0, this.h - 1]) if (this.r() < 0.5) this.props.push({ k: this.pick(kinds), x, y, fp: 0, flip: this.r() < 0.5 });
      for (let y = 1; y < this.h - 1; y++) for (const x of [0, this.w - 1]) if (this.r() < 0.5) this.props.push({ k: this.pick(kinds), x, y, fp: 0, flip: this.r() < 0.5 });
    }
    clear(x, y, rad, mat) { for (let j = y - rad; j <= y + rad; j++) for (let i = x - rad; i <= x + rad; i++) if (this.inb(i, j, 0)) { this.tiles[j][i] = 0; if (this.occ[j][i] === 1) this.occ[j][i] = 0; if (mat !== undefined) this.ground[j][i] = mat; } }
    npc(id, x, y) { this.clear(x, y, 0); for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (this.inb(i, j, 0) && this.occ[j][i] === 0) this.occ[j][i] = 2; this.npcs.push({ id, x, y }); }   // chừa lối quanh NPC
    portal(x, y, to, toX, toY, mat = MAT.dirt) { this.clear(x, y, 2, mat); this.occ.forEach((row, j) => row.forEach((v, i) => { if (Math.abs(i - x) <= 2 && Math.abs(j - y) <= 2) this.occ[j][i] = 2; })); this.portals.push({ x, y, to, toX, toY }); }
    finish(extra) {
      // đạo cụ chặn nằm trên đường/nước vừa dọn thì bỏ, tránh nhà giữa đường
      this.props = this.props.filter(p => p.fp === 0 || p.pass || (() => { for (let j = p.y; j < p.y + p.fp; j++) for (let i = p.x; i < p.x + p.fp; i++) if (this.tiles[j][i] !== 3) return false; return true; })());
      const m = Object.assign({ id: this.id, name: this.name, w: this.w, h: this.h, safe: true, town: true, place: this.kind, theme: this.theme, tiles: this.tiles, ground: this.ground, props: this.props,
        spawn: this.spawn, monsterSpawns: [], portals: this.portals, npcs: this.npcs, outer: this.ground[0][0], arches: this.arches || [],
        decks: (this.arches || []).map(([x0, y0, x1, y1, d]) => [x0, y0, x1, y1, d === 'x' ? 'u' : 'v']) }, extra || {});   // cầu vòm đá vẽ bằng code (môi trường đọc m.decks)
      Maps[m.id] = m; return m;
    }
  }
  // Khu an toàn: hình chữ nhật {x0,y0,x1,y1}, hoặc thêm vùng lưới (g: cỡ ô lưới, n: số ô mỗi hàng, cells: chuỗi '0'/'1' theo hàng) cho thành có tường đi theo dáng thân thần thú
  const inSafe = (z, x, y) => !!z && x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1 && (!z.cells || z.cells.charCodeAt(Math.floor(y / z.g) * z.n + Math.floor(x / z.g)) === 49);
  const rectsOf = z => z._rects || Object.defineProperty(z, '_rects', { value: [...z.cells].flatMap((c, i) => c === '1' ? [[(i % z.n) * z.g, Math.floor(i / z.n) * z.g, (i % z.n) * z.g + z.g - 1, Math.floor(i / z.n) * z.g + z.g - 1]] : []) })._rects;
  const gapRect = (x0, y0, x1, y1, x, y) => Math.max(x0 - x, x - x1, y0 - y, y - y1, 0);
  // khoảng cách Chebyshev tới ô an toàn gần nhất, tính sẵn một lần cho cả lưới vùng (n·g ô mỗi cạnh) bằng loang 8 hướng; ngoài lưới thì dò từng ô lưới
  const gapGrid = z => z._d || Object.defineProperty(z, '_d', { value: (() => { const S = z.n * z.g, d = new Int16Array(S * S).fill(-1), q = new Int32Array(S * S); let t = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (z.cells.charCodeAt(Math.floor(y / z.g) * z.n + Math.floor(x / z.g)) === 49) { d[y * S + x] = 0; q[t++] = y * S + x; }
    for (let h = 0; h < t; h++) { const i = q[h], x = i % S, y = (i - x) / S; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const X = x + k, Y = y + j; if (X < 0 || Y < 0 || X >= S || Y >= S) continue; const m = Y * S + X; if (d[m] < 0) { d[m] = d[i] + 1; q[t++] = m; } } }
    return d; })() })._d;
  const safeGap = (z, x, y) => { if (!z) return Infinity; if (!z.cells) return gapRect(z.x0, z.y0, z.x1, z.y1, x, y); const S = z.n * z.g;
    if (x >= 0 && y >= 0 && x < S && y < S) { const v = gapGrid(z)[y * S + x]; if (v >= 0) return v; } return Math.min(...rectsOf(z).map(r => gapRect(...r, x, y))); };   // số ô (Chebyshev) ra tới khu an toàn
  G.Places = { Place, fpOf, scaleOf, FACE, MAT, rngf, NON_ISO, inSafe, safeGap };
  // dải cây theo bối cảnh
  const FOREST = {
    plain: ['dq_cay_da', 'dq_bui_tre', 'rt_da_co_thu', 'kt2_cay_lieu', 'dq_cay_da', 'dq_bui_tre'],
    snow: ['m19_cum_tung_tuyet', 'm19_cum_tung_tuyet', 'tl_thong_tuyet', 'm19_tre_moc_tuyet', 'm19_mai_trang'],
    mount: ['m22_tung_nui', 'm22_tung_nui', 'm22_bach_qua', 'm22_da_reu', 'vs_thong_nui', 'm22_khom_truc'],
  };
  G.Places.FOREST = FOREST;
  G.Places.registry = [];
})();
