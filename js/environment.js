(function () {
  // Painted scenery is kept separate from collision tiles. Ground is drawn first;
  // props enter the same depth sort as actors so feet can pass in front of walls.
  const G = globalThis.Game, M = G.Map;
  const HW = G.Const.TILE_W / 2, HH = G.Const.TILE_H / 2;
  const ART = {
    shop: 'jiangnan_shop', pavilion: 'jiangnan_pavilion',
    bamboo: 'bamboo_cluster', tree: 'broadleaf_tree', rock: 'moss_boulder',
    pine: 'snow_pine', ruin: 'desert_ruin', spire: 'lava_spire'
  };
  const SIZE = {
    shop: [170, 140], pavilion: [165, 164], bamboo: [90, 81],
    tree: [104, 57], rock: [84, 65], pine: [99, 108],
    ruin: [135, 120], spire: [95, 87]
  };
  const images = {};
  const surface = {}, pattern = {};
  for (const name of ['painted_paving', 'painted_grass', 'painted_snow', 'painted_sand', 'painted_lava']) {
    const im = new Image(); im.src = 'assets/environment/' + name + '.webp';
    im.onload = () => { pattern[name] = null; }; surface[name] = im;
  }
  function painted(ctx, name, cam) {
    const im = surface[name]; if (!im || !im.complete || !im.naturalWidth) return null;
    if (!pattern[name]) pattern[name] = ctx.createPattern(im, 'repeat');
    if (pattern[name].setTransform)
      pattern[name].setTransform(new DOMMatrix().translate(-cam.x + cam.w / 2, -cam.y + cam.h / 2).scale(.22, .11));
    return pattern[name];
  }
  for (const [key, file] of Object.entries(ART)) {
    const img = new Image();
    img.src = 'assets/environment/' + file + '.webp';
    images[key] = img;
  }
  const propImgs = {};   // sprite thôn/thành/sơn môn (assets/town/<id>.webp), chỉ tải khi bản đồ cần
  const propImg = k => propImgs[k] || (propImgs[k] = Object.assign(new Image(), { src: 'assets/town/' + k + '.webp' }));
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
      for (const p of m.props) { propImg(p.k); m.scenery.push({ x: p.x, y: p.y, kind: p.k, fp: p.fp, flip: p.flip, prop: true, s: p.s, ground: p.ground }); }
    } else if (m.safe) {
      for (const x of [8, 15, 32, 39]) for (const y of [8, 15, 32, 39]) {
        if ([0, 1, 2].every(dy => [0, 1, 2].every(dx => m.tiles[y + dy][x + dx] === 3)))
          m.scenery.push({ x: x + 1, y: y + 1, kind: hash(x, y) < .35 ? 'pavilion' : 'shop' });
      }
      for (const [x, y] of [[13, 23], [34, 23], [23, 13], [23, 34]]) {
        if ([0, 1, 2].every(dy => [0, 1, 2].every(dx => m.tiles[y + dy][x + dx] === 3)))
          m.scenery.push({ x: x + 1, y: y + 1, kind: 'pavilion' });
      }
      for (const [x, y] of [[13, 17], [17, 13], [32, 17], [17, 32], [32, 32], [36, 29], [12, 30]]) {
        if (m.tiles[y][x] !== 3) m.scenery.push({ x, y, kind: 'bamboo', decorative: true });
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
  M.draw = function (ctx, cam) {
    const m = M.current; if (!m) return;
    M.time = performance.now() / 1000;
    const c = [M.toTile(0, 0, cam), M.toTile(cam.w, 0, cam), M.toTile(0, cam.h, cam), M.toTile(cam.w, cam.h, cam)];
    const x0 = Math.min(...c.map(t => t.x)) - 2, x1 = Math.max(...c.map(t => t.x)) + 2;
    const y0 = Math.min(...c.map(t => t.y)) - 2, y1 = Math.max(...c.map(t => t.y)) + 2;
    const theme = m.theme || 'grass';
    // World-anchored surface textures continue across diamonds while panning.
    const mainTexture = painted(ctx, 'painted_' + theme, cam);
    const pathTexture = theme === 'grass' || theme === 'sand' ? painted(ctx, 'painted_sand', cam) : mainTexture;
    const stoneTexture = theme === 'grass' ? painted(ctx, 'painted_paving', cam) : mainTexture;
    for (let s = x0 + y0; s <= x1 + y1; s++) for (let y = y0; y <= y1; y++) {
      const x = s - y; if (x < x0 || x > x1) continue;
      const p = M.toScreen(x, y, cam);
      const inside = x >= 0 && y >= 0 && x < m.w && y < m.h;
      const t = inside ? m.tiles[y][x] : (m.safe ? 2 : 0);
      let material = t;
      if (m.ground) material = inside ? m.ground[y][x] : m.outer;
      else if (t === 3) material = m.safe ? 2 : isRiver(m, x, y) ? 3 : 0;
      if (material === 5) continue;   // ngoài rìa bản đồ không vuông: để màn đen
      ctx.drawImage(tile(theme, material, Math.floor(hash(x, y, 4) * 4)), p.x - HW - .35, p.y - HH - .35, 2 * HW + .7, 2 * HH + .7);
      const texture = material === 0 ? mainTexture : material === 1 ? pathTexture : material === 2 ? stoneTexture : material === 4 ? mainTexture : null;
      if (texture) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(p.x, p.y - HH); ctx.lineTo(p.x + HW, p.y);
        ctx.lineTo(p.x, p.y + HH); ctx.lineTo(p.x - HW, p.y); ctx.closePath();
        ctx.globalAlpha = material === 2 ? .52 : .42; ctx.fillStyle = texture; ctx.fill(); ctx.restore();
      }
      if (m.ground && !inside) { ctx.fillStyle = 'rgba(8,12,6,.5)'; ctx.beginPath(); ctx.moveTo(p.x, p.y - HH); ctx.lineTo(p.x + HW, p.y); ctx.lineTo(p.x, p.y + HH); ctx.lineTo(p.x - HW, p.y); ctx.closePath(); ctx.fill(); }
      if (t === 4 && material !== 3) {   // ván lối đi; dưới gầm cầu vòm là nước, không vẽ ván
        ctx.strokeStyle = '#4c3729b0'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(p.x - 22, p.y - 9); ctx.lineTo(p.x - 22, p.y + 1);
        ctx.moveTo(p.x - 12, p.y - 8); ctx.lineTo(p.x - 12, p.y + 6);
        ctx.moveTo(p.x + 2, p.y - 6); ctx.lineTo(p.x + 2, p.y + 12); ctx.stroke();
      }
    }
    if (m.decks) drawDecks(ctx, m, cam, x0, y0, x1, y1);
  };
  // cầu vòm đá vẽ bằng code (tạm, chờ tranh cầu thật): m.decks = [x0, y0, x1, y1, trục] là các ô nước dưới cầu; mặt cầu gù lên giữa nhịp,
  // dốc lấn 1 ô lên bờ mỗi đầu; dưới là vòm hở, nước chảy liền cho thuyền qua. Đỉnh mặt cầu peak px, gầm vòm giữa nhịp clear px.
  const ARC = M.ARC, arcSpan = M.arcSpan, arcH = M.arcH;
  function drawDecks(ctx, m, cam, x0, y0, x1, y1) {
    const ds = m.decks.filter(d => !(d[2] + 3 < x0 || d[0] - 3 > x1 || d[3] + 3 < y0 || d[1] - 3 > y1)).sort((p, q) => p[0] + p[1] - q[0] - q[1]);
    for (const d of ds) drawArch(ctx, d, cam);
  }
  function drawArch(ctx, d, cam) {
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
    wall(near, h, 1.08, '#ddd0b2');
    for (const s of [S.s0 + 0.35, ws0, ws1, S.s1 - 0.35]) for (const w of [far, near]) { const [x, y] = P(s, w, h(s));   // trụ đá đầu cầu
      ctx.fillStyle = rgb(side, 1.12); ctx.fillRect(Math.round(x - 3), Math.round(y - ARC.rail - 7), 6, ARC.rail + 7); ctx.fillStyle = '#e2d6ba'; ctx.fillRect(Math.round(x - 4), Math.round(y - ARC.rail - 9), 8, 3); }
    ctx.restore();
  }
  M.sceneDepth = o => o.ground ? -1e9 : o.prop ? o.x + o.y + (o.fp ? o.fp - 0.25 : 0.55) : o.x + o.y + (o.kind === 'shop' || o.kind === 'pavilion' ? 0.75 : 0);
  M.visibleScenery = function (cam) {
    const m = M.current; if (!m || !m.scenery) return [];
    return m.scenery.filter(o => {
      const p = M.toScreen(o.x, o.y, cam);
      return p.x > -260 && p.x < cam.w + 260 && p.y > -120 && p.y < cam.h + 300;
    });
  };
  // công trình dựng từ sprite lẻ: tâm chân = giữa nền chiếm (fp×fp ô), đáy ảnh nằm ngay trước góc nền
  function drawProp(ctx, o, cam) {
    const img = propImg(o.kind), b = M.propBox(o, cam); if (!b || !img.complete || !img.naturalWidth) return;
    const { w, h, cx, by } = b;
    if (!o.ground && !b.anchored && (o.fp || w >= 60)) { ctx.fillStyle = 'rgba(24,25,20,.2)'; ctx.beginPath(); ctx.ellipse(cx, by - 2, w * .3, Math.max(4, w * .08), 0, 0, 7); ctx.fill(); }
    if (o.flip) { ctx.save(); ctx.translate(Math.round(cx), 0); ctx.scale(-1, 1); ctx.drawImage(img, Math.round(b.x - cx), Math.round(b.y), w, h); ctx.restore(); }
    else ctx.drawImage(img, Math.round(b.x), Math.round(b.y), w, h);
  }
  M.drawScenery = function (ctx, o, cam) {
    if (o.prop) return drawProp(ctx, o, cam);
    const p = M.toScreen(o.x, o.y, cam), dims = SIZE[o.kind], img = images[o.kind];
    if (!dims) return;
    const [w, h] = dims;
    ctx.save();
    ctx.fillStyle = 'rgba(24,25,20,.22)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, w * (o.kind === 'shop' || o.kind === 'pavilion' ? .37 : .23), o.kind === 'shop' || o.kind === 'pavilion' ? 15 : 7, 0, 0, 7); ctx.fill();
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, Math.round(p.x - w / 2), Math.round(p.y - h + 6), w, h);
    } else {
      ctx.fillStyle = o.kind === 'spire' ? '#433033' : o.kind === 'pine' ? '#627a6e' : '#607453';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - h * .45, w * .32, h * .42, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
  };
})();
