(function () {
  // Chỉnh sửa bản đồ ngay trong game (chế độ DEV): xóa / di chuyển / sao chép vật thể (nhà, cây, bụi tre, khóm lúa...).
  // Bản đồ gốc do code sinh ra không bị đụng tới: mỗi bản đồ có một danh sách thao tác (ops) áp lên sau khi dựng cảnh.
  //   { t: 'del', id }  { t: 'mov', id, x, y }  { t: 'flip', id }  { t: 'rot', id, deg }  { t: 'add', id, o }  { t: 'grp', ops: [...] } (một lượt sao chép = một bước hoàn tác)
  // id của vật gốc = "<loại>@<x>,<y>" theo ô ban đầu (trùng thì thêm #2, #3...), của bản sao = "n<số>".
  // Thao tác lưu trong trình duyệt (localStorage); "Xuất bản đồ" ra file JSON để đưa vào js/data/map-edits.js cho mọi người chơi.
  const G = globalThis.Game, M = G.Map;
  const ME = G.MapEdit = { KEY: 'vltk_map_edits_v1', on: false };
  G.Data.MapEdits = G.Data.MapEdits || {};
  let store = null, local = {};
  const defStore = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
  ME.reset = function (opt) {
    store = opt && 'storage' in opt ? opt.storage : defStore(); local = {};
    try { const raw = store && store.getItem(ME.KEY); if (raw) { const o = JSON.parse(raw); if (o && typeof o === 'object') local = o; } } catch (e) { local = {}; }
  };
  const persist = () => { try { if (store) store.setItem(ME.KEY, JSON.stringify(local)); } catch (e) { /* đầy bộ nhớ: bỏ qua */ } };
  const baked = id => G.Data.MapEdits[id] || [];
  // thao tác hiệu lực: bản chỉnh trong trình duyệt nếu nó nối tiếp đúng phần đã đóng vào game, không thì phần đã đóng vào game
  ME.ops = function (id) {
    const b = baked(id), l = local[id];
    if (Array.isArray(l) && JSON.stringify(l.slice(0, b.length)) === JSON.stringify(b)) return l;
    return b;
  };
  const setOps = (id, ops) => { local[id] = ops; persist(); };

  // ---- nền chiếm và chặn đường ----
  const BIG = { shop: 1, pavilion: 1 };   // nhà kiểu cũ ở kinh thành: đứng giữa khối 3×3
  ME.square = function (o) {   // ô vuông fp×fp do bộ dựng bản đồ đánh dấu chặn sẵn (tiles = 3)
    const out = [];
    if (o.prop) { const n = Math.max(1, o.fp || 0); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.push([o.x + i, o.y + j]); return out; }
    if (BIG[o.kind]) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) out.push([o.x + i, o.y + j]); return out; }
    return [[o.x, o.y]];
  };
  // nền chiếm thật = mặt đế đo từ hình (G.Map.baseCells); hình không có mặt đế (thân quá mảnh, loại cũ) giữ ô vuông
  ME.cells = function (o) { if (o.prop && M.baseCells && o.fp > 0) { const c = M.baseCells(o); if (c.length) return c; } return ME.square(o); };
  ME.blocks = o => o.mob ? false : o.prop ? !!(o.fp > 0 && !o.pass && !o.ground) : !o.decorative;   // quái (o.mob) không chặn đường
  const solid = o => !o.ground && !o.mob;   // vết nền (đường lát, thảm cỏ) không tính là vật khi xét chồng lấn
  const clone = o => Object.assign({}, o);

  // ---- dựng lại cảnh từ bản gốc + thao tác ----
  function base(m) {
    if (m._edBase) return m._edBase;
    const seen = {}, list = (m.scenery || []).map(o => { const k = `${o.kind}@${o.x},${o.y}`; seen[k] = (seen[k] || 0) + 1; return Object.assign(clone(o), { eid: seen[k] > 1 ? k + '#' + seen[k] : k }); });
    const covered = new Set(); for (const o of list) if (ME.blocks(o)) for (const [x, y] of ME.square(o)) covered.add(y * m.w + x);   // ô vuông bộ dựng đã chặn (tiles = 3): mở hết, rồi vật đang có chặn lại đúng mặt đế của nó
    return (m._edBase = { list, covered });
  }
  function run(list, op, m) {
    if (op.t === 'grp') { for (const o of op.ops || []) run(list, o, m); return; }
    if (op.t === 'add') { if (op.o && op.id && !list.some(o => o.eid === op.id)) list.push(Object.assign(clone(op.o), { eid: op.id })); return; }
    const i = list.findIndex(o => o.eid === op.id); if (i < 0) return;   // vật không còn (bản đồ gốc đổi): bỏ qua
    if (op.t === 'del') list.splice(i, 1);
    else if (op.t === 'rot' && Number.isFinite(op.deg)) list[i] = Object.assign(clone(list[i]), { rot: op.deg });
    else if (op.t === 'flip') list[i] = Object.assign(clone(list[i]), { flip: !list[i].flip });
    else if (op.t === 'mov' && Number.isInteger(op.x) && Number.isInteger(op.y)) { list[i] = Object.assign(clone(list[i]), { x: op.x, y: op.y }); }
  }
  ME.apply = function (m) {
    if (!m || !m.scenery) return m;
    const b = base(m), all = b.list.map(clone);
    for (const op of ME.ops(m.id)) run(all, op, m);
    const list = m.scenery = all.filter(o => !o.mob); m.edMobs = all.filter(o => o.mob);   // quái đặt từ kho: danh sách riêng (js/mobtier.js dựng quái), không vẽ như cảnh
    const ms = JSON.stringify(m.edMobs); if (ms !== m._mobSig) { m._mobSig = ms; m.edRev = (m.edRev || 0) + 1; }   // đổi quái → main dựng lại quái trên bản đồ
    // ô đi lại: ô vuông vật gốc từng chặn thì mở (trừ nước), mặt đế vật hiện tại thì chặn
    // bảng ô đi lại của lớp chỉnh sửa: 2 = không đụng tới (theo nền gốc), 1 = đi được, 0 = chặn
    const W = m.w, walk = new Uint8Array(W * m.h).fill(2), water = (x, y) => m.ground && G.Places && m.ground[y] && m.ground[y][x] === 3;
    for (const k of b.covered) { const x = k % W, y = (k - x) / W; if (!water(x, y)) walk[k] = 1; }
    const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < m.h, blockers = list.filter(ME.blocks);
    // ô mặt đế: chặn (trừ ô NPC, cổng, điểm xuất hiện, tâm bãi quái). Ô nào trước đó đi được thì đánh dấu để có thể mở lối nếu vây kín
    const keep = new Set([...(m.npcs || []), ...(m.portals || []), ...(m.spawn ? [m.spawn] : []), ...(m.monsterSpawns || [])].map(p => p.y * W + p.x)), feet = new Uint8Array(W * m.h);
    let nf = 0;
    for (const o of blockers) for (const [x, y] of ME.cells(o)) { const k = y * W + x; if (!inb(x, y) || keep.has(k)) continue; if (walkable(m, walk, k) && !feet[k]) { feet[k] = 1; nf++; } walk[k] = 0; }
    if (nf) openWays(m, walk, feet);
    m.edWalk = walk; m._edOcc = null;
    if (M.current === m) M.minimapCache = null;
    return m;
  };
  const inb = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
  const walkable = (m, walk, k) => { const v = walk[k]; if (v !== 2) return v === 1; const x = k % m.w; return m.tiles[(k - x) / m.w][x] !== 3; };
  // phần chân chặn thêm không được vây kín NPC, cổng hay bãi quái: loang từ điểm xuất hiện; chỗ nào không tới được thì tìm đường tốn ít ô chân nhất
  // (loang theo tầng: bước lên ô chân tốn 1, ô trống tốn 0) và mở lại các ô chân trên đường đó
  function openWays(m, walk, feet) {
    if (!m.spawn) return;
    const W = m.w, N = W * m.h, S = m.spawn.y * W + m.spawn.x, D4 = [1, -1, W, -W];
    const step = (k, d) => { const x = k % W; if ((d === 1 && x === W - 1) || (d === -1 && x === 0)) return -1; const n = k + d; return n < 0 || n >= N ? -1 : n; };
    const goals = [...(m.npcs || []), ...(m.portals || []), ...(m.monsterSpawns || [])].map(p => p.y * W + p.x).filter(k => k >= 0 && k < N), isGoal = new Uint8Array(N); for (const g of goals) isGoal[g] = 1;
    // một lần loang theo tầng từ điểm xuất hiện cho cả bản đồ: cost = số ô chân ít nhất phải mở để tới ô đó
    const cost = new Int32Array(N).fill(-1), from = new Int32Array(N).fill(-1); cost[S] = 0;
    const pass = n => feet[n] || isGoal[n] || walkable(m, walk, n);
    for (let lv = 0, cur = [S]; cur.length; lv++) {
      const next = [];
      for (let i = 0; i < cur.length; i++) { const k = cur[i]; if (cost[k] !== lv) continue; for (const d of D4) { const n = step(k, d); if (n < 0 || !pass(n)) continue; const w = feet[n] && !walkable(m, walk, n) ? 1 : 0; if (cost[n] >= 0 && cost[n] <= lv + w) continue; cost[n] = lv + w; from[n] = k; (w ? next : cur).push(n); } }
      cur = next;
    }
    // mục tiêu nào phải mở ô chân mới tới (cả ô kề nó cũng vậy) thì mở các ô chân trên đường tốn ít nhất; mục tiêu vốn không tới được thì để nguyên
    for (const g of goals) {
      let best = -1; for (const n of [g, ...D4.map(d => step(g, d))]) if (n >= 0 && cost[n] >= 0 && (best < 0 || cost[n] < cost[best])) best = n;
      if (best < 0 || cost[best] === 0) continue;
      for (let k = best; k >= 0 && k !== S; k = from[k]) if (feet[k]) walk[k] = 1;
    }
  }
  function occ(m) {   // ô → vật đang đứng (chỉ vật thật, không tính vết nền)
    if (m._edOcc) return m._edOcc;
    const o = new Map(); for (const s of m.scenery) if (solid(s)) for (const [x, y] of ME.cells(s)) o.set(y * m.w + x, s);
    return (m._edOcc = o);
  }
  // đặt được: trong bản đồ, không phải đá/núi/nước tự nhiên, không chồng vật khác (trừ chính nó), không đè NPC hay cổng. Đường đi thì được.
  ME.canPlace = function (m, o, x, y, ignore) {
    if (o.mob) {   // quái: đứng trên ô đi được (không núi, nước, chân nhà), ngoài khu an toàn
      const k = y * m.w + x, z = m.safeZone, w = m.edWalk ? m.edWalk[k] : 2;
      const ok = inb(m, x, y) && (w === 2 ? m.tiles[y][x] !== 3 : w === 1) && !(m.ground && m.ground[y] && m.ground[y][x] === 3) && !(z ? G.Places && G.Places.inSafe(z, x, y) : m.safe);
      return { ok, cells: [[x, y]], bad: ok ? [] : [[x, y]] };
    }
    const b = base(m), oc = occ(m), cells = ME.cells(Object.assign(clone(o), { x, y })), bad = [];
    for (const [i, j] of cells) {
      const k = j * m.w + i;
      let ok = inb(m, i, j) && !(m.tiles[j][i] === 3 && !b.covered.has(k));
      if (ok && m.ground && m.ground[j] && m.ground[j][i] === 3) ok = false;   // nước
      if (ok && solid(o)) {   // vết nền (thảm cỏ, mảng đường) nằm dưới vật khác được; vật thật thì không chồng lên vật, NPC, cổng
        const t = oc.get(k); if (t && t.eid !== ignore) ok = false;
        if (ok && (m.npcs || []).some(n => n.x === i && n.y === j)) ok = false;
        if (ok && (m.portals || []).some(p => Math.abs(p.x - i) <= 1 && Math.abs(p.y - j) <= 1)) ok = false;
      }
      if (!ok) bad.push([i, j]);
    }
    return { ok: !bad.length, cells, bad };
  };
  const get = (m, id) => m.scenery.find(o => o.eid === id) || (m.edMobs || []).find(o => o.eid === id);
  ME.get = get;
  const push = (m, op) => { setOps(m.id, ME.ops(m.id).concat([op])); ME.apply(m); };
  ME.del = function (m, id) { if (!get(m, id)) return { ok: false }; push(m, { t: 'del', id }); return { ok: true }; };
  ME.move = function (m, id, x, y) {
    const o = get(m, id); if (!o) return { ok: false, reason: 'missing' };
    if (o.x === x && o.y === y) return { ok: true };
    const c = ME.canPlace(m, o, x, y, id); if (!c.ok) return { ok: false, reason: 'blocked', bad: c.bad };
    push(m, { t: 'mov', id, x, y }); return { ok: true };
  };
  ME.undo = function (m) { const ops = ME.ops(m.id); if (ops.length <= baked(m.id).length) return false; setOps(m.id, ops.slice(0, -1)); ME.apply(m); return true; };
  ME.resetMap = function (m) { delete local[m.id]; persist(); ME.apply(m); };
  ME.exportJSON = function () {
    const out = {}; for (const id of new Set(Object.keys(G.Data.MapEdits).concat(Object.keys(local)))) { const o = ME.ops(id); if (o.length) out[id] = o; }
    return JSON.stringify(out);
  };
  ME.changed = () => Object.keys(local).filter(id => ME.ops(id).length > baked(id).length);

  // ---- mẫu sao chép: độ lệch theo ô (dx, dy) quanh vật gốc ----
  // hàng: ngang / dọc theo màn hình, chéo theo trục ô. Hình: tròn, vuông, tam giác, chữ nhật, đa giác — viền (mặc định) hoặc đặc (fill).
  // Mặt phẳng ô: hướng "lên màn hình" là (−1, −1), nên đỉnh tam giác/đa giác chĩa lên và cạnh hình vuông chạy dọc theo trục ô.
  const DIR = { ngang: [1, -1], doc: [1, 1], cheo_phai: [1, 0], cheo_trai: [0, 1] };
  const UP = -3 * Math.PI / 4;
  function polygon(k, ratio) {   // đỉnh hình (bán kính 1), chữ nhật thì kéo dài theo trục x
    if (ratio) return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * ratio, y]);
    return Array.from({ length: k }, (_, j) => { const a = UP + 2 * Math.PI * j / k; return [Math.cos(a), Math.sin(a)]; });
  }
  // thước đo hình: 0 ở tâm, 1 trên viền của hình đơn vị (dùng để lấp đặc từ trong ra)
  function gauge(shape, k, ratio) {
    if (shape === 'tron') return (x, y) => Math.hypot(x, y);
    const V = polygon(k, ratio), N = V.map((p, i) => { const q = V[(i + 1) % V.length], nx = q[1] - p[1], ny = p[0] - q[0], L = Math.hypot(nx, ny), d = (p[0] * nx + p[1] * ny) / L; return [nx / L / d, ny / L / d]; });
    return (x, y) => Math.max(...N.map(([a, b]) => a * x + b * y));
  }
  const SIDES = { vuong: 4, tamgiac: 3, chunhat: 4 };
  ME.SHAPES = { ngang: 'Hàng ngang', doc: 'Hàng dọc', cheo_phai: 'Hàng chéo ↘', cheo_trai: 'Hàng chéo ↙', tron: 'Hình tròn', vuong: 'Hình vuông', tamgiac: 'Tam giác', chunhat: 'Chữ nhật', dagiac: 'Đa giác' };
  // gap = số ô trống giữa hai vật (0 = sát nhau); size = cạnh nền của vật (ô) → bước giữa hai tâm = size + gap
  ME.MAX_COPY = 2500;
  ME.ROW_DIRS = { '+ngang': '→ sang phải', '-ngang': '← sang trái', '+doc': '↓ xuống dưới', '-doc': '↑ lên trên', '+cheo_phai': '↘ chéo xuống phải', '-cheo_phai': '↖ chéo lên trái', '+cheo_trai': '↙ chéo xuống trái', '-cheo_trai': '↗ chéo lên phải' };
  const rnd = v => Math.sign(v) * Math.round(Math.abs(v) - 1e-9);   // làm tròn đối xứng quanh tâm (−2,5 → −2 như 2,5 → 2), hình không lệch về một phía
  ME.pattern = function (opt) {
    const n = Math.max(1, Math.min(400, Math.floor(opt.n || 1))), size = Math.max(1, Math.floor(opt.size || 1)), gap = Math.max(0, Math.min(60, Math.round(opt.gap || 0))), step = size + gap, shape = opt.shape;
    const out = [], seen = new Set(['0,0']), add = (x, y) => { const dx = rnd(x), dy = rnd(y), k = dx + ',' + dy; if (seen.has(k)) return false; seen.add(k); out.push({ dx, dy }); return true; };
    if (DIR[shape]) {
      const [ux, uy] = DIR[shape];
      for (let i = 1; out.length < n; i++) { add(ux * step * i, uy * step * i); if (opt.both && out.length < n) add(-ux * step * i, -uy * step * i); }
      // nhiều hàng: lặp cả hàng (kể cả vị trí vật gốc) theo hướng rowDir ('+doc', '-ngang'...), mỗi hàng cách rowGap ô trống
      const rows = Math.max(1, Math.min(100, Math.floor(opt.rows || 1))), rd = /^([+-])(\w+)$/.exec(opt.rowDir || '');
      if (rows > 1 && rd && DIR[rd[2]]) {
        const sg = rd[1] === '-' ? -1 : 1, [vx, vy] = DIR[rd[2]], rs = size + Math.max(0, Math.min(60, Math.round(opt.rowGap || 0))), row = [{ dx: 0, dy: 0 }].concat(out.slice());
        for (let r = 1; r < rows && out.length < ME.MAX_COPY; r++) for (const p of row) add(p.dx + sg * vx * rs * r, p.dy + sg * vy * rs * r);
      }
      return out;
    }
    const k = shape === 'dagiac' ? Math.max(3, Math.min(12, Math.floor(opt.sides || 6))) : SIDES[shape] || 0, cl = (v, d) => Math.max(1, Math.min(60, Math.round(+v || d)));
    if (opt.fill && shape === 'tron') {   // tròn đặc: chọn theo bán kính (ô); lưới cách đều step, giữ ô nằm trong đĩa tròn (mép nới nửa ô)
      const R = cl(opt.r, 3), M = Math.ceil((R + 0.5) / step), cand = [];
      for (let j = -M; j <= M; j++) for (let i = -M; i <= M; i++) { const x = i * step, y = j * step, d = Math.hypot(x, y); if ((i || j) && d <= R + 0.5) cand.push([x, y, d]); }
      cand.sort((p, q) => p[2] - q[2]); for (const [x, y] of cand) { if (out.length >= ME.MAX_COPY) break; add(x, y); }
      return out;
    }
    if (opt.fill) {
      // khối đặc: k vật mỗi hướng tính từ vật gốc (chữ nhật: k theo chiều dài, k2 theo chiều rộng); các vật cách nhau gap ô trống → số vật không đổi khi đổi khoảng cách
      const N = cl(opt.k, 3), N2 = cl(opt.k2, N), M = Math.max(N, N2), e = 1e-6, g = gauge(shape, k, 0);
      const inside = shape === 'vuong' ? (i, j) => Math.max(Math.abs(i), Math.abs(j)) <= N : shape === 'chunhat' ? (i, j) => Math.abs(i) <= N && Math.abs(j) <= N2
        : shape === 'tron' ? (i, j) => Math.hypot(i, j) <= N + 0.5   /* nới nửa ô: mép tròn, không thò chóp */ : (i, j) => g(i / N, j / N) <= 1 + e;
      const cand = []; for (let j = -M; j <= M; j++) for (let i = -M; i <= M; i++) if ((i || j) && inside(i, j)) cand.push([i * step, j * step, Math.hypot(i, j)]);
      cand.sort((p, q) => p[2] - q[2]); for (const [x, y] of cand) { if (out.length >= ME.MAX_COPY) break; add(x, y); }
      return out;
    }
    // đường bao: hình nằm cách vật gốc r ô (chữ nhật: r theo chiều dài, r2 theo chiều rộng); vật rải trên viền cách nhau gap ô trống, góc nào cũng có vật
    const R = cl(opt.r, 3), R2 = cl(opt.r2, Math.max(1, Math.round(R / 2)));
    let pts = [];
    if (shape === 'tron' && step === 1) {   // sát nhau: thuật toán vẽ đường tròn trên lưới ô — liền, mảnh, đối xứng 8 phía
      let x = R, y = 0, err = 1 - R; while (x >= y) { for (const [u, v] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) pts.push([u, v]); y++; if (err < 0) err += 2 * y + 1; else { x--; err += 2 * (y - x) + 1; } }
    }
    else if (shape === 'tron') { const cnt = Math.max(4, 4 * Math.round(2 * Math.PI * R / step / 4)); for (let i = 0; i < cnt; i++) { const a = 2 * Math.PI * i / cnt; pts.push([R * Math.cos(a), R * Math.sin(a)]); } }   // số vật bội của 4: cân trên–dưới, trái–phải
    else {
      const V = shape === 'vuong' ? [[-R, -R], [R, -R], [R, R], [-R, R]] : shape === 'chunhat' ? [[-R, -R2], [R, -R2], [R, R2], [-R, R2]] : polygon(k).map(([x, y]) => [x * R, y * R]);
      V.forEach((p, i) => { const q = V[(i + 1) % V.length], segs = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let j = 0; j < segs; j++) pts.push([p[0] + (q[0] - p[0]) * j / segs, p[1] + (q[1] - p[1]) * j / segs]); });
    }
    for (const [x, y] of pts) add(x, y);   // điểm làm tròn trùng ô thì bỏ
    return out;
  };
  // chỗ đặt các bản sao (kể cả chỗ hỏng) để xem trước; chỗ đã có bản sao trước trong cùng lượt cũng tính là bị chiếm
  ME.plan = function (m, id, opt) {
    const o = get(m, id); if (!o) return [];
    const taken = new Set(), res = [];
    for (const { dx, dy } of ME.pattern(Object.assign({ size: Math.round(Math.sqrt(ME.cells(o).length)) }, opt))) {
      const x = o.x + dx, y = o.y + dy, c = ME.canPlace(m, o, x, y), mine = c.cells.map(([i, j]) => j * m.w + i), clash = solid(o) && mine.some(k => taken.has(k));
      const ok = c.ok && !clash; if (ok && solid(o)) mine.forEach(k => taken.add(k)); res.push({ x, y, ok });
    }
    return res;
  };
  // mã mới cho vật thêm vào: n1, n2... không trùng vật đang có hay thao tác cũ
  function idMaker(m) {
    const used = new Set(m.scenery.concat(m.edMobs || []).map(s => s.eid).concat(ME.ops(m.id).flatMap(function f(op) { return op.t === 'grp' ? op.ops.flatMap(f) : [op.id]; })));
    let n = 1; return () => { while (used.has('n' + n)) n++; used.add('n' + n); return 'n' + n; };
  }
  ME.copy = function (m, id, opt) {
    const o = get(m, id); if (!o) return { placed: 0, skipped: 0 };
    const plan = ME.plan(m, id, opt), ops = [], nid = idMaker(m);
    const src = clone(o); delete src.eid;
    for (const p of plan) if (p.ok) ops.push({ t: 'add', id: nid(), o: Object.assign(clone(src), { x: p.x, y: p.y }) });
    if (ops.length) push(m, { t: 'grp', ops });
    return { placed: ops.length, skipped: plan.length - ops.length };
  };

  // ---- kho tài nguyên: mọi sprite đã đóng gói + cảnh kiểu cũ; đặt vật mới, lật ngang ----
  const GROUPS = { m: 'Quái', b: 'Công trình', s: 'Sạp hàng', t: 'Cây cỏ', p: 'Đồ vật', f: 'Cảnh nước, sân, cầu', w: 'Tường, cổng', x: 'Cảnh kinh thành, rừng' };
  ME.GROUPS = GROUPS;
  const LEGACY_DECOR = { bamboo: 1 };   // bụi tre kiểu cũ chỉ để trang trí, không chặn đường
  ME.template = function (kind) {
    const mk = /^mob:([a-z0-9_]+):(thuong|boss|tg)$/.exec(kind || '');
    if (mk) return G.MobTier && G.MobTier.def(mk[1], mk[2]) ? { kind, mob: mk[1], tier: mk[2], n: 1, r: 0 } : null;
    const P = G.Data.Props || {};
    if (P[kind]) return { kind, prop: true, fp: G.Places ? Math.max(0, G.Places.fpOf(kind)) : 1, flip: false };
    if ((G.Data.SceneryArt || {})[kind]) return LEGACY_DECOR[kind] ? { kind, decorative: true } : { kind };
    return null;
  };
  const prettyName = k => k.replace(/^[a-z]+\d*_/, '').replace(/_/g, ' ');
  const LEGACY_NAME = { shop: 'cửa hiệu', pavilion: 'lầu gác', bamboo: 'bụi tre', tree: 'cây lá rộng', rock: 'tảng đá rêu', pine: 'thông tuyết', ruin: 'phế tích sa mạc', spire: 'tháp đá dung nham' };
  ME.catalog = function (m) {
    const here = new Set(((m && m.scenery) || []).map(o => o.kind)), P = G.Data.Props || {}, out = [];
    for (const [k, a] of Object.entries(P)) out.push({ kind: k, group: GROUPS[a.tag] ? a.tag : 'p', name: prettyName(k), pack: k.split('_')[0], fp: ME.template(k).fp, w: a.w, h: a.h, src: 'assets/town/' + k + '.webp', here: here.has(k) });
    const T = G.MobTier, mobHere = new Set(((m && m.edMobs) || []).map(o => o.kind));
    if (T) for (const [tier, src] of [['thuong', G.Data.Monsters], ['boss', G.Data.Monsters], ['tg', G.Data.WorldBosses]]) for (const d of Object.values(src || {})) {
      const K = T.TIERS[tier], kind = 'mob:' + d.id + ':' + tier;
      out.push({ kind, group: 'm', mob: d.id, tier, level: d.level, band: T.band(d.level), element: d.element, color: K.color, name: d.name + ' Lv' + d.level, tierLabel: K.label, fp: 0, here: mobHere.has(kind) });
    }
    for (const [k, f] of Object.entries(G.Data.SceneryArt || {})) out.push({ kind: k, group: 'x', name: LEGACY_NAME[k] || k, pack: 'cu', fp: ME.cells(ME.template(k)).length === 9 ? 3 : (LEGACY_DECOR[k] ? 0 : 1), src: 'assets/environment/' + f + '.webp', here: here.has(k) });
    return out;
  };
  // đặt một vật mới; join: gộp vào bước vừa đặt (một nét kéo chuột = một bước hoàn tác)
  ME.place = function (m, kind, x, y, opt) {
    opt = opt || {}; const t = ME.template(kind); if (!t) return { ok: false, reason: 'unknown' };
    if (t.mob && t.tier === 'thuong') { t.n = Math.max(1, Math.min(40, Math.floor(opt.n || 6))); t.r = Math.max(0, Math.min(20, Math.floor(opt.r == null ? 4 : opt.r))); }   // bãi quái thường: số con, bán kính
    const o = Object.assign(t, { x, y }, !t.mob && opt.flip ? { flip: true } : {}, !t.mob && opt.rot ? { rot: ME.deg(opt.rot) } : {}), c = ME.canPlace(m, o, x, y); if (!c.ok) return { ok: false, reason: 'blocked', bad: c.bad };
    const id = idMaker(m)(), add = { t: 'add', id, o }, ops = ME.ops(m.id), last = ops[ops.length - 1];
    if (opt.join && last && last.t === 'grp' && last.place && ops.length > baked(m.id).length) { setOps(m.id, ops.slice(0, -1).concat([Object.assign({}, last, { ops: last.ops.concat([add]) })])); ME.apply(m); }
    else push(m, { t: 'grp', place: 1, ops: [add] });
    return { ok: true, id };
  };
  // xoay ảnh vật quanh chân đế, từng độ 0–359; xoay liên tục cùng một vật gộp thành một bước hoàn tác
  ME.deg = d => ((Math.round(+d || 0) % 360) + 360) % 360;
  ME.rotate = function (m, id, d) {
    if (!get(m, id)) return { ok: false }; const deg = ME.deg(d), ops = ME.ops(m.id), last = ops[ops.length - 1];
    if (last && last.t === 'rot' && last.id === id && ops.length > baked(m.id).length) { setOps(m.id, ops.slice(0, -1).concat([{ t: 'rot', id, deg }])); ME.apply(m); }
    else push(m, { t: 'rot', id, deg });
    return { ok: true, deg };
  };
  ME.flip = function (m, id) { if (!get(m, id)) return { ok: false }; push(m, { t: 'flip', id }); return { ok: true }; };

  // quái đã đặt của một bản đồ bất kỳ (không cần nạp bản đồ): chạy thao tác trên danh sách rỗng, chỉ giữ quái
  ME.mobsOf = function (id) { const list = []; for (const op of ME.ops(id)) run(list, op, null); return list.filter(o => o.mob); };

  // ---- thu phóng khung nhìn lúc chỉnh sửa: view = { z, x, y } (tâm khung nhìn theo tọa độ thế giới, chưa nhân z) ----
  const HW = G.Const.TILE_W / 2, HH = G.Const.TILE_H / 2;
  ME.view = null; ME.ZMAX = 2;
  ME.fitZoom = (m, vw, vh) => Math.min(vw / ((m.w + m.h) * HW), vh / ((m.w + m.h) * HH)) * 0.95;
  ME.fitView = (m, vw, vh) => ({ z: ME.fitZoom(m, vw, vh), x: (m.w - m.h) * HW / 2, y: (m.w + m.h) * HH / 2 });
  ME.viewToWorld = (v, sx, sy, vw, vh) => ({ x: v.x + (sx - vw / 2) / v.z, y: v.y + (sy - vh / 2) / v.z });
  ME.zoomAbout = function (v, f, sx, sy, vw, vh, zmin, zmax) {
    const z = Math.max(zmin, Math.min(zmax, v.z * f)), p = ME.viewToWorld(v, sx, sy, vw, vh);
    return { z, x: p.x - (sx - vw / 2) / z, y: p.y - (sy - vh / 2) / z };
  };

  // ---- gắn vào bản đồ: áp chỉnh sửa mỗi lần nạp bản đồ; ô đi lại xét lớp chỉnh sửa trước ----
  const prevLoad = M.load;
  M.load = function (id) { const m = prevLoad(id); ME.apply(m); return m; };
  const prevWalk = M.isWalkable;
  M.isWalkable = (x, y) => { const m = M.current; if (m && m.edWalk && x >= 0 && y >= 0 && x < m.w && y < m.h) { const v = m.edWalk[y * m.w + x]; if (v !== 2) return v === 1; } return prevWalk(x, y); };
  ME.reset();
})();
