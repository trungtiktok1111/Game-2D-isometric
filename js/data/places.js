(function () {
  // Thôn, thành thị, sơn môn: dựng từ sprite lẻ (G.Data.Props) lên nền do game tự vẽ. Mỗi nơi là một công thức xác định theo seed,
  // cùng một kết quả trên client và máy chủ. Ô chặn (tiles=3) suy ra từ chân công trình nên đường đi luôn khớp hình vẽ.
  const G = globalThis.Game, P = G.Data.Props || {}, Maps = G.Data.Maps;
  const grid = (w, h, v) => Array.from({ length: h }, () => Array(w).fill(v));
  const rngf = seed => { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 1013904223) >>> 0; return s / 4294967296; }; };
  // ô chiếm theo loại sprite: b nhà, s quầy, w tường/cổng, f cảnh lớn, t cây, p đồ nhỏ
  function fpOf(k) {
    const p = P[k]; if (!p) return -1;
    const w = p.w, t = p.tag;
    if (t === 'b') return Math.max(2, Math.round(w / 64));
    if (t === 's') return w >= 95 ? 2 : 1;
    if (t === 'w') return Math.max(1, Math.round(w / 64));
    if (t === 'f') return w >= 100 ? 2 : 1;
    if (t === 't') return w >= 80 ? 1 : 0;
    if (t === 'p') return w >= 60 ? 1 : 0;
    return 0;
  }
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
    pick(a) { return a[Math.floor(this.r() * a.length)]; }
    // dãy nhà dọc theo đường nằm ngang (row, các cột x0..x1, bề rộng wd) hoặc đường đứng (kiểu 'v'); side: -1 phía trên/trái, +1 phía dưới/phải
    along(dir, a0, a1, at, wd, side, kinds, gap = 0, skip = 0.0) {
      let c = a0;
      while (c < a1) {
        const k = this.pick(kinds), fp = Math.max(1, fpOf(k)); if (fpOf(k) < 0) continue;
        let x, y;
        if (dir === 'h') { x = c; y = side < 0 ? at - fp : at + wd; } else { y = c; x = side < 0 ? at - fp : at + wd; }
        if (this.r() >= skip && this.put(k, x, y, this.r() < 0.5)) c += fp + gap; else c += 1;
      }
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
        spawn: this.spawn, monsterSpawns: [], portals: this.portals, npcs: this.npcs, outer: this.ground[0][0] }, extra || {});
      Maps[m.id] = m; return m;
    }
  }
  G.Places = { Place, fpOf, MAT, rngf };
  // dải cây theo bối cảnh
  const FOREST = {
    plain: ['dq_cay_da', 'dq_bui_tre', 'rt_da_co_thu', 'kt2_cay_lieu', 'dq_cay_da', 'dq_bui_tre'],
    snow: ['m19_cum_tung_tuyet', 'm19_cum_tung_tuyet', 'tl_thong_tuyet', 'm19_tre_moc_tuyet', 'm19_mai_trang'],
    mount: ['m22_tung_nui', 'm22_tung_nui', 'm22_bach_qua', 'm22_da_reu', 'vs_thong_nui', 'm22_khom_truc'],
  };
  G.Places.FOREST = FOREST;
  G.Places.registry = [];
})();
