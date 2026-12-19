(function () {
  // Painted scenery is kept separate from collision tiles. Ground is drawn first;
  // props enter the same depth sort as actors so feet can pass in front of walls.
  const G = globalThis.Game, M = G.Map;
  const HW = G.Const.TILE_W / 2, HH = G.Const.TILE_H / 2;
  const ART = G.Data.SceneryArt;   // ảnh cảnh kiểu cũ (khai báo trong map.js để trình chỉnh sửa bản đồ cũng dùng)
  const SIZE = {
    shop: [170, 140], pavilion: [165, 164], bamboo: [90, 81],
    tree: [104, 57], rock: [84, 65], pine: [99, 108],
    ruin: [135, 120], spire: [95, 87]
  };
  const images = {};
  const surface = {}, pattern = {};
  for (const name of ['painted_paving', 'painted_grass', 'painted_snow', 'painted_sand', 'painted_lava']) {
    const im = new Image(); im.src = 'assets/environment/' + name + '.webp';
    im.onload = () => { pattern[name] = null; chunkSig = ''; }; surface[name] = im;   // vân nền vừa tải: dựng lại các khối nền
  }
  function painted(ctx, name) {   // vân nền neo theo toạ độ thế giới (khối nền vẽ trong hệ toạ độ thế giới)
    const im = surface[name]; if (!im || !im.complete || !im.naturalWidth) return null;
    if (!pattern[name]) { pattern[name] = ctx.createPattern(im, 'repeat'); if (pattern[name].setTransform) pattern[name].setTransform(new DOMMatrix().scale(.22, .11)); }
    return pattern[name];
  }
  for (const [key, file] of Object.entries(ART)) {
    const img = new Image();
    img.src = 'assets/environment/' + file + '.webp';
    images[key] = img;
  }
  const propImgs = {};   // sprite thôn/thành/sơn môn (assets/town/<id>.webp), chỉ tải khi bản đồ cần
  const propImg = k => propImgs[k] || (propImgs[k] = Object.assign(new Image(), { src: (G.Data.Props[k] || {}).src || 'assets/town/' + k + '.webp' }));
  M.assetsReady = () => Object.values(images).every(i => i.complete) && (!M.current || !M.current.props || M.current.props.every(p => propImg(p.k).complete));   // bản đồ nhỏ cần biết ảnh đã tải xong chưa để vẽ lại cảnh
  const hash = (x, y, k = 0) => {
    let n = Math.imul(x + 1729, 374761393) ^ Math.imul(y + 8191, 668265263) ^ Math.imul(k + 11, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 2246822519);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const THEMES = {
    grass: {
      0: ['#758b4a', '#607d3f', '#a4a168', '#d1bb75'],
      1: ['#b29a70', '#a4855d', '#d5bb89', '#7d694f'],
      2: ['#ada596', '#8e887d', '#c5bbaa', '#6f6c65'],
      3: ['#508896', '#2e657b', '#8ac1b8', '#d1e5c7'],
      4: ['#9c7450', '#684834', '#e3bd80', '#503b2f']
    },
    snow: {
      0: ['#e0e9e7', '#b9cad5', '#fbf9ed', '#839baa'],
      1: ['#b8c4ca', '#879aa4', '#e5e9e8', '#758c9b'],
      2: ['#b6c4c8', '#90a0a9', '#e5e9e7', '#647b89'],
      3: ['#508da7', '#36718e', '#c5e1db', '#edf4e9'],
      4: ['#9a8b7a', '#697a82', '#e8ecdf', '#617b86']
    },
    sand: {
      0: ['#d7bd85', '#bc9965', '#f2d8a0', '#9f7f57'],
      1: ['#bb9b6e', '#a17e56', '#e0bc84', '#866747'],
      2: ['#d7bd8b', '#af8c60', '#ecd4a4', '#99775a'],
      3: ['#58a3a3', '#357e91', '#b5dbc5', '#e3e7c0'],
      4: ['#a88156', '#77583b', '#dfbc80', '#644a39']
    },
    lava: {
      0: ['#514441', '#332d31', '#76605b', '#211e24'],
      1: ['#443638', '#292429', '#675252', '#18191f'],
      2: ['#645357', '#3a353b', '#806e68', '#27252c'],
      3: ['#ad4125', '#672519', '#ff9b39', '#ffcf65'],
      4: ['#706054', '#3d3332', '#d28a49', '#29252a']
    }
  };
  const tileCache = new Map();
  function tile(theme, type, variant) {
    const key = theme + '-' + type + '-' + variant;
    if (tileCache.has(key)) return tileCache.get(key);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
    const c = cv.getContext('2d'), col = THEMES[theme][type];
    c.beginPath(); c.moveTo(64, 0); c.lineTo(128, 32); c.lineTo(64, 64); c.lineTo(0, 32); c.closePath(); c.clip();
    // Keep neighboring diamonds at the same base value; repeated light/dark
    // gradients per tile create a visible checkerboard across the whole world.
    c.fillStyle = col[0]; c.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 90; i++) {
      const x = hash(i, variant, type) * 128, y = hash(variant, i, type + 37) * 64;
      const r = hash(i, variant + 17, type + 73);
      c.globalAlpha = (type === 3 ? .08 : .06) + r * .11;
      c.fillStyle = i % 3 ? col[2] : col[3];
      c.fillRect(x, y, 1 + r * 3, .6 + r * 1.3);
    }
    c.globalAlpha = 1;
    if (type === 2 || type === 1 || type === 4) {
      c.lineWidth = type === 2 ? 1.2 : 1;
      c.strokeStyle = col[3] + (type === 2 ? '9a' : '58');
      for (let i = 0; i < (type === 2 ? 5 : 3); i++) {
        const x = 12 + i * 25 + hash(i, variant, 91) * 9, y = 6 + hash(i, variant, 93) * 10;
        c.beginPath(); c.moveTo(x - 18, y + 11); c.lineTo(x + 11, y + 26); c.moveTo(x + 10, y + 26); c.lineTo(x - 9, y + 36); c.stroke();
      }
    } else if (type === 3) {
      c.strokeStyle = col[2] + '94'; c.lineWidth = 1.8;
      for (let i = 0; i < 5; i++) {
        const x = hash(i, variant, 31) * 110, y = 12 + i * 10;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 11, y - 4, x + 24, y - 1); c.stroke();
      }
      if (theme === 'lava') {
        c.strokeStyle = '#ffae55aa'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(18, 37); c.lineTo(46, 27); c.lineTo(85, 45); c.stroke();
      }
    } else {
      c.strokeStyle = theme === 'snow' ? '#ffffffa0' : theme === 'sand' ? '#f5e1ab8a' : theme === 'lava' ? '#1c1b20aa' : '#314e2d85';
      c.lineWidth = 1.1;
      for (let i = 0; i < 11; i++) {
        const x = 9 + hash(i, variant, 3) * 110, y = 8 + hash(i, variant, 5) * 49;
        c.beginPath(); c.moveTo(x - 3, y + 2); c.quadraticCurveTo(x - 1, y - 2, x + 1, y - 3); c.moveTo(x, y + 1); c.lineTo(x + 4, y - 1); c.stroke();
      }
    }
    tileCache.set(key, cv); return cv;
  }
  const previousLoad = M.load;
  M.load = function (id) {
    const m = previousLoad(id);
    m.scenery = [];
    if (m.props) {
      for (const p of m.props) { propImg(p.k); m.scenery.push(M.propScenery(p)); }
    } else if (m.safe) {
      const sh = G.MapEdit && G.MapEdit.shiftOf ? G.MapEdit.shiftOf(m) : { dx: 0, dy: 0 }, T = (x, y) => (m.tiles[y + sh.dy] || [])[x + sh.dx];   // vị trí ghi theo bản đồ gốc: bản đồ đã đổi cỡ thì dời theo
      for (const x of [8, 15, 32, 39]) for (const y of [8, 15, 32, 39]) {
        if ([0, 1, 2].every(dy => [0, 1, 2].every(dx => T(x + dx, y + dy) === 3)))
          m.scenery.push({ x: x + 1 + sh.dx, y: y + 1 + sh.dy, kind: hash(x, y) < .35 ? 'pavilion' : 'shop' });
      }
      for (const [x, y] of [[13, 23], [34, 23], [23, 13], [23, 34]]) {
        if ([0, 1, 2].every(dy => [0, 1, 2].every(dx => T(x + dx, y + dy) === 3)))
          m.scenery.push({ x: x + 1 + sh.dx, y: y + 1 + sh.dy, kind: 'pavilion' });
      }
      for (const [x, y] of [[13, 17], [17, 13], [32, 17], [17, 32], [32, 32], [36, 29], [12, 30]]) {
        if (T(x, y) !== undefined && T(x, y) !== 3) m.scenery.push({ x: x + sh.dx, y: y + sh.dy, kind: 'bamboo', decorative: true });
      }
    } else {
      for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
        if (m.tiles[y][x] !== 3 || isRiver(m, x, y)) continue;
        const r = hash(x, y, 9), kind = m.theme === 'snow' ? (r < .2 ? 'rock' : 'pine')
          : m.theme === 'sand' ? (r < .012 ? 'ruin' : 'rock')
          : m.theme === 'lava' ? (r < .78 ? 'spire' : 'rock')
          : (r < .16 ? 'bamboo' : r < .34 ? 'rock' : 'tree');
        m.scenery.push({ x, y, kind });
      }
    }
    return m;
  };
  const riverOrigin = { huongthuy: 24, bacthaonguyen: 30, thanhthanh: 28, tuyetson: 26, sa_mac: 30, hoa_dia: 30 };
  function isRiver(m, x, y) {
    const start = riverOrigin[m.id];
    if (start === undefined) return false;
    const rx = start + Math.round(3 * Math.sin(y / 5));
    return x >= rx && x < rx + 3;
  }
  // Nền vẽ theo khối CS×CS px thế giới, dựng một lần rồi giữ (LRU). Mỗi loại nền là một lớp phủ theo hạng (cỏ < nước < đất < đá < ván; ngoài rìa xoá trống),
  // mặt nạ lớp lấy từ M.groundField + M.groundAlpha: mép nối mềm, gợn tự nhiên, không còn răng cưa theo cạnh ô.
  const CS = 512, MR = 2, RANK = [0, 2, 3, 1, 4, 5], BY_RANK = [0, 3, 1, 2, 4, 5], chunks = new Map(); let chunkSig = '';
  const matAt = (m, x, y) => { const inside = x >= 0 && y >= 0 && x < m.w && y < m.h; if (m.ground) return inside ? m.ground[y][x] : m.outer;
    const t = inside ? m.tiles[y][x] : (m.safe ? 2 : 0); return t === 3 ? (m.safe ? 2 : isRiver(m, x, y) ? 3 : 0) : t; };
  const diamond = (c, x, y) => { c.beginPath(); c.moveTo(x, y - HH); c.lineTo(x + HW, y); c.lineTo(x, y + HH); c.lineTo(x - HW, y); c.closePath(); };
  let scratch = null;
  function buildChunk(m, theme, cx, cy, Q) {
    const S = Math.round(CS * Q), X0 = cx * CS, Y0 = cy * CS, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const c = cv.getContext('2d'); c.setTransform(Q, 0, 0, Q, -X0 * Q, -Y0 * Q);
    // ô phủ khối (thêm 2 ô lề cho mặt nạ): x - y theo bề ngang, x + y theo bề dọc
    const d0 = Math.floor(X0 / HW) - 3, d1 = Math.ceil((X0 + CS) / HW) + 3, s0 = Math.floor(Y0 / HH) - 4, s1 = Math.ceil((Y0 + CS) / HH) + 3;
    const xs0 = Math.floor((d0 + s0) / 2), xs1 = Math.ceil((d1 + s1) / 2), ys0 = Math.floor((s0 - d1) / 2), ys1 = Math.ceil((s1 - d0) / 2), GW = xs1 - xs0 + 1;
    const rk = new Uint8Array(GW * (ys1 - ys0 + 1)), cells = [], has = new Set();
    for (let y = ys0; y <= ys1; y++) for (let x = xs0; x <= xs1; x++) { const r = RANK[matAt(m, x, y)] ?? 0; rk[(y - ys0) * GW + x - xs0] = r;
      const d = x - y, s = x + y; if (d >= d0 && d <= d1 && s >= s0 && s <= s1) { cells.push(x, y); has.add(r); } }
    const rankAt = (i, j) => i < xs0 || j < ys0 || i > xs1 || j > ys1 ? rk[0] : rk[(j - ys0) * GW + i - xs0];
    const ranks = [...has].sort((a, b) => a - b), N = CS / MR, noise = new Float32Array(N * N), tx = new Float32Array(N * N), ty = new Float32Array(N * N);
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) { const wx = X0 + (px + 0.5) * MR, wy = Y0 + (py + 0.5) * MR, a = wx / HW, b = wy / HH - 1, i = py * N + px;
      tx[i] = (a + b) / 2; ty[i] = (b - a) / 2; noise[i] = M.groundNoise(tx[i], ty[i]); }
    const mainT = painted(c, 'painted_' + theme), pathT = theme === 'grass' || theme === 'sand' ? painted(c, 'painted_sand') : mainT, stoneT = theme === 'grass' ? painted(c, 'painted_paving') : mainT;
    const texOf = mat => mat === 0 || mat === 4 ? mainT : mat === 1 ? pathT : mat === 2 ? stoneT : null;
    const paintLayer = (g, mat) => { for (let n = 0; n < cells.length; n += 2) { const x = cells[n], y = cells[n + 1], X = (x - y) * HW, Y = (x + y + 1) * HH;
        g.drawImage(tile(theme, mat, Math.floor(hash(x, y, 4) * 4)), X - HW - .35, Y - HH - .35, 2 * HW + .7, 2 * HH + .7); }
      const t = texOf(mat); if (t) { g.save(); g.globalAlpha = mat === 2 ? .52 : .42; g.fillStyle = t; g.fillRect(X0, Y0, CS, CS); g.restore(); } };
    // nước thật (trừ dung nham): màu theo độ sâu (khoảng cách tới bờ), bờ đất sẫm ướt; mặt nạ nước và bọt bờ cho lớp sóng động vẽ mỗi khung hình
    const realWater = theme !== 'lava' && has.has(1); let waterCv = null, fm = null, rip = null;
    if (realWater) {
      const wet = (i, j) => rankAt(i, j) === 1, SD = M.shoreDist(wet, xs0, ys0, xs1, ys1, 7), sd = (x, y) => { const i = Math.max(0, Math.min(SD.w - 2, Math.floor(x) - xs0)), j = Math.max(0, Math.min(SD.h - 2, Math.floor(y) - ys0)), u = Math.max(0, Math.min(1, x - xs0 - i)), v = Math.max(0, Math.min(1, y - ys0 - j)), D = SD.d, k = j * SD.w + i;
        return (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + SD.w] * (1 - u) + D[k + SD.w + 1] * u) * v; };
      const mkc = () => { const v = document.createElement('canvas'); v.width = v.height = N; return v; };
      waterCv = mkc(); fm = mkc(); const wet2 = mkc(), WV = new Uint8Array(N * N), DD = new Float32Array(N * N);
      const W1 = waterCv.getContext('2d').createImageData(N, N), W3 = fm.getContext('2d').createImageData(N, N), W4 = wet2.getContext('2d').createImageData(N, N);
      for (let i = 0; i < N * N; i++) { const x = tx[i], y = ty[i], dd = sd(x, y), k = Math.max(0, Math.min(1, (dd - 0.6) / 5.5)), col = M.waterTone(k, theme), vn = M.groundNoise(x * 0.3 + 50, y * 0.3) * 7;
        W1.data.set([col[0] + vn, col[1] + vn, col[2] + vn * 0.6, 255], i * 4);
        const a1 = ranks[0] === 1 ? 1 : M.groundAlpha(M.groundField(rankAt, 1, x, y), noise[i]), a2 = M.groundAlpha(M.groundField(rankAt, 2, x, y), noise[i]), wv = Math.max(0, a1 - a2);
        WV[i] = 255 * wv; DD[i] = dd; W3.data.set([244, 251, 248], i * 4); W3.data[i * 4 + 3] = 255 * wv * (1 - Math.max(0, Math.min(1, (dd - 0.45) / 0.6)));
        const fw = M.groundField(wet, 1, x, y), we = Math.max(0, Math.min(1, (fw - 0.04) / 0.4)) * (1 - wv); W4.data.set([34, 40, 24, 255 * 0.3 * we * we], i * 4); }
      // gợn sóng rải sẵn ở chỗ nước sâu, xa bờ: [x, y trong khối, kiểu nét, pha, độ sáng]; mỗi khung hình chỉ vẽ các nét nhỏ này
      let deep = 0; for (let i = 0; i < N * N; i++) if (WV[i] > 247 && DD[i] > 1) deep++;
      rip = []; const want = Math.round(deep / (N * N) * (CS * CS / (2 * HW * 2 * HH)) * 1.4);
      for (let n = 0; n < want * 4 && rip.length < want; n++) { const i = Math.floor(hash(cx * 131 + n, cy * 71 + n, 91) * N * N); if (WV[i] <= 247 || DD[i] <= 1) continue;
        rip.push([(i % N + hash(n, cx, 92)) * CS / N, (((i / N) | 0) + hash(n, cy, 93)) * CS / N, Math.floor(hash(n, cx + cy, 94) * RV), hash(n, 5, 95) * 6.283, 0.45 + hash(n, 6, 96) * 0.55]); }
      waterCv.getContext('2d').putImageData(W1, 0, 0); fm.getContext('2d').putImageData(W3, 0, 0); wet2.getContext('2d').putImageData(W4, 0, 0); waterCv.wet = wet2;
    }
    const paintBase = paintLayer, paintL = (g, mat) => mat === 3 && waterCv ? (g.save(), g.imageSmoothingEnabled = true, g.drawImage(waterCv, X0, Y0, CS, CS), g.restore()) : paintBase(g, mat);
    if (!scratch) { scratch = document.createElement('canvas'); }
    const mk = document.createElement('canvas'); mk.width = mk.height = N; const mc = mk.getContext('2d'), img = mc.createImageData(N, N);
    ranks.forEach((r, idx) => {
      if (idx === 0 && r !== 5) return paintL(c, BY_RANK[r]);   // lớp dưới cùng phủ kín khối
      for (let i = 0; i < N * N; i++) img.data[i * 4 + 3] = 255 * M.groundAlpha(M.groundField(rankAt, r, tx[i], ty[i]), noise[i]);
      mc.putImageData(img, 0, 0);
      if (r === 5) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out'; c.imageSmoothingEnabled = true; c.drawImage(mk, 0, 0, S, S); c.restore(); return; }   // ngoài rìa: để trống
      if (scratch.width !== S) { scratch.width = scratch.height = S; } const g = scratch.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, S, S); g.setTransform(Q, 0, 0, Q, -X0 * Q, -Y0 * Q); paintL(g, BY_RANK[r]);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.drawImage(mk, 0, 0, S, S); g.globalCompositeOperation = 'source-over';
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(scratch, 0, 0); c.restore(); });
    if (waterCv) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(waterCv.wet, 0, 0, S, S); c.globalAlpha = 0.24; c.drawImage(fm, 0, 0, S, S); c.restore(); }   // đất ven bờ sẫm ướt, viền bọt sát bờ   // đất ven bờ sẫm ướt
    for (let n = 0; n < cells.length; n += 2) { const x = cells[n], y = cells[n + 1], X = (x - y) * HW, Y = (x + y + 1) * HH, inside = x >= 0 && y >= 0 && x < m.w && y < m.h, t = inside ? m.tiles[y][x] : 0;
      if (m.ground && !inside && matAt(m, x, y) !== 5) { c.fillStyle = 'rgba(8,12,6,.5)'; diamond(c, X, Y); c.fill(); }
      if (t === 4 && matAt(m, x, y) !== 3) {   // ván lối đi; dưới gầm cầu vòm là nước, không vẽ ván
        c.strokeStyle = '#4c3729b0'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X - 22, Y - 9); c.lineTo(X - 22, Y + 1); c.moveTo(X - 12, Y - 8); c.lineTo(X - 12, Y + 6); c.moveTo(X + 2, Y - 6); c.lineTo(X + 2, Y + 12); c.stroke(); } }
    return { cv, rip: rip && rip.length ? rip : null };
  }
  // sóng nước động: các nét gợn nhỏ (rãnh sẫm + đỉnh sáng nắng) hiện lên rồi tan theo pha riêng, khẽ trôi; nét sáng nhất lóe nắng
  const RV = 12; let glyphs = null;
  function rippleGlyphs() {
    if (glyphs) return glyphs; glyphs = [];
    for (let v = 0; v < RV; v++) { const l = 5 + hash(v, 1, 81) * 11, c = (hash(v, 2, 81) - 0.5) * 0.4, cv = document.createElement('canvas'); cv.width = Math.ceil(2 * l + 6); cv.height = 14;
      const g = cv.getContext('2d'), x = cv.width / 2, y = 6; g.lineCap = 'round';
      if (v >= RV - 3) { const r = 2 + v - RV + 3; g.fillStyle = 'rgba(255,252,236,.95)'; g.fillRect(x - r, y - 0.5, 2 * r, 1); g.fillRect(x - 0.5, y - r * 0.6, 1, r * 1.2); g.fillRect(x - 1, y - 1, 2, 2); }   // lóe nắng
      else { g.strokeStyle = 'rgba(10,40,58,.26)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - l, y + 1.4); g.quadraticCurveTo(x, y + 1.4 + l * c, x + l, y + 1.4); g.stroke();   // rãnh sóng sẫm
        g.strokeStyle = 'rgba(226,244,250,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x, y + l * c - 1, x + l, y); g.stroke(); }   // đỉnh sóng hắt sáng
      glyphs.push(cv); }
    return glyphs;
  }
  function drawWater(ctx, list, cam) {
    if (!list.length) return; const t = performance.now() / 1000, G = rippleGlyphs();
    ctx.save();
    for (const o of list) for (const [rx, ry, v, ph, b] of o.ch.rip) { const s = Math.sin(t * 0.9 + ph), a = s * s * s * s * b; if (a < 0.04) continue;
      const im = G[v], x = o.x + rx + Math.sin(t * 0.35 + ph * 3) * 3, y = o.y + ry + Math.cos(t * 0.3 + ph) * 1.2;
      if (x < -40 || y < -20 || x > cam.w + 40 || y > cam.h + 20) continue;
      ctx.globalAlpha = a; ctx.drawImage(im, Math.round(x - im.width / 2), Math.round(y - 6)); }
    ctx.restore();
  }
  function drawFlat(ctx, m, theme, cam, foreground) {
    const c = [M.toTile(0, 0, cam), M.toTile(cam.w, 0, cam), M.toTile(0, cam.h, cam), M.toTile(cam.w, cam.h, cam)];
    const x0 = Math.min(...c.map(t => t.x)) - 2, x1 = Math.max(...c.map(t => t.x)) + 2, y0 = Math.min(...c.map(t => t.y)) - 2, y1 = Math.max(...c.map(t => t.y)) + 2;
    for (let s = x0 + y0; s <= x1 + y1; s++) for (let y = y0; y <= y1; y++) { const x = s - y; if (x < x0 || x > x1) continue;
      const mat = matAt(m, x, y); if (mat === 5) continue; const p = M.toScreen(x, y, cam);
      ctx.drawImage(tile(theme, mat, Math.floor(hash(x, y, 4) * 4)), p.x - HW - .35, p.y - HH - .35, 2 * HW + .7, 2 * HH + .7); }
    if (m.decks) drawDecks(ctx, m, cam, x0, y0, x1, y1, foreground);
  }
  M.groundChunks = () => chunks.size;
  // tô nền trong chế độ chỉnh sửa: bỏ các khối nền quanh ô vừa đổi (lề 8 ô cho mép trộn và độ sâu nước), khung sau dựng lại
  M.groundDirty = function (m, cells) {
    if (m !== M.current || !cells.length) return; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of cells) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x0 -= 8; y0 -= 8; x1 += 8; y1 += 8; const L = (x0 - y1) * HW - HW, R = (x1 - y0) * HW + HW, T = (x0 + y0) * HH, B = (x1 + y1 + 2) * HH;
    for (const k of [...chunks.keys()]) { const [cx, cy] = k.split(',').map(Number); if ((cx + 1) * CS > L && cx * CS < R && (cy + 1) * CS > T && cy * CS < B) chunks.delete(k); }
  };
  M.groundTile = (theme, mat) => mat === 5 ? null : tile(THEMES[theme] ? theme : 'grass', mat, 0);   // ô nền mẫu (ảnh 128×64) cho kho tài nguyên và bóng dán
  M.groundSwatch = function (cv, theme, mat) {   // ảnh mẫu một loại nền: ô hình thoi phủ vân vẽ tay như trên bản đồ
    const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); c.save(); c.beginPath(); c.moveTo(W / 2, 4); c.lineTo(W - 4, H / 2); c.lineTo(W / 2, H - 4); c.lineTo(4, H / 2); c.closePath(); c.clip();
    if (mat === 5) { c.fillStyle = '#0b0d0a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#3a3a34'; c.lineWidth = 2; for (let i = -H; i < W; i += 10) { c.beginPath(); c.moveTo(i, H); c.lineTo(i + H, 0); c.stroke(); } c.restore(); return; }
    const th = THEMES[theme] ? theme : 'grass'; c.drawImage(tile(th, mat, 0), 0, 0, W, H);
    const mainT = painted(c, 'painted_' + th), t = mat === 0 || mat === 4 ? mainT : mat === 1 ? (th === 'grass' || th === 'sand' ? painted(c, 'painted_sand') : mainT) : mat === 2 ? (th === 'grass' ? painted(c, 'painted_paving') : mainT) : null;
    if (t) { c.globalAlpha = mat === 2 ? .52 : .42; c.fillStyle = t; c.fillRect(0, 0, W, H); } c.restore();
  };
  M.draw = function (ctx, cam, foreground) {
    const m = M.current; if (!m) return;
    M.time = performance.now() / 1000;
    const theme = m.theme || 'grass', dpr = ctx.getTransform ? ctx.getTransform().a : 1, Q = dpr > 1.2 ? 1.5 : 1, sig = m.id + '|' + theme + '|' + Q + '|' + m.w + 'x' + m.h + '|' + (m.metaRev || 0);   // đổi cỡ bản đồ trong chế độ chỉnh sửa: dựng lại nền
    if (dpr < 0.6) return drawFlat(ctx, m, theme, cam, foreground);   // ảnh toàn cảnh cho bản đồ nhỏ: thu rất nhỏ, vẽ từng ô cho nhanh
    if (sig !== chunkSig) { chunks.clear(); chunkSig = sig; }
    const L = cam.x - cam.w / 2, T = cam.y - cam.h / 2, ox = Math.round(-L), oy = Math.round(-T);
    const cx0 = Math.floor(L / CS), cx1 = Math.floor((L + cam.w) / CS), cy0 = Math.floor(T / CS), cy1 = Math.floor((T + cam.h) / CS);
    const get = (cx, cy) => { const k = cx + ',' + cy; let cv = chunks.get(k); if (cv) { chunks.delete(k); chunks.set(k, cv); return cv; }
      cv = buildChunk(m, theme, cx, cy, Q); chunks.set(k, cv); while (chunks.size > 48) chunks.delete(chunks.keys().next().value); return cv; };
    const wet = []; for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const ch = get(cx, cy); ctx.drawImage(ch.cv, cx * CS + ox, cy * CS + oy, CS, CS); if (ch.rip) wet.push({ ch, x: cx * CS + ox, y: cy * CS + oy }); }
    drawWater(ctx, wet, cam);
    // dựng trước một khối ở vành ngoài mỗi khung hình, để khi lia camera khối mới đã sẵn
    pre: for (let cy = cy0 - 1; cy <= cy1 + 1; cy++) for (let cx = cx0 - 1; cx <= cx1 + 1; cx++) if (!chunks.has(cx + ',' + cy)) { get(cx, cy); break pre; }
    const c = [M.toTile(0, 0, cam), M.toTile(cam.w, 0, cam), M.toTile(0, cam.h, cam), M.toTile(cam.w, cam.h, cam)];
    const x0 = Math.min(...c.map(t => t.x)) - 2, x1 = Math.max(...c.map(t => t.x)) + 2, y0 = Math.min(...c.map(t => t.y)) - 2, y1 = Math.max(...c.map(t => t.y)) + 2;
    if (m.decks) drawDecks(ctx, m, cam, x0, y0, x1, y1, foreground);
  };
  // cầu vòm đá vẽ bằng code (tạm, chờ tranh cầu thật): m.decks = [x0, y0, x1, y1, trục] là các ô nước dưới cầu; mặt cầu gù lên giữa nhịp,
  // dốc lấn 1 ô lên bờ mỗi đầu; dưới là vòm hở, nước chảy liền cho thuyền qua. Đỉnh mặt cầu peak px, gầm vòm giữa nhịp clear px.
  const ARC = M.ARC, arcSpan = M.arcSpan, arcH = M.arcH;
  function drawDecks(ctx, m, cam, x0, y0, x1, y1, foreground) {
    const ds = m.decks.filter(d => !(d[2] + 3 < x0 || d[0] - 3 > x1 || d[3] + 3 < y0 || d[1] - 3 > y1)).sort((p, q) => p[0] + p[1] - q[0] - q[1]);
    for (const d of ds) drawArch(ctx, d, cam, foreground);
  }
  function drawArch(ctx, d, cam, foreground) {
    const A = M.bridgeArc(d), S = arcSpan(d), N = Math.ceil((S.s1 - S.s0) * 8), ws0 = S.s0 + ARC.ramp, ws1 = S.s1 - ARC.ramp;
    const P = (s, w, z) => { const p = S.u ? M.toScreen(s, w, cam) : M.toScreen(w, s, cam); return [p.x, p.y - z]; };   // cùng hệ toạ độ ô với nền (tâm ô = số nguyên, mép ô ±0,5)
    const ss = [...Array(N + 1)].map((_, i) => S.s0 + (S.s1 - S.s0) * i / N), h = s => arcH(A, S, s);
    const vault = s => s <= ws0 || s >= ws1 ? -1 : Math.min(h(s) - ARC.thick, A.clear * Math.pow(Math.sin(Math.PI * (s - ws0) / (ws1 - ws0)), 0.6));
    const poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } };
    const near = S.w1, far = S.w0, side = S.u ? [118, 108, 94] : [138, 127, 111], rgb = (c, k) => 'rgb(' + c.map(v => Math.round(v * k)).join(',') + ')';
    ctx.save(); ctx.lineWidth = 1; ctx.lineJoin = 'round';
    poly([P(ws0, far, 0), P(ws1, far, 0), P(ws1, near, 0), P(ws0, near, 0)], 'rgba(10,20,30,.28)');   // bóng cầu trên mặt nước
    for (let i = 0; i < N; i++) { const a = ss[i], b = ss[i + 1], ha = h(a), hb = h(b), k = 1.05 + Math.max(-0.25, Math.min(0.2, (ha - hb) / 40));   // mặt cầu: bậc đá xếp ngang, dốc lên sáng hơn dốc xuống
      poly([P(a, far, ha), P(b, far, hb), P(b, near, hb), P(a, near, ha)], rgb([168, 156, 136], k), 'rgba(70,58,44,.55)'); }
    const wall = (w, top, k, cap) => { for (let i = 0; i < N; i++) { const a = ss[i], b = ss[i + 1];   // lan can đá: thành thấp trên mép cầu
      poly([P(a, w, top(a)), P(b, w, top(b)), P(b, w, top(b) + ARC.rail), P(a, w, top(a) + ARC.rail)], rgb(side, k)); }
      ctx.beginPath(); ss.forEach((s, i) => { const [x, y] = P(s, w, top(s) + ARC.rail); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.strokeStyle = cap; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; };
    wall(far, h, 0.95, '#cbbd9f');
    const top = ss.map(s => P(s, near, h(s))), bot = ss.slice().reverse().map(s => P(s, near, Math.max(0, vault(s))));   // thành cầu phía gần, khoét vòm
    ctx.beginPath(); [...top, ...bot].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = rgb(side, 0.9); ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(60,50,40,.35)';   // mạch đá xếp lớp
    for (let z = 6; z < A.peak; z += 7) { ctx.beginPath(); const [ax, ay] = P(S.s0, near, z), [bx, by] = P(S.s1, near, z); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
    ctx.restore();
    const ring = ss.filter(s => s > ws0 && s < ws1);   // vành vòm sáng + bóng tối trong lòng vòm
    if (ring.length) { const R = [P(ws0, near, 0), ...ring.map(s => P(s, near, vault(s))), P(ws1, near, 0)];
      ctx.beginPath(); R.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = rgb([196, 182, 156], 1); ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 1;
      const g = ctx.createLinearGradient(0, R[0][1] - A.clear, 0, R[0][1]); g.addColorStop(0, 'rgba(10,14,18,.55)'); g.addColorStop(1, 'rgba(10,14,18,0)');
      ctx.beginPath(); R.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); }
    ctx.beginPath(); top.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = 'rgba(50,40,30,.6)'; ctx.stroke();
    if (!foreground) wall(near, h, 1.08, '#ddd0b2');
    for (const s of [S.s0 + 0.35, ws0, ws1, S.s1 - 0.35]) for (const w of foreground ? [far] : [far, near]) { const [x, y] = P(s, w, h(s));   // trụ đá đầu cầu
      ctx.fillStyle = rgb(side, 1.12); ctx.fillRect(Math.round(x - 3), Math.round(y - ARC.rail - 7), 6, ARC.rail + 7); ctx.fillStyle = '#e2d6ba'; ctx.fillRect(Math.round(x - 4), Math.round(y - ARC.rail - 9), 8, 3); }
    ctx.restore();
  }
  // Foreground rails enter the same depth queue as actors. Individual segments
  // prevent the whole bridge from masking somebody in front of its far end.
  M.bridgeForegroundItems = (m,cam) => {
    const out=[]; if(!m||!m.decks)return out;
    for(const d of m.decks){const S=arcSpan(d),A=M.bridgeArc(d), N=Math.ceil((S.s1-S.s0)*8),P=(s)=>{const p=S.u?M.toScreen(s,S.w1,cam):M.toScreen(S.w1,s,cam);p.y-=arcH(A,S,s);return p;};
      const p0=P(S.s0),p1=P(S.s1);if(Math.max(p0.x,p1.x)<-60||Math.min(p0.x,p1.x)>cam.w+60||Math.max(p0.y,p1.y)<-20||Math.min(p0.y,p1.y)-A.peak>cam.h+60)continue;
      for(let i=0;i<N;i++){const a=S.s0+(S.s1-S.s0)*i/N,b=S.s0+(S.s1-S.s0)*(i+1)/N;out.push({bridgeRail:true,depth:(a+b)/2+S.w1,points:[P(a),P(b)],u:S.u});}
      for(const s of [S.s0+.35,S.s0+ARC.ramp,S.s1-ARC.ramp,S.s1-.35])out.push({bridgeRail:true,post:true,depth:s+S.w1,points:[P(s)],u:S.u});
    }return out;
  };
  M.drawBridgeRail = (ctx,item) => {
    const [a,b]=item.points,side=item.u?[118,108,94]:[138,127,111],rgb=k=>'rgb('+side.map(v=>Math.round(v*k)).join(',')+')';
    ctx.save();if(item.post){ctx.fillStyle=rgb(1.12);ctx.fillRect(Math.round(a.x-3), Math.round(a.y-ARC.rail-7),6,ARC.rail+7);ctx.fillStyle='#e2d6ba';ctx.fillRect(Math.round(a.x-4),Math.round(a.y-ARC.rail-9),8,3);}
    else {ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(b.x,b.y-ARC.rail);ctx.lineTo(a.x,a.y-ARC.rail);ctx.closePath();ctx.fillStyle=rgb(1.08);ctx.fill();ctx.beginPath();ctx.moveTo(a.x,a.y-ARC.rail);ctx.lineTo(b.x,b.y-ARC.rail);ctx.lineWidth=2;ctx.strokeStyle='#ddd0b2';ctx.stroke();}ctx.restore();
  };
  // mục vẽ của một vật: vật có mặt đế (không xoay, không phải vết nền) tách thành các dải dọc, mỗi dải một độ sâu; còn lại một mục
  // chỉ tách dải khi có người/quái đứng trong khung hình của vật (near: danh sách điểm chân trên màn hình); không ai gần thì vẽ cả hình một lần cho nhẹ
  M.drawItems = (o, near, cam) => {
    let sl = o.prop && !o.rot && !o.ground && M.propSlices ? M.propSlices(o) : null;
    if (sl && near && cam) { const b = M.propBox(o, cam), x0 = b.x - HW, x1 = b.x + b.w + HW, y0 = b.y, y1 = b.by + 2 * HH; if (!near.some(q => q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1)) sl = null; }
    return sl ? sl.map((s, i) => ({ scenery: o, slice: s, first: i === 0, pos: o, depth: s.depth })) : [{ scenery: o, first: true, pos: o, depth: M.sceneDepth(o) }]; };
  M.sceneDepth = o => o.ground ? -1e9 : o.prop ? o.x + o.y + (o.fp ? o.fp - 0.25 : 0.55) : o.x + o.y + (o.kind === 'shop' || o.kind === 'pavilion' ? 0.75 : 0);
  M.visibleScenery = function (cam) {
    const m = M.current; if (!m || !m.scenery) return [];
    return m.scenery.filter(o => {
      if(o.prop){const b=M.propBox(o,cam);if(b)return b.x+b.w>=-32&&b.x<=cam.w+32&&b.y+b.h>=-32&&b.y<=cam.h+32;}
      const p = M.toScreen(o.x, o.y, cam);
      return p.x > -260 && p.x < cam.w + 260 && p.y > -120 && p.y < cam.h + 300;
    });
  };
  // công trình dựng từ sprite lẻ: tâm chân = giữa nền chiếm (fp×fp ô), đáy ảnh nằm ngay trước góc nền
  // xoay ảnh vật (o.rot độ) quanh chân đế (cx, by)
  const spin = (c, o, b) => { if (o.rot) { c.translate(b.cx, b.by); c.rotate(o.rot * Math.PI / 180); c.translate(-b.cx, -b.by); } };
  function drawProp(ctx, o, cam, sl) {
    const img = propImg(o.kind), b = M.propBox(o, cam); if (!b || !img.complete || !img.naturalWidth) return;
    const { w, h, cx, by } = b;
    if (o.rot) { ctx.save(); spin(ctx, o, b); drawProp(ctx, Object.assign({}, o, { rot: 0 }), cam); ctx.restore(); return; }
    if (sl) {   // một dải dọc của hình (xếp lớp riêng theo đáy dải): cắt đúng phần ảnh, mép dải làm tròn theo điểm ảnh để các dải khít nhau
      const iw = img.naturalWidth, k = o.flip ? [sl.n - sl.i1, sl.n - sl.i0] : [sl.i0, sl.i1], X0 = Math.round(b.x + w * sl.i0 / sl.n), X1 = Math.round(b.x + w * sl.i1 / sl.n);
      const s0 = iw * k[0] / sl.n, s1 = iw * k[1] / sl.n, Y = Math.round(b.y);
      if (o.flip) { ctx.save(); ctx.translate(X0 + X1, 0); ctx.scale(-1, 1); ctx.drawImage(img, s0, 0, s1 - s0, img.naturalHeight, X0, Y, X1 - X0, h); ctx.restore(); }
      else ctx.drawImage(img, s0, 0, s1 - s0, img.naturalHeight, X0, Y, X1 - X0, h);
      return;
    }
    if (o.flip) { ctx.save(); ctx.translate(Math.round(b.x + w), 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, Math.round(b.y), w, h); ctx.restore(); }
    else ctx.drawImage(img, Math.round(b.x), Math.round(b.y), w, h);
  }
  // bóng đổ của cảnh: hình chính ảnh đó, phần trên mốc chân xiên theo nắng (M.shadowXform), phần dưới giữ nguyên (khuất sau chính vật); vẽ đặc vào lớp bóng chung
  function castShadow(c, img, b, base, flip, rot) {
    const iw = img.naturalWidth, ih = img.naturalHeight, f = Math.min(1, Math.max(0, (base - b.y) / b.h)), part = (sy, sh, dy, dh) => { if (sh > 0.5) c.drawImage(img, 0, sy, iw, sh, b.x, dy, b.w, dh); };
    const fl = () => { if (rot) spin(c, { rot }, b); if (flip) { c.translate(2*b.x+b.w, 0); c.scale(-1, 1); } };
    c.save(); M.shadowXform(c, b.cx, base); fl(); part(0, ih * f, b.y, b.h * f); c.restore();
    c.save(); fl(); part(ih * f, ih * (1 - f), b.y + b.h * f, b.h * (1 - f)); c.restore();
  }
  // bóng của mỗi loại hình (cỡ, lật, xoay) vẽ sẵn một lần vào tấm riêng; mỗi khung hình chỉ dán tấm đó (nắng cố định nên bóng không đổi theo vị trí)
  const SHC = new Map();
  function shadowCard(o, img, b, base) {
    const k = [o.kind, o.s || 1, o.flip ? 1 : 0, o.rot || 0, o.fp || 0, M.SUN.kx, M.SUN.ky].join('|'); let e = SHC.get(k); if (e) return e;
    // khung vừa khít bóng: nắng xiên phần trên sang ngang kx·h; vật xoay thì chừa rộng theo đường chéo
    const kx = M.SUN.kx, r = o.rot ? Math.hypot(b.w, b.h) / 2 : 0, L = Math.ceil(Math.max(0, -kx * b.h) + r + 4), Rr = Math.ceil(Math.max(0, kx * b.h) + r + 4), T = Math.ceil(r + 4), cv = document.createElement('canvas');
    cv.width = Math.ceil(b.w + L + Rr); cv.height = Math.ceil(b.h + 2 * T); const x = cv.getContext('2d');
    x.translate(L - b.x, T - b.y); castShadow(x, img, b, base, o.flip, o.rot); e = { cv, dx: -L, dy: -T }; SHC.set(k, e); return e;
  }
  M.sceneryShadow = function (c, o, cam) {
    if (o.prop) { if (o.ground) return; const img = propImg(o.kind), b = M.propBox(o, cam); if (!b || !img.complete || !img.naturalWidth) return;
      if (typeof document === 'undefined') return castShadow(c, img, b, M.shadowBase(o, b), o.flip, o.rot);
      const e = shadowCard(o, img, b, M.shadowBase(o, b)); return c.drawImage(e.cv, Math.round(b.x + e.dx), Math.round(b.y + e.dy)); }
    const dims = SIZE[o.kind], img = images[o.kind]; if (!dims || !img || !img.complete || !img.naturalWidth) return;
    const p = M.toScreen(o.x, o.y, cam), [w, h] = dims, big = o.kind === 'shop' || o.kind === 'pavilion';
    castShadow(c, img, { x: Math.round(p.x - w / 2), y: Math.round(p.y - h + 6), w, h, cx: p.x, by: p.y }, big ? p.y - HH : p.y + 3, o.flip, o.rot);
  };
  // khung vẽ và ảnh của một vật cảnh (cho chế độ chỉnh sửa bản đồ: chọn vật dưới chuột)
  // vật đã xoay: trả khung bao của ảnh xoay, kèm khung gốc (inner) và góc để dò điểm ảnh
  M.sceneryBox = function (o, cam) {
    let b; if (o.prop) b = M.propBox(o, cam); else { const dims = SIZE[o.kind]; if (!dims) return null; const p = M.toScreen(o.x, o.y, cam), [w, h] = dims; b = { x: p.x - w / 2, y: p.y - h + 6, w, h, cx: p.x, by: p.y }; }
    if (!b || !o.rot) return b;
    const a = o.rot * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), pts = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]) => [b.cx + (x - b.cx) * cs - (y - b.by) * sn, b.by + (x - b.cx) * sn + (y - b.by) * cs]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0, cx: b.cx, by: b.by, inner: b, rot: o.rot };
  };
  M.sceneryImage = o => o.prop ? propImg(o.kind) : images[o.kind];
  M.drawScenery = function (ctx, o, cam, sl) {
    if (o.prop) return drawProp(ctx, o, cam, sl);
    const p = M.toScreen(o.x, o.y, cam), dims = SIZE[o.kind], img = images[o.kind];
    if (!dims) return;
    const [w, h] = dims;
    ctx.save(); spin(ctx, o, { cx: p.x, by: p.y });
    if (o.flip) { ctx.translate(p.x, 0); ctx.scale(-1, 1); ctx.translate(-p.x, 0); }   // cảnh kiểu cũ cũng lật được
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, Math.round(p.x - w / 2), Math.round(p.y - h + 6), w, h);
    } else {
      ctx.fillStyle = o.kind === 'spire' ? '#433033' : o.kind === 'pine' ? '#627a6e' : '#607453';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - h * .45, w * .32, h * .42, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
  };
})();
