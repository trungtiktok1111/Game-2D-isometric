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
  const WALLK = k => { const a = G.Data.Props[k]; return !!a && a.tag === 'w'; };   // tường, tháp: chiếm trọn khối n×n (khít với ô chặn của tường, không hở)
  const SOLO = o => o.prop && !(o.fp > 0) && !o.pass && !o.ground && (G.Data.Props[o.kind] || {}).tag === 'p';   // tượng, đèn đá… bộ dựng ghi fp 0: vẫn chặn đúng đế đo từ hình
  ME.cells = function (o) { const explicit = M.collisionMicro(o); if (explicit !== null) return [...new Set(explicit.map(([i,j]) => (i >> 2) + ',' + (j >> 2)))].map(k => k.split(',').map(Number)).map(([i,j]) => [o.x+i,o.y+j]); if (o.prop && WALLK(o.kind)) return ME.square(o); if (o.prop && M.baseCells && (o.fp > 0 || SOLO(o))) { const c = M.baseCells(o); if (c.length) return c; } return ME.square(o); };
  const microRel = o => M.collisionMicro(o) ?? (o.prop && !WALLK(o.kind) && M.baseMicro && (o.fp > 0 || SOLO(o)) ? M.baseMicro(o) : null);
  // vi ô vật chặn (tọa độ vi ô tuyệt đối, 4 vi ô mỗi chiều một ô): mặt đáy đo từ hình, vật không có thì cả các ô của nó
  ME.micro = function (o) { if (!ME.blocks(o)) return []; const mic = microRel(o); if (mic && mic.length) return mic.map(([i, j]) => [o.x * 4 + i, o.y * 4 + j]); const out = []; for (const [x, y] of ME.cells(o)) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) out.push([x * 4 + i, y * 4 + j]); return out; };
  ME.blocks = o => o.mob || o.ground ? false : M.collisionMicro(o) !== null ? M.collisionMicro(o).length > 0 : o.prop ? !!((o.fp > 0 || SOLO(o)) && !o.pass && !o.ground) : !o.decorative;   // quái (o.mob) không chặn đường
  const solid = o => !o.ground && !o.mob;   // vết nền (đường lát, thảm cỏ) không tính là vật khi xét chồng lấn
  const clone = o => Object.assign({}, o);

  // ---- dựng lại cảnh từ bản gốc + thao tác ----
  function base(m) {   // mã vật theo ô gốc (trước khi đổi cỡ bản đồ)
    if (m._edBase) return m._edBase;
    const sh = shiftOf(m), seen = {}, list = (m.scenery || []).map(o => { const k = `${o.kind}@${o.x - sh.dx},${o.y - sh.dy}`; seen[k] = (seen[k] || 0) + 1; return Object.assign(clone(o), { eid: seen[k] > 1 ? k + '#' + seen[k] : k }); });
    const covered = new Set(); for (const o of list) if (ME.blocks(o) && (!o.prop || (o.fp > 0 && !o.pass))) for (const [x, y] of ME.square(o)) if (x >= 0 && y >= 0 && x < m.w && y < m.h) covered.add(y * m.w + x);   // ô vuông bộ dựng đã chặn (tiles = 3): mở hết, rồi vật đang có chặn lại đúng mặt đế của nó
    return (m._edBase = { list, covered });
  }
  function run(list, op, m) {
    if (op.t === 'grp') { for (const o of op.ops || []) run(list, o, m); return; }
    if (op.t === 'dels') { const ids = new Set(op.ids || []); for (let i = list.length - 1; i >= 0; i--) if (ids.has(list[i].eid)) list.splice(i, 1); return; }   // xóa nhiều vật một lần
    if (op.t === 'scales') { if (Number.isFinite(op.s) && Array.isArray(op.ids)) { const ids = new Set(op.ids); for (let i = 0; i < list.length; i++) if (list[i].prop && ids.has(list[i].eid)) list[i] = scaled(list[i], op.s); } return; }   // đổi cỡ nhiều vật một lần
    if (op.t === 'add') { if (op.o && op.id && !list.some(o => o.eid === op.id)) list.push(Object.assign(clone(op.o), { eid: op.id })); return; }
    const i = list.findIndex(o => o.eid === op.id); if (i < 0) return;   // vật không còn (bản đồ gốc đổi): bỏ qua
    if (op.t === 'del') list.splice(i, 1);
    else if (op.t === 'state' && typeof op.state === 'string') list[i] = {...list[i],collisionState:op.state};
    else if (op.t === 'rot' && Number.isFinite(op.deg)) list[i] = Object.assign(clone(list[i]), { rot: op.deg });
    else if (op.t === 'scale' && Number.isFinite(op.s) && list[i].prop) list[i] = scaled(list[i], op.s);
    else if (op.t === 'flip') list[i] = Object.assign(clone(list[i]), { flip: !list[i].flip });
    else if (op.t === 'mov' && Number.isInteger(op.x) && Number.isInteger(op.y)) { list[i] = Object.assign(clone(list[i]), { x: op.x, y: op.y }); }
  }
  ME.apply = function (m) {
    if (!m || !m.scenery) return m;
    const b = base(m), sh = shiftOf(m), all = b.list.map(o => Object.assign(clone(o), { x: o.x - sh.dx, y: o.y - sh.dy }));   // thao tác ghi theo ô gốc: lùi về khung gốc, chạy, rồi dời lại theo cỡ mới
    for(const op of (G.Data.MapCollisionRepairs||{})[m.id]||[])run(all,op,m);
    for (const op of ME.ops(m.id)) run(all, op, m);
    for (const o of all) { o.x += sh.dx; o.y += sh.dy; }
    for (let i = all.length - 1; i >= 0; i--) if (!(all[i].x >= 0 && all[i].y >= 0 && all[i].x < m.w && all[i].y < m.h)) all.splice(i, 1);   // bản đồ thu nhỏ: vật ngoài phần cắt bỏ
    const list = m.scenery = all.filter(o => !o.mob); m.edMobs = all.filter(o => o.mob);   // quái đặt từ kho: danh sách riêng (js/mobtier.js dựng quái), không vẽ như cảnh
    const ms = JSON.stringify(m.edMobs); if (ms !== m._mobSig) { m._mobSig = ms; m.edRev = (m.edRev || 0) + 1; }   // đổi quái → main dựng lại quái trên bản đồ
    // Terrain and physical feet are independent. Never carve a path through a collider.
    const W = m.w, walk = new Uint8Array(W * m.h).fill(2), sub = new Map();
    const terrain = (x,y) => m.ground && m.ground[y] && (m.ground[y][x] === 3 || m.ground[y][x] === 5) && m.tiles[y][x] !== 4;
    for (const k of b.covered) { const x = k % W, y = (k - x) / W; if (!terrain(x,y)) walk[k] = 1; }
    for (const o of list.filter(ME.blocks)) {
      const mic = microRel(o), explicit=M.collisionMicro(o)!==null;
      for (const [x,y] of (explicit?[]:ME.cells(o))) {
        if (!inb(m,x,y)) continue;
        const k = y*W+x, natural = !walkable(m,walk,k) && !sub.has(k);
        walk[k] = 0;
        sub.set(k, (sub.get(k)||0) | (natural || !mic || !mic.length ? 0xffff : 0));
      }
      for (const [I,J] of ME.micro(o)) {
        const x = I >> 2, y = J >> 2; if (!inb(m,x,y)) continue;
        const k = y*W+x, natural = !walkable(m,walk,k) && !sub.has(k);
        sub.set(k, (sub.get(k)||0) | (natural ? 0xffff : 1 << ((J&3)*4+(I&3))));
        if (sub.get(k) === 0xffff || (explicit && (sub.get(k)&(1<<10)))) walk[k] = 0;
      }
    }
    m.edWalk = walk; m.subMask = sub; m._edOcc = null;
    m.collisionConflicts = ME.collisionGoals(m).filter(p => !M.positionFreeOnMap(m,p)).map(p => ({type:'blocked-target', ...p}));
    for (const o of list) if (o.rot && !o.ground) { m.collisionConflicts.push({type:'invalid-rotation', id:o.eid,x:o.x,y:o.y}); o.rot=0; }
    if (M.current === m) M.minimapCache = null;
    return m;
  };
  const inb = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
  const walkable = (m, walk, k) => { const v = walk[k]; if (v !== 2) return v === 1; const x = k % m.w; const y=(k-x)/m.w; return m.tiles[y][x] !== 3 && !(m.ground && [3,5].includes(m.ground[y][x]) && m.tiles[y][x]!==4); };
  ME.collisionGoals = m => [...(m.spawn ? [{...m.spawn,kind:'spawn'}] : []), ...(m.npcs||[]).map(p=>({...p,kind:'npc'})), ...(m.portals||[]).map(p=>({...p,kind:'portal'})), ...(m.monsterSpawns||[]).map(p=>({...p,kind:'camp'}))];
  // Exact four-neighbour micro-grid connectivity. Diagnostic only; never mutates collision.
  // Interaction range: one tile for NPC/portal, four for a monster camp (spawn spread).
  ME.auditConnectivity = m => {
    if(!m.spawn)return [];
    const W=m.w*4,H=m.h*4,N=W*H,seen=new Uint8Array(N),q=new Int32Array(N),mi=p=>Math.floor((p+.5)*4);
    let tail=0,head=0;
    const offer=(i,j)=>{if(i<0||j<0||i>=W||j>=H)return;const k=j*W+i;if(seen[k])return;seen[k]=1;if(M.microFreeAt(m,i,j)){seen[k]=2;q[tail++]=k;}};
    offer(mi(m.spawn.x),mi(m.spawn.y));
    while(head<tail){const k=q[head++],i=k%W,j=(k-i)/W;offer(i+1,j);offer(i-1,j);offer(i,j+1);offer(i,j-1);}
    const near=p=>{const x=mi(p.x),y=mi(p.y),r=p.kind==='camp'?16:4;
      for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(x+i>=0&&y+j>=0&&x+i<W&&y+j<H&&seen[(y+j)*W+x+i]===2)return true;return false;};
    return ME.collisionGoals(m).filter(p=>!near(p)).map(p=>({type:'no-micro-route',...p}));
  };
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
    const b = base(m), oc = occ(m), at=Object.assign(clone(o),{x,y}), cells = ME.cells(at), bad = [];
    // Check all touched micro-cells for physical borders and protected interaction points.
    if(ME.blocks(at)) {const touched=new Set(cells.map(c=>c.join(',')));for(const [I,J] of ME.micro(at)){const a=I>>2,b=J>>2,k=a+','+b;if(!touched.has(k)){touched.add(k);cells.push([a,b]);}}}
    for (const [i, j] of cells) {
      const k = j * m.w + i;
      let ok = inb(m, i, j) && !(m.tiles[j][i] === 3 && !b.covered.has(k));
      if (ok && m.ground && m.ground[j] && [3,5].includes(m.ground[j][i]) && m.tiles[j][i] !== 4) ok = false;   // nước
      if (ok && solid(o)) {   // vết nền (thảm cỏ, mảng đường) nằm dưới vật khác được; vật thật thì không chồng lên vật, NPC, cổng
        const t = oc.get(k); if (t && t.eid !== ignore) ok = false;
        if (ok && [...(m.npcs || []), ...(m.spawn ? [m.spawn] : [])].some(n => n.x === i && n.y === j)) ok = false;
        if (ok && (m.portals || []).some(p => Math.abs(p.x - i) <= 1 && Math.abs(p.y - j) <= 1)) ok = false;
      }
      if (!ok) bad.push([i, j]);
    }
    return { ok: !bad.length, cells, bad };
  };
  const get = (m, id) => m.scenery.find(o => o.eid === id) || (m.edMobs || []).find(o => o.eid === id);
  ME.get = get;
  const isMeta = op => op && (op.t === 'size' || op.t === 'name' || op.t === 'gnd' || (op.t === 'dels' && op.sp && op.sp.length));
  const push = (m, op) => { setOps(m.id, ME.ops(m.id).concat([op])); if (isMeta(op)) { ME.applyMeta(m.id); if (!refresh(m)) return; } ME.apply(m); };
  ME.del = function (m, id) { if (!get(m, id)) return { ok: false }; push(m, { t: 'del', id }); return { ok: true }; };
  ME.move = function (m, id, x, y) {
    const o = get(m, id); if (!o) return { ok: false, reason: 'missing' };
    if (o.x === x && o.y === y) return { ok: true };
    const c = ME.canPlace(m, o, x, y, id); if (!c.ok) return { ok: false, reason: 'blocked', bad: c.bad };
    const sh = shiftOf(m); push(m, { t: 'mov', id, x: x - sh.dx, y: y - sh.dy }); return { ok: true };
  };
  ME.undo = function (m) { const ops = ME.ops(m.id); if (ops.length <= baked(m.id).length) return false; const last = ops[ops.length - 1]; setOps(m.id, ops.slice(0, -1)); if (isMeta(last)) { ME.applyMeta(m.id); if (!refresh(m)) return true; } ME.apply(m); return true; };
  ME.lastIsMeta = m => { const ops = ME.ops(m.id); return isMeta(ops[ops.length - 1]); };
  ME.lastIsGround = m => { const ops = ME.ops(m.id), l = ops[ops.length - 1]; return !!l && l.t === 'gnd'; };   // hoàn tác bước tô nền: bản đồ có danh sách vật thì không cần nạp lại
  ME.resetMap = function (m) { delete local[m.id]; persist(); if (m._orig) { ME.applyMeta(m.id); if (!refresh(m)) return; } ME.apply(m); };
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
  const extent = o => { const c = ME.cells(o); if (!c.length) return 1; const xs = c.map(p => p[0]), ys = c.map(p => p[1]); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 1; };   // bề ngang mặt đế (ô): khoảng cách giữa các bản sao tính từ đó
  ME.plan = function (m, id, opt) {
    const o = get(m, id); if (!o) return [];
    const taken = new Set(), res = [];
    for (const { dx, dy } of ME.pattern(Object.assign({ size: extent(o) }, opt))) {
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
    const sh = shiftOf(m); for (const p of plan) if (p.ok) ops.push({ t: 'add', id: nid(), o: Object.assign(clone(src), { x: p.x - sh.dx, y: p.y - sh.dy }) });
    if (ops.length) push(m, { t: 'grp', ops });
    return { placed: ops.length, skipped: plan.length - ops.length };
  };

  // ---- kho tài nguyên: mọi sprite đã đóng gói + cảnh kiểu cũ; đặt vật mới, lật ngang ----
  const GROUPS = { n: 'Nền (cỏ, đất, đá, nước…)', m: 'Quái', b: 'Công trình', s: 'Sạp hàng', t: 'Cây cỏ', p: 'Đồ vật', f: 'Cảnh nước, sân, cầu', w: 'Tường, cổng', x: 'Cảnh kinh thành, rừng' };
  ME.GROUPS = GROUPS;
  const LEGACY_DECOR = { bamboo: 1 };   // bụi tre kiểu cũ chỉ để trang trí, không chặn đường
  ME.template = function (kind) {
    const gm = /^gnd:(\d)$/.exec(kind || ''); if (gm) return ME.MATS.includes(+gm[1]) ? { kind, gnd: true, mat: +gm[1] } : null;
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
    const th = (m && m.theme) || 'grass', mh = m ? ME.matsHere(m) : new Set(); for (const v of ME.MATS) out.push({ kind: 'gnd:' + v, group: 'n', gnd: true, mat: v, theme: th, name: ME.matName(th, v), fp: 0, here: mh.has(v) });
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
    if (opt.rot && ME.deg(opt.rot) && !t.ground) return {ok:false, reason:'orientation'};
    if (t.mob && t.tier === 'thuong') { t.n = Math.max(1, Math.min(40, Math.floor(opt.n || 6))); t.r = Math.max(0, Math.min(20, Math.floor(opt.r == null ? 4 : opt.r))); }   // bãi quái thường: số con, bán kính
    const o0 = Object.assign(t, { x, y }, !t.mob && opt.flip ? { flip: true } : {}, !t.mob && opt.rot ? { rot: ME.deg(opt.rot) } : {}), o = t.prop && opt.s && opt.s !== 1 ? scaled(o0, opt.s) : o0, c = ME.canPlace(m, o, x, y); if (!c.ok) return { ok: false, reason: 'blocked', bad: c.bad };
    const sh = shiftOf(m), id = idMaker(m)(), add = { t: 'add', id, o: Object.assign(clone(o), { x: x - sh.dx, y: y - sh.dy }) }, ops = ME.ops(m.id), last = ops[ops.length - 1];
    if (opt.join && last && last.t === 'grp' && last.place && ops.length > baked(m.id).length) { setOps(m.id, ops.slice(0, -1).concat([Object.assign({}, last, { ops: last.ops.concat([add]) })])); ME.apply(m); }
    else push(m, { t: 'grp', place: 1, ops: [add] });
    return { ok: true, id };
  };
  // xoay ảnh vật quanh chân đế, từng độ 0–359; xoay liên tục cùng một vật gộp thành một bước hoàn tác
  ME.deg = d => ((Math.round(+d || 0) % 360) + 360) % 360;
  ME.rotate = function (m, id, d) {
    const o = get(m,id); if (!o) return {ok:false}; const deg=ME.deg(d); if(deg && !o.ground) return {ok:false,reason:'orientation'}; const ops = ME.ops(m.id), last = ops[ops.length - 1];
    if (last && last.t === 'rot' && last.id === id && ops.length > baked(m.id).length) { setOps(m.id, ops.slice(0, -1).concat([{ t: 'rot', id, deg }])); ME.apply(m); }
    else push(m, { t: 'rot', id, deg });
    return { ok: true, deg };
  };
  // ---- cỡ vật: 25%–400%; mặt đế (ô chặn đường) to / nhỏ theo ----
  ME.SMIN = 0.25; ME.SMAX = 4;
  ME.clampS = v => Math.round(Math.max(ME.SMIN, Math.min(ME.SMAX, +v || 1)) * 100) / 100;
  function scaled(o, sv) {   // fpu: số ô nền của vật ở cỡ 1 (nhớ lại để to / nhỏ nhiều lần không lệch)
    const fpu = o.fpu != null ? o.fpu : (o.fp || 0) / (o.s || 1), s = ME.clampS(sv);
    return Object.assign(clone(o), { s, fpu, fp: fpu > 0 ? Math.max(1, Math.round(fpu * s)) : 0 });
  }
  ME.scaled = scaled;
  ME.scale = function (m, id, sv) {
    const o = get(m, id); if (!o || !o.prop) return { ok: false, reason: 'kind' };
    const n = scaled(o, sv); if (!ME.canPlace(m, n, n.x, n.y, id).ok) return { ok: false, reason: 'blocked' };
    const ops = ME.ops(m.id), last = ops[ops.length - 1];
    if (last && last.t === 'scale' && last.id === id && ops.length > baked(m.id).length) { setOps(m.id, ops.slice(0, -1).concat([{ t: 'scale', id, s: n.s }])); ME.apply(m); }
    else push(m, { t: 'scale', id, s: n.s });
    return { ok: true, s: n.s };
  };
  // đổi cỡ hàng loạt (một cụm, một loại, tất cả): một bước hoàn tác. overlap: cho vật to ra chồng lên vật bên cạnh (vẫn không đè NPC, cổng, ra ngoài bản đồ)
  function fitsLoose(m, n) {
    return ME.cells(n).every(([i, j]) => inb(m, i, j) && !(m.npcs || []).some(p => p.x === i && p.y === j) && !(m.portals || []).some(p => Math.abs(p.x - i) <= 1 && Math.abs(p.y - j) <= 1));
  }
  ME.scaleMany = function (m, ids, sv, opt) {
    opt = opt || {}; const s = ME.clampS(sv), ok = [], seen = new Set(); let skipped = 0;
    for (const id of ids || []) { if (seen.has(id)) continue; seen.add(id); const o = get(m, id); if (!o || !o.prop) continue; if ((o.s || 1) === s) continue;
      const n = scaled(o, s); if (opt.overlap ? fitsLoose(m, n) : ME.canPlace(m, n, n.x, n.y, id).ok) ok.push(id); else skipped++; }
    if (ok.length) push(m, { t: 'scales', ids: ok, s });
    return { scaled: ok.length, skipped, s };
  };
  ME.scaleKinds = (m, kinds, s, opt) => { const ks = new Set(kinds); return ME.scaleMany(m, m.scenery.filter(o => o.prop && ks.has(o.kind)).map(o => o.eid), s, opt); };
  ME.scaleAll = (m, s, opt) => ME.scaleMany(m, m.scenery.filter(o => o.prop).map(o => o.eid), s, opt);
  ME.setCollisionState = function(m,id,state,actors=[]) { const o=get(m,id), d=o && G.Data.PropCollision && G.Data.PropCollision[o.kind]; if(!d || !d.states || !Object.prototype.hasOwnProperty.call(d.states,state)) return {ok:false}; const feet=new Set(ME.micro({...o,collisionState:state}).map(c=>c.join(',')));if(actors.some(a=>{const p=a.pos||a;return feet.has(Math.floor((p.x+.5)*4)+','+Math.floor((p.y+.5)*4));}))return {ok:false,reason:'occupied'}; push(m,{t:'state',id,state}); return {ok:true}; };
  ME.flip = function (m, id) { const o=get(m,id); if(!o)return {ok:false}; const n={...o,flip:!o.flip}; if(o.prop && !ME.canPlace(m,n,n.x,n.y,id).ok)return {ok:false,reason:'blocked'}; push(m, { t: 'flip', id }); return { ok: true }; };

  // ---- lớp bản đồ: tên, cỡ (dời mọi tọa độ theo hướng giữ), bãi quái có sẵn đã xóa. Áp thẳng vào G.Data.Maps để cổng, đường đi, máy chủ, nhiệm vụ cùng thấy ----
  //   { t: 'name', name }  { t: 'size', w, h, dx, dy } (dx, dy: ô gốc (0,0) nằm ở đâu trên bản đồ mới)  { t: 'dels', ids, sp: [khóa bãi quái có sẵn] }
  ME.MIN_SIZE = 40; ME.MAX_SIZE = 900;
  const flat = ops => ops.flatMap(function f(o) { return o.t === 'grp' ? (o.ops || []).flatMap(f) : [o]; });
  ME.meta = function (id) {
    const r = { name: null, size: null, sp: new Set(), gnd: [] };
    for (const o of flat(ME.ops(id))) { if (o.t === 'name' && typeof o.name === 'string') r.name = o.name; else if (o.t === 'size' && o.w > 0 && o.h > 0) r.size = o; else if (o.t === 'dels' && o.sp) for (const k of o.sp) r.sp.add(k); else if (o.t === 'gnd' && Array.isArray(o.c)) r.gnd.push(o.c); }
    return r;
  };
  function shiftOf(m) { const z = m && m._meta && m._meta.size; return z ? { dx: z.dx | 0, dy: z.dy | 0 } : { dx: 0, dy: 0 }; }
  ME.shiftOf = shiftOf; ME.nearestOpen = (m, x, y) => nearestOpen(m, x, y);
  const SHIFT = ['spawn', 'bossSpawn', 'npcs', 'portals', 'monsterSpawns', 'labels', 'zones', 'plaza', 'pond', 'market', 'maze', 'oasis', 'safeZone', 'decks', 'arches', 'markets', 'palace', 'river', 'gates', 'props'];
  const deep = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  function snap(m) {
    if (m._orig) return m._orig;
    const o = { w: m.w, h: m.h, name: m.name, outer: m.outer, tiles: m.tiles && m.tiles.map(r => Array.from(r)), ground: m.ground && m.ground.map(r => Array.from(r)) };
    for (const k of SHIFT) if (m[k] !== undefined) o[k] = deep(m[k]);
    return (m._orig = o);
  }
  // khóa bãi quái có sẵn: loài@ô gốc (trùng thì #2, #3…)
  const spKeys = list => { const seen = {}; return (list || []).map(s => { const k = `${s.monster}@${s.x},${s.y}`; seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? k + '#' + seen[k] : k; }); };
  // chữ trong nhiệm vụ / lời NPC nhắc tên bản đồ: đổi theo tên mới
  function renameText(from, to) {
    if (!from || !to || from === to) return;
    const walk = v => { if (!v || typeof v !== 'object') return; for (const k of Object.keys(v)) { const x = v[k]; if (typeof x === 'string') { if (x.includes(from)) v[k] = x.split(from).join(to); } else walk(x); } };
    walk(G.Data.Quests); walk(G.Data.Npcs);
  }
  const dominant = g => { const c = {}; for (const r of g || []) for (const v of r) if (v !== 5) c[v] = (c[v] || 0) + 1; let b = 0, n = -1; for (const [k, v] of Object.entries(c)) if (v > n) { n = v; b = +k; } return b; };
  function nearestOpen(m, x, y) {
    x = Math.max(Math.min(2, m.w - 1), Math.min(m.w - 3, x)); y = Math.max(Math.min(2, m.h - 1), Math.min(m.h - 3, y));   // không để sát mép bản đồ
    const ok = (i, j) => i >= 0 && j >= 0 && i < m.w && j < m.h && m.tiles[j][i] !== 3 && !(m.ground && (m.ground[j][i] === 5 || m.ground[j][i] === 3));
    for (let r = 0; r < 60; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((Math.abs(dx) === r || Math.abs(dy) === r) && ok(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    return { x, y };
  }
  // dựng lại một bản đồ từ bản gốc + lớp bản đồ
  function build(m, meta) {
    const o = m._orig, z = meta.size, W = z ? z.w : o.w, H = z ? z.h : o.h, dx = z ? z.dx | 0 : 0, dy = z ? z.dy | 0 : 0;
    m.w = W; m.h = H; m.name = meta.name || o.name;
    if (z) {
      const dom = dominant(o.ground), T = [], Gd = o.ground ? [] : null;
      for (let y = 0; y < H; y++) { const tr = new Array(W), gr = Gd ? new Array(W) : null; for (let x = 0; x < W; x++) { const ox = x - dx, oy = y - dy, inside = ox >= 0 && oy >= 0 && ox < o.w && oy < o.h; tr[x] = inside ? o.tiles[oy][ox] : 0; if (gr) gr[x] = inside ? o.ground[oy][ox] : dom; } T.push(tr); if (Gd) Gd.push(gr); }
      // cạnh được nới: mở dải đá viền cũ (2 ô) và vùng rìa trống (nền 5) nối ra cạnh đó, lát nền chính của vùng
      const grow = { l: dx > 0, t: dy > 0, r: dx + o.w < W, b: dy + o.h < H }, band = (ox, oy) => (grow.l && ox < 2) || (grow.r && ox >= o.w - 2) || (grow.t && oy < 2) || (grow.b && oy >= o.h - 2);
      const q = [];
      for (let oy = 0; oy < o.h; oy++) for (let ox = 0; ox < o.w; ox++) if (band(ox, oy)) { const x = ox + dx, y = oy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; if (Gd && Gd[y][x] === 5) q.push([x, y]); else if (T[y][x] === 3 && !(Gd && Gd[y][x] === 3)) T[y][x] = 0; }
      if (Gd) while (q.length) { const [x, y] = q.pop(); if (x < 0 || y < 0 || x >= W || y >= H || Gd[y][x] !== 5) continue; Gd[y][x] = dom; T[y][x] = 0; q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
      m.tiles = T; if (Gd) m.ground = Gd;
    } else { m.tiles = o.tiles.map(r => r.slice()); if (o.ground) m.ground = o.ground.map(r => r.slice()); else delete m.ground; }
    if (meta.gnd.length) { ensureGround(m); for (const c of meta.gnd) for (let i = 0; i + 2 < c.length; i += 3) setCell(m, c[i] + dx, c[i + 1] + dy, c[i + 2]); }   // nền đã tô: đè lên nền gốc
    const inW = (x, y) => x >= 0 && y >= 0 && x < W && y < H, pt = p => { if (!p) return p; const q = nearestOpen(m, p.x + dx, p.y + dy); return Object.assign(p, q); };
    const rect = r => { if (!r) return r; r.x0 += dx; r.x1 += dx; r.y0 += dy; r.y1 += dy; return r; };
    for (const k of SHIFT) { if (o[k] === undefined) continue; m[k] = deep(o[k]); }
    if (m.spawn) pt(m.spawn); if (m.bossSpawn) pt(m.bossSpawn);
    for (const k of ['npcs', 'portals']) for (const p of m[k] || []) pt(p);
    const keys = spKeys(o.monsterSpawns); if (m.monsterSpawns) { m.monsterSpawns.forEach((s, i) => { s._k = keys[i]; }); m.monsterSpawns = m.monsterSpawns.filter(s => !meta.sp.has(s._k)); for (const s of m.monsterSpawns) pt(s); }
    for (const l of m.labels || []) { l.x += dx; l.y += dy; } if (m.labels) m.labels = m.labels.filter(l => inW(l.x, l.y));
    for (const zz of m.zones || []) rect(zz); for (const k of ['plaza', 'pond', 'market']) rect(m[k]); if (m.maze) { rect(m.maze); if (m.maze.gate) { m.maze.gate.x += dx; m.maze.gate.y += dy; } }
    if (m.oasis) { m.oasis.x += dx; m.oasis.y += dy; }
    for (const k of ['decks', 'arches', 'markets']) if (m[k]) m[k] = m[k].map(a => { const b = a.slice(); b[0] += dx; b[1] += dy; b[2] += dx; b[3] += dy; return b; }).filter(a => inW(a[0], a[1]) && inW(a[2], a[3]));
    if (m.palace) { m.palace[0] += dx; m.palace[1] += dy; } if (m.river) m.river = m.river.map(([x, y]) => [x + dx, y + dy]);
    for (const g of m.gates || []) { g.cells = (g.cells || []).map(([x, y]) => [x + dx, y + dy]).filter(([x, y]) => inW(x, y)); if (g.in) g.in = [g.in[0] + dx, g.in[1] + dy]; if (g.out) g.out = [g.out[0] + dx, g.out[1] + dy]; }
    if (m.props) m.props = m.props.map(p => Object.assign(p, { x: p.x + dx, y: p.y + dy })).filter(p => inW(p.x, p.y));
    const sz = m.safeZone; if (sz) { rect(sz); if (sz.cells && sz.g) { const g = sz.g, on = o.safeZone, n2 = Math.ceil(W / g), r2 = Math.ceil(H / g), gx = Math.round(dx / g), gy = Math.round(dy / g); let c = '';
      for (let j = 0; j < r2; j++) for (let i = 0; i < n2; i++) { const oi = i - gx, oj = j - gy; c += oi >= 0 && oj >= 0 && oi < on.n ? (on.cells[oj * on.n + oi] || '0') : '0'; } sz.cells = c; sz.n = n2; } }
    m._edBase = null; m._edOcc = null; m.edWalk = null; m._meta = meta; m.metaRev = (m.metaRev || 0) + 1; if (M.current === m) M.minimapCache = null;
  }
  // áp lớp bản đồ cho một bản đồ (hoặc tất cả lúc nạp game); cổng ở bản đồ khác trỏ tới bản đồ đổi cỡ dời theo
  ME.applyMeta = function (only) {
    const maps = G.Data.Maps || {}, ids = only ? [only] : Object.keys(maps);
    for (const id of ids) {
      const m = maps[id]; if (!m || !m.tiles) continue; const meta = ME.meta(id), any = meta.name || meta.size || meta.sp.size || meta.gnd.length;
      if (!any && !m._orig) { const k = spKeys(m.monsterSpawns); (m.monsterSpawns || []).forEach((s, i) => { s._k = k[i]; }); continue; }
      const prevName = m.name; snap(m); build(m, meta); renameText(prevName, m.name);
    }
    for (const src of Object.values(maps)) for (const p of src.portals || []) {
      const t = maps[p.to]; if (!t || !(t._orig || p._oto)) continue; if (only && p.to !== only) continue;
      if (!p._oto) p._oto = [p.toX, p.toY]; const sh = shiftOf(t), q = nearestOpen(t, p._oto[0] + sh.dx, p._oto[1] + sh.dy); p.toX = q.x; p.toY = q.y;
    }
  };
  const refresh = m => { m._edBase = null; if (m.props) { m.scenery = m.props.map(M.propScenery); return true; } return false; };   // bản đồ không có danh sách vật (cảnh sinh theo ô): nạp lại bản đồ để sinh cảnh theo cỡ mới
  // ---- nền ô: { t: 'gnd', c: [x, y, loại, ...] } (tọa độ gốc trước khi đổi cỡ); nền mới đè thay nền cũ. Nước / bỏ trống chặn đường ----
  ME.MATS = [0, 1, 2, 3, 4, 5]; ME.CLIP_MAX = 120;
  const MAT_NAMES = { grass: ['Cỏ', 'Đất lối đi', 'Đá lát', 'Nước', 'Ván gỗ'], snow: ['Tuyết', 'Đường tuyết nén', 'Đá lát phủ tuyết', 'Nước băng', 'Ván gỗ'],
    sand: ['Cát', 'Đất cát lối đi', 'Đá sa thạch', 'Nước ốc đảo', 'Ván gỗ'], lava: ['Đá núi lửa', 'Lối đá đen', 'Đá lát', 'Dung nham', 'Ván gỗ cháy sém'] };
  ME.matName = (theme, v) => v === 5 ? 'Bỏ trống (ngoài rìa)' : (MAT_NAMES[theme] || MAT_NAMES.grass)[v];
  ME.matOf = (m, x, y) => m.ground ? m.ground[y][x] : m.tiles[y][x] === 3 ? (m.safe ? 2 : 0) : m.tiles[y][x];   // bản đồ chưa có lớp nền: nền suy từ ô như lúc vẽ
  ME.matsHere = m => { const s = new Set(); if (!m.tiles) return s; for (let y = 0; y < m.h; y += 3) for (let x = 0; x < m.w; x += 3) s.add(ME.matOf(m, x, y)); return s; };
  function ensureGround(m) { if (m.ground) return; m.ground = m.tiles.map((r, y) => Array.from(r, (t, x) => ME.matOf(m, x, y))); if (m.outer === undefined) m.outer = m.safe ? 2 : 0; }
  function setCell(m, x, y, v) {   // đổi nền một ô; ô đi lại theo nền mới (nước, bỏ trống chặn; ván là lối gỗ); núi, tường vẫn chặn
    if (!(x >= 0 && y >= 0 && x < m.w && y < m.h) || !ME.MATS.includes(v)) return false; const g = m.ground[y][x]; if (g === v) return false; m.ground[y][x] = v; const t = m.tiles[y][x];
    if (v === 3 || v === 5) m.tiles[y][x] = 3; else if (g === 3 || g === 5) m.tiles[y][x] = v === 4 ? 4 : 0; else if (v === 4) { if (t !== 3) m.tiles[y][x] = 4; } else if (t === 4) m.tiles[y][x] = 0;
    return true;
  }
  // cells: [[x, y, loại], ...] tọa độ hiện tại; join: gộp vào bước nền vừa làm (một nét kéo chuột = một bước hoàn tác)
  ME.setGround = function (m, cells, opt) {
    opt = opt || {}; if (!m || !m.tiles) return { changed: 0 }; snap(m); ensureGround(m); const sh = shiftOf(m), c = [], ch = [];
    for (const [x, y, v] of cells) if (setCell(m, x, y, v)) { c.push(x - sh.dx, y - sh.dy, v); ch.push([x, y]); }
    if (!c.length) return { changed: 0 };
    const ops = ME.ops(m.id), last = ops[ops.length - 1];
    if (opt.join && last && last.t === 'gnd' && ops.length > baked(m.id).length) setOps(m.id, ops.slice(0, -1).concat([{ t: 'gnd', c: last.c.concat(c) }])); else setOps(m.id, ops.concat([{ t: 'gnd', c }]));
    m.edWalk = null; if (M.current === m) M.minimapCache = null; if (M.groundDirty) M.groundDirty(m, ch); else m.metaRev = (m.metaRev || 0) + 1;   // chỉ dựng lại các khối nền quanh chỗ tô
    return { changed: ch.length };
  };
  ME.paintGround = (m, cells, v, opt) => ME.setGround(m, cells.map(([x, y]) => [x, y, v]), opt);
  ME.brushCells = (x, y, n) => { const out = [], k = Math.floor((n - 1) / 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.push([x - k + i, y - k + j]); return out; };
  // chép vùng nền (hai góc bất kỳ, tối đa CLIP_MAX ô mỗi chiều); dán: góc trên (x, y), nền mới đè thay nền cũ
  ME.copyGround = function (m, ax, ay, bx, by) {
    const x0 = Math.max(0, Math.min(ax, bx)), y0 = Math.max(0, Math.min(ay, by)), x1 = Math.min(m.w - 1, Math.max(ax, bx), x0 + ME.CLIP_MAX - 1), y1 = Math.min(m.h - 1, Math.max(ay, by), y0 + ME.CLIP_MAX - 1);
    const w = x1 - x0 + 1, h = y1 - y0 + 1, mats = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) mats.push(ME.matOf(m, x, y));
    return { w, h, mats };
  };
  // chép các ô bất kỳ (khung kéo trên màn hình): ô ngoài vùng chép ghi -1, lúc dán bỏ qua (giữ nền cũ chỗ đó)
  ME.copyGroundCells = function (m, cells) {
    const ok = cells.filter(([x, y]) => x >= 0 && y >= 0 && x < m.w && y < m.h); if (!ok.length) return null;
    const x0 = Math.min(...ok.map(c => c[0])), y0 = Math.min(...ok.map(c => c[1])), w = Math.min(ME.CLIP_MAX, Math.max(...ok.map(c => c[0])) - x0 + 1), h = Math.min(ME.CLIP_MAX, Math.max(...ok.map(c => c[1])) - y0 + 1), mats = new Array(w * h).fill(-1);
    for (const [x, y] of ok) if (x - x0 < w && y - y0 < h) mats[(y - y0) * w + x - x0] = ME.matOf(m, x, y);
    return { w, h, mats };
  };
  ME.pasteGround = function (m, clip, x, y, opt) { const cells = []; for (let j = 0; j < clip.h; j++) for (let i = 0; i < clip.w; i++) { const v = clip.mats[j * clip.w + i]; if (v >= 0) cells.push([x + i, y + j, v]); } return ME.setGround(m, cells, opt); };
  // tâm bản đồ: hình thoi (rộng = cao) lấy tâm hình học; không thì trọng tâm vùng có nền (bỏ rìa trống), dời ra ô đi được gần nhất
  ME.center = function (m) {
    if (m.w === m.h) return { x: (m.w - 1) / 2, y: (m.h - 1) / 2, kind: 'thoi' };
    let sx = 0, sy = 0, n = 0; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (!m.ground || m.ground[y][x] !== 5) { sx += x; sy += y; n++; }
    const p = n ? nearestOpen(m, Math.round(sx / n), Math.round(sy / n)) : { x: m.w >> 1, y: m.h >> 1 }; return { x: p.x, y: p.y, kind: 'tudong' };
  };
  ME.rename = function (m, name) { name = String(name || '').trim().slice(0, 40); if (!name) return { ok: false, reason: 'empty' }; if (name === m.name) return { ok: true }; push(m, { t: 'name', name }); return { ok: true }; };
  // đổi cỡ; giữ: 'tam' (giữa), 'tren' / 'duoi' / 'trai' / 'phai' (giữ góc trên / dưới / trái / phải của hình thoi bản đồ, phần thêm bớt ở phía đối diện)
  ME.ANCHORS = { tam: 'Giữ tâm (thêm / bớt đều các phía)', tren: 'Giữ phía trên (thêm / bớt ở phía dưới)', duoi: 'Giữ phía dưới (thêm / bớt ở phía trên)', trai: 'Giữ phía trái (thêm / bớt ở phía phải)', phai: 'Giữ phía phải (thêm / bớt ở phía trái)' };
  ME.resize = function (m, W, H, anchor) {
    W = Math.floor(+W); H = Math.floor(+H); if (!(W >= ME.MIN_SIZE && H >= ME.MIN_SIZE && W <= ME.MAX_SIZE && H <= ME.MAX_SIZE)) return { ok: false, reason: 'range' };
    if (W === m.w && H === m.h) return { ok: true };
    const sh = shiftOf(m), a = { tam: [Math.floor((W - m.w) / 2), Math.floor((H - m.h) / 2)], tren: [0, 0], duoi: [W - m.w, H - m.h], trai: [0, H - m.h], phai: [W - m.w, 0] }[anchor] || [0, 0];
    let dx = sh.dx + a[0], dy = sh.dy + a[1]; const g = m.safeZone && m.safeZone.cells && m.safeZone.g; if (g) { dx = Math.round(dx / g) * g; dy = Math.round(dy / g) * g; }   // khu an toàn chia lưới g ô: dời đúng bội số lưới
    push(m, { t: 'size', w: W, h: H, dx, dy }); return { ok: true };
  };
  // ---- thống kê và xóa hàng loạt ----
  ME.stats = function (m) {
    const by = {}, add = (kind, o) => (by[kind] = by[kind] || Object.assign({ kind, count: 0, ids: [], sp: [] }, o));
    for (const o of m.scenery || []) { const a = G.Data.Props && G.Data.Props[o.kind], e = add(o.kind, { group: o.ground ? 'nen' : a ? (GROUPS[a.tag] ? a.tag : 'p') : 'x', name: a ? prettyName(o.kind) : LEGACY_NAME[o.kind] || o.kind, src: a ? 'assets/town/' + o.kind + '.webp' : (G.Data.SceneryArt || {})[o.kind] ? 'assets/environment/' + G.Data.SceneryArt[o.kind] + '.webp' : null }); e.count++; e.ids.push(o.eid); }
    for (const e of Object.values(by)) if (e.group === 'nen') e.name = 'Mảng nền · ' + e.name;
    for (const o of m.edMobs || []) { const T = G.MobTier, e = add(o.kind, { group: 'm', name: (T ? T.nameOf(o.mob, o.tier) + ' · ' + T.TIERS[o.tier].label : o.mob), mob: o.mob, tier: o.tier }); e.count++; e.ids.push(o.eid); }
    const mm = G.Data.Maps[m.id] || m; for (const s of mm.monsterSpawns || []) { const d = (G.Data.Monsters || {})[s.monster], e = add('spawn:' + s.monster, { group: 'spawn', name: d ? d.name + ' Lv' + d.level : s.monster, mob: s.monster, tier: 'thuong' }); e.count++; e.sp.push(s._k || `${s.monster}@${s.x},${s.y}`); }
    return Object.values(by).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  };
  ME.delMany = function (m, ids, sp) {
    const have = new Set((m.scenery || []).concat(m.edMobs || []).map(o => o.eid)), list = (ids || []).filter(i => have.has(i)), spl = sp || [];
    if (!list.length && !spl.length) return { removed: 0 };
    push(m, { t: 'dels', ids: list, sp: spl }); return { removed: list.length + spl.length };
  };
  ME.delKinds = function (m, kinds) { const ks = new Set(kinds), st = ME.stats(m).filter(s => ks.has(s.kind)); return ME.delMany(m, st.flatMap(s => s.ids), st.flatMap(s => s.sp)); };
  ME.delAll = function (m) { const st = ME.stats(m); return ME.delMany(m, st.flatMap(s => s.ids), st.flatMap(s => s.sp)); };

  // ---- nhập file chỉnh sửa (map-edits.json): áp ngay trong trình duyệt này ----
  const OPS = new Set(['del', 'mov', 'flip', 'rot', 'scale', 'add', 'grp', 'name', 'size', 'dels', 'gnd', 'scales']);
  const okOp = o => o && OPS.has(o.t) && (o.t !== 'scales' || (Array.isArray(o.ids) && o.ids.every(i => typeof i === 'string') && Number.isFinite(o.s))) && (o.t !== 'gnd' || (Array.isArray(o.c) && o.c.length % 3 === 0 && o.c.every((v, i) => Number.isInteger(v) && (i % 3 !== 2 || ME.MATS.includes(v)))));
  const prefix = (a, b) => a.length <= b.length && JSON.stringify(b.slice(0, a.length)) === JSON.stringify(a);
  ME.importJSON = function (txt) {
    let d; try { d = JSON.parse(txt); } catch (e) { return { ok: false, error: 'File không phải dữ liệu bản đồ (JSON hỏng).' }; }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return { ok: false, error: 'File không đúng định dạng chỉnh sửa bản đồ.' };
    for (const [id, ops] of Object.entries(d)) if (!Array.isArray(ops) || !ops.every(okOp)) return { ok: false, error: `Phần "${id}" trong file không đúng định dạng.` };
    const res = { ok: true, maps: [], old: [], conflict: [] };
    for (const [id, ops] of Object.entries(d)) {
      const b = baked(id);
      if (prefix(b, ops) && ops.length > b.length) { local[id] = ops; res.maps.push(id); }
      else if (prefix(ops, b)) res.old.push(id);   // trong game đã có đủ (hoặc mới hơn)
      else res.conflict.push(id);   // khác hẳn bản trong game: không đè, báo để người dùng tự xem
    }
    persist(); ME.applyMeta(); return res;
  };
  // ---- md5 (dấu phiên bản ?v= trong index.html, giống tools/stamp.js) ----
  ME.md5 = function (bytes) {
    const K = [], S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]; for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0;
    const n = bytes.length, len = ((n + 8) >> 6) + 1 << 4, w = new Uint32Array(len); for (let i = 0; i < n; i++) w[i >> 2] |= bytes[i] << (i % 4 * 8);
    w[n >> 2] |= 0x80 << (n % 4 * 8); w[len - 2] = (n * 8) >>> 0; w[len - 1] = Math.floor(n / 0x20000000);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let o = 0; o < len; o += 16) {
      let a = a0, b = b0, c = c0, d = d0;
      for (let i = 0; i < 64; i++) {
        const r = i >> 4; let f, g;
        if (r === 0) { f = (b & c) | (~b & d); g = i; } else if (r === 1) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; } else if (r === 2) { f = b ^ c ^ d; g = (3 * i + 5) % 16; } else { f = c ^ (b | ~d); g = (7 * i) % 16; }
        const t = d; d = c; c = b; const x = (a + f + K[i] + w[o + g]) >>> 0, sft = S[r * 4 + i % 4]; b = (b + ((x << sft) | (x >>> (32 - sft)))) >>> 0; a = t;
      }
      a0 = (a0 + a) >>> 0; b0 = (b0 + b) >>> 0; c0 = (c0 + c) >>> 0; d0 = (d0 + d) >>> 0;
    }
    return [a0, b0, c0, d0].map(v => [0, 8, 16, 24].map(s => ((v >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
  };
  // ---- đưa vào game cho mọi người: ghi js/data/map-edits.js (và dấu phiên bản trong index.html) lên GitHub bằng một commit ----
  //   cần mã truy cập GitHub (fine-grained token, chỉ repo này, quyền Contents: Read and write); GitHub Pages tự dựng lại trang trong 1–2 phút
  ME.REPO = 'trungtiktok1111/game-2d-isometric'; ME.BRANCH = 'main';
  ME.fileJS = function (obj) {
    return '(function () {\n  // Chỉnh sửa bản đồ đã duyệt, áp cho mọi người chơi (DEV → Chỉnh sửa bản đồ → Đưa vào game, hoặc Xuất bản đồ). Định dạng: xem js/mapedit.js\n  globalThis.Game.Data.MapEdits = ' + JSON.stringify(obj) + ';\n})();\n';
  };
  const b64 = str => { const u = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64')); };
  const unb64 = s => { s = s.replace(/\s/g, ''); const bin = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); };
  ME.publish = async function (opt) {
    opt = opt || {}; const token = String(opt.token || '').trim(), repo = opt.repo || ME.REPO, branch = opt.branch || ME.BRANCH, f = opt.fetch || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    if (!token) return { ok: false, error: 'Chưa nhập mã truy cập GitHub.' }; if (!f) return { ok: false, error: 'Trình duyệt không gửi được yêu cầu.' };
    const api = 'https://api.github.com/repos/' + repo + '/', hd = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
    const call = async (method, path, body) => {
      let r; try { r = await f(api + path, { method, headers: hd, body: body ? JSON.stringify(body) : undefined }); } catch (e) { r = null; }
      if (!r) throw { msg: 'Không kết nối được GitHub (mạng?).' };
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) throw { msg: 'Mã truy cập GitHub sai hoặc đã hết hạn.' };
      if (r.status === 403 || r.status === 404) throw { msg: 'Mã truy cập không có quyền ghi vào repo ' + repo + ' (cần quyền Contents: Read and write).' };
      if (r.status === 422 && method === 'PATCH') throw { retry: true };
      if (!r.ok) throw { msg: 'GitHub báo lỗi ' + r.status + (j.message ? ': ' + j.message : '') };
      return j;
    };
    const data = JSON.parse(ME.exportJSON()), js = ME.fileJS(data), hash = ME.md5(new TextEncoder().encode(js)).slice(0, 8);
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const head = (await call('GET', 'git/ref/heads/' + branch)).object.sha, tree = (await call('GET', 'git/commits/' + head)).tree.sha;
        const html = unb64((await call('GET', 'contents/index.html?ref=' + head)).content), html2 = html.replace(/(js\/data\/map-edits\.js)(?:\?v=[^"]*)?"/, '$1?v=' + hash + '"');
        const bj = (await call('POST', 'git/blobs', { content: b64(js), encoding: 'base64' })).sha, bh = (await call('POST', 'git/blobs', { content: b64(html2), encoding: 'base64' })).sha;
        const nt = (await call('POST', 'git/trees', { base_tree: tree, tree: [{ path: 'js/data/map-edits.js', mode: '100644', type: 'blob', sha: bj }, { path: 'index.html', mode: '100644', type: 'blob', sha: bh }] })).sha;
        const nc = (await call('POST', 'git/commits', { message: 'Bản đồ: chỉnh sửa từ trình chỉnh sửa trong game (' + Object.keys(data).join(', ') + ')', tree: nt, parents: [head] })).sha;
        await call('PATCH', 'git/refs/heads/' + branch, { sha: nc });
        G.Data.MapEdits = data; local = {}; persist();   // từ giờ các chỉnh sửa này là phần "đã đưa vào game"
        return { ok: true, commit: nc, maps: Object.keys(data) };
      } catch (e) { if (e && e.retry) continue; return { ok: false, error: (e && e.msg) || String(e) }; }
    }
    return { ok: false, error: 'Có người vừa cập nhật repo cùng lúc, thử lại sau ít giây.' };
  };

  // quái đã đặt của một bản đồ bất kỳ (không cần nạp bản đồ): chạy thao tác trên danh sách rỗng, chỉ giữ quái
  ME.mobsOf = function (id) { const list = [], m = G.Data.Maps[id], sh = m ? shiftOf(m) : { dx: 0, dy: 0 }; for (const op of ME.ops(id)) run(list, op, null); return list.filter(o => o.mob).map(o => Object.assign(o, { x: o.x + sh.dx, y: o.y + sh.dy })); };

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
  M.isWalkable = (x, y) => { const m = M.current; if (m && m.edWalk && x >= 0 && y >= 0 && x < m.w && y < m.h) { if(m.ground&&[3,5].includes(m.ground[y][x])&&m.tiles[y][x]!==4)return false; const v = m.edWalk[y * m.w + x]; if (v !== 2) return v === 1; } return prevWalk(x, y); };
  ME.reset(); ME.applyMeta();   // tên / cỡ / bãi quái đã xóa (trong file chỉnh sửa và trình duyệt) áp ngay khi nạp game
})();
