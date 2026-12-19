(function () {
  // Giao diện chế độ chỉnh sửa bản đồ (DEV → Chỉnh sửa bản đồ). Lõi: js/mapedit.js.
  //  Chuột trái: chọn vật · giữ chuột trái và kéo: dời vật · chuột phải vào vật: menu Xóa / Di chuyển / Sao chép.
  //  Sao chép: bảng chọn kiểu (hàng ngang, dọc, chéo; hình tròn, vuông, tam giác, chữ nhật, đa giác — viền hoặc đặc), khoảng cách, số lượng; xem trước mờ trên bản đồ.
  //  Phím: Delete xóa vật đang chọn, Ctrl+Z hoàn tác, Esc hủy thao tác đang làm.
  const G = globalThis.Game, ME = G.MapEdit, M = G.Map, Cam = G.Camera;
  if (typeof document === 'undefined') return;
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const HW = G.Const.TILE_W / 2, HH = G.Const.TILE_H / 2;
  const say = (t, c) => G.HUD && G.HUD.toast ? G.HUD.toast(t, c) : null;
  // ---- bảng nổi: kéo tiêu đề để dời, nút ▁ thu gọn; nhớ chỗ và trạng thái thu gọn trên máy này ----
  const UIK = 'vltk_med_ui', POS = (() => { try { return JSON.parse(localStorage.getItem(UIK) || '{}') || {}; } catch (e) { return {}; } })();
  const savePos = () => { try { localStorage.setItem(UIK, JSON.stringify(POS)); } catch (e) { /* bỏ qua */ } };
  let docking = null;
  function placeAt(p, x, y) { x = Math.max(0, Math.min(innerWidth - 80, x)); y = Math.max(0, Math.min(innerHeight - 28, y)); Object.assign(p.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto', transform: 'none' }); }
  function dock(p, key, h) {
    h = h || p.querySelector('.mt'); h.classList.add('dhd'); const st = POS[key] || {}; if (st.x != null) placeAt(p, st.x, st.y);
    const mn = el('button', 'dmin', h, '▁'); mn.title = 'Thu gọn / mở rộng bảng';
    const setMin = v => { p.classList.toggle('dmini', v); mn.textContent = v ? '▢' : '▁'; POS[key] = Object.assign(POS[key] || {}, { min: v }); savePos(); };
    if (st.min) setMin(true);
    mn.onmousedown = e => e.stopPropagation(); mn.onclick = e => { e.stopPropagation(); setMin(!p.classList.contains('dmini')); };
    h.addEventListener('mousedown', e => { if (e.button !== 0 || e.target.closest('button,input,select')) return; const r = p.getBoundingClientRect(); docking = { p, key, dx: e.clientX - r.left, dy: e.clientY - r.top }; e.preventDefault(); });
  }
  window.addEventListener('mousemove', e => { if (docking && docking.p.isConnected) placeAt(docking.p, e.clientX - docking.dx, e.clientY - docking.dy); });
  window.addEventListener('mouseup', () => { if (!docking) return; const { p, key } = docking; docking = null; if (!p.isConnected) return; const r = p.getBoundingClientRect(); POS[key] = Object.assign(POS[key] || {}, { x: r.left, y: r.top }); savePos(); });
  const S = { sel: null, hover: null, mode: null, drag: null, ghost: null, copy: { shape: 'ngang', n: 5, gap: 1, r: 4, r2: 2, k: 3, k2: 2, rows: 1, rowDir: '+doc', rowGap: 1, fill: false, both: false, sides: 6 }, plan: null };
  let bar = null, menu = null, cpanel = null, pal = null, canvas = null, lastMap = null;
  S.multi = new Set(); S.rect = null; S.flash = null;   // multi: các vật chọn cùng lúc (Ctrl+nhấp, Ctrl+kéo khung); flash: nháy chỗ của một loại trong bảng thống kê
  S.clip = null; S.gsel = null;   // nền: vùng đã chép, khung đang kéo để chép
  S.brush = null; S.paint = null;   // brush: { kind, flip } đang cầm từ kho tài nguyên; paint: đang giữ chuột vẽ liền
  const cur = () => M.current;
  const get = id => cur() && ME.get(cur(), id);
  const mouse = { x: 0, y: 0 };
  const zoom = () => ME.view ? ME.view.z : 1;
  const local = ev => { const r = canvas.getBoundingClientRect(), z = zoom(); return { x: (ev.clientX - r.left) / z, y: (ev.clientY - r.top) / z }; };   // tọa độ theo khung nhìn đã thu phóng (Cam.w = rộng màn / z)
  const mobs = () => (cur() && cur().edMobs) || [];
  const isMob = o => !!(o && o.mob);

  // ---- chọn vật dưới chuột: vật đứng trước (sâu hơn) được ưu tiên; bỏ qua phần trong suốt của ảnh nếu đọc được điểm ảnh ----
  const alphaCv = {};
  function opaque(o, b, sx, sy) {
    const img = M.sceneryImage && M.sceneryImage(o); if (!img || !img.complete || !img.naturalWidth) return true;
    try {
      let c = alphaCv[o.kind]; if (!c) { c = alphaCv[o.kind] = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); }
      if (b.inner) { const a = -b.rot * Math.PI / 180, dx = sx - b.cx, dy = sy - b.by; sx = b.cx + dx * Math.cos(a) - dy * Math.sin(a); sy = b.by + dx * Math.sin(a) + dy * Math.cos(a); b = b.inner; if (sx < b.x || sx > b.x + b.w || sy < b.y || sy > b.y + b.h) return false; }   // vật đã xoay: xoay ngược điểm chuột về ảnh gốc
      let u = (sx - b.x) / b.w; if (o.flip) u = 1 - u;
      return c.getContext('2d').getImageData(Math.floor(u * c.width), Math.floor((sy - b.y) / b.h * c.height), 1, 1).data[3] > 30;
    } catch (e) { return true; }   // mở bằng file:// thì không đọc được điểm ảnh: dùng khung chữ nhật
  }
  function pickMob(sx, sy) {   // quái đã đặt: dấu tròn ở chân, tên phía trên
    const k = 1 / Math.min(1, zoom()); let best = null, bd = Infinity;
    for (const e of mobs()) { const c = M.toScreen(e.x, e.y, Cam), dx = Math.abs(sx - c.x), dy = sy - c.y; if (dx <= 20 * k && dy >= -46 * k && dy <= 12 * k) { const d = dx + Math.abs(dy + 16 * k); if (d < bd) { bd = d; best = e; } } }
    return best;
  }
  function pick(sx, sy) {
    const m = cur(); if (!m || !m.scenery) return null;
    const mob = pickMob(sx, sy); if (mob) return mob;
    const list = (M.visibleScenery ? M.visibleScenery(Cam) : m.scenery).sort((a, b) => M.sceneDepth(b) - M.sceneDepth(a));
    let box = null;
    for (const o of list) { const b = M.sceneryBox(o, Cam); if (!b || sx < b.x || sx > b.x + b.w || sy < b.y || sy > b.y + b.h) continue; if (opaque(o, b, sx, sy)) return o; box = box || o; }
    return box;
  }
  const size = o => o.prop ? Math.max(1, o.fp || 0) : 1;
  const anchorAt = (o, sx, sy) => { const t = M.toTile(sx, sy, Cam), k = Math.floor((size(o) - 1) / 2); return { x: t.x - k, y: t.y - k }; };

  // ---- vẽ lên bản đồ: ô nền chiếm (xanh = đặt được, đỏ = không), vật mờ xem trước ----
  function diamond(g, x, y, fill, stroke) {
    const c = M.toScreen(x, y, Cam); g.beginPath(); g.moveTo(c.x, c.y - HH); g.lineTo(c.x + HW, c.y); g.lineTo(c.x, c.y + HH); g.lineTo(c.x - HW, c.y); g.closePath();
    g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke();
  }
  // vi ô (¼ ô mỗi chiều, 16×8 px): chỗ vật chặn thật sự
  function microDia(g, I, J, fill, stroke) {
    const c = M.toScreen((I + 0.5) / 4 - 0.5, (J + 0.5) / 4 - 0.5, Cam), w = HW / 4, h = HH / 4; g.beginPath(); g.moveTo(c.x, c.y - h); g.lineTo(c.x + w, c.y); g.lineTo(c.x, c.y + h); g.lineTo(c.x - w, c.y); g.closePath();
    g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 0.7; g.stroke();
  }
  // ô vật chiếm: vật chặn đường vẽ bằng vi ô nó chặn; vật không chặn (bụi, cỏ) vẽ ô lớn mờ
  function footprint(g, o, fill, stroke) { const mc = ME.micro(o); if (mc.length) for (const [i, j] of mc) microDia(g, i, j, fill, stroke); else for (const [i, j] of ME.cells(o)) diamond(g, i, j, fill.replace(/[\d.]+\)$/, '.08)'), stroke.replace(/[\d.]+\)$/, '.35)')); }
  function cellsAt(g, o, x, y, ok) { footprint(g, Object.assign({}, o, { x, y }), ok ? 'rgba(90,220,120,.35)' : 'rgba(255,70,60,.4)', ok ? 'rgba(120,255,150,.9)' : 'rgba(255,90,80,.95)'); }
  // nút "Ô chặn": tô đỏ mọi vi ô không đi được trong khung nhìn (vật: theo mặt đáy; đá, nước, tường: cả ô)
  function drawBlocked(g, m) {
    const c = [M.toTile(0, 0, Cam), M.toTile(Cam.w, 0, Cam), M.toTile(0, Cam.h, Cam), M.toTile(Cam.w, Cam.h, Cam)];
    const x0 = Math.max(0, Math.min(...c.map(t => t.x)) - 1), x1 = Math.min(m.w - 1, Math.max(...c.map(t => t.x)) + 1), y0 = Math.max(0, Math.min(...c.map(t => t.y)) - 1), y1 = Math.min(m.h - 1, Math.max(...c.map(t => t.y)) + 1);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 60000) return;   // thu nhỏ quá: bỏ qua cho nhẹ
    const F = 'rgba(255,40,40,.32)', K = 'rgba(255,60,60,.9)';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = y * m.w + x;
      if (m.subMask && m.subMask.has(k)) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (!M.microFree(x * 4 + i, y * 4 + j)) microDia(g, x * 4 + i, y * 4 + j, F, K); }
      else if (!M.isWalkable(x, y)) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) microDia(g, x * 4 + i, y * 4 + j, F, K); }
  }
  // dấu quái trên bản đồ lúc chỉnh sửa: vòng bãi (bán kính), chấm chân, tên theo màu bậc; thu nhỏ bản đồ thì dấu giữ cỡ trên màn hình
  function mobMark(g, e, alpha, ring) {
    const K = G.MobTier ? G.MobTier.TIERS[e.tier] : null, col = K ? K.color : '#fff', c = M.toScreen(e.x, e.y, Cam), k = 1 / Math.min(1, zoom());
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha;
    if (e.r > 0) { g.beginPath(); g.ellipse(c.x, c.y, (e.r + 0.5) * HW * 2, (e.r + 0.5) * HH * 2, 0, 0, 7); g.fillStyle = e.tier === 'thuong' ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.1)'; g.fill(); g.setLineDash([6 * k, 5 * k]); g.lineWidth = 1.5 * k; g.strokeStyle = col; g.stroke(); g.setLineDash([]); }
    g.beginPath(); g.ellipse(c.x, c.y, 12 * k, 6 * k, 0, 0, 7); g.fillStyle = col; g.globalAlpha *= 0.55; g.fill(); g.globalAlpha = alpha == null ? 1 : alpha;
    g.lineWidth = (ring ? 3 : 1.5) * k; g.strokeStyle = ring || 'rgba(0,0,0,.8)'; g.stroke();
    g.font = `bold ${Math.round(12 * k)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineWidth = 3 * k; g.strokeStyle = 'rgba(0,0,0,.9)';
    const t = G.MobTier ? G.MobTier.nameOf(e.mob, e.tier) + (e.tier === 'thuong' && e.n > 1 ? ' ×' + e.n : '') : e.mob; g.strokeText(t, c.x, c.y - 10 * k); g.fillStyle = col; g.fillText(t, c.x, c.y - 10 * k);
    g.restore();
  }
  function ghost(g, o, x, y, ok) {
    if (isMob(o)) { mobMark(g, Object.assign({}, o, { x, y }), 0.6, ok ? null : '#ff5a4a'); return; }
    g.save(); g.globalAlpha = 0.55; M.drawScenery(g, Object.assign({}, o, { x, y }), Cam); g.restore();
    if (!ok) { const b = M.sceneryBox(Object.assign({}, o, { x, y }), Cam); if (b) { g.save(); g.strokeStyle = 'rgba(255,80,70,.9)'; g.setLineDash([5, 4]); g.lineWidth = 2; g.strokeRect(b.x, b.y, b.w, b.h); g.restore(); } }
  }
  function outline(g, o, color) { if (isMob(o)) { mobMark(g, o, 1, color); return; } const b = M.sceneryBox(o, Cam); if (!b) return; g.save(); g.strokeStyle = color; g.lineWidth = 2; g.shadowColor = color; g.shadowBlur = 8; g.strokeRect(b.x, b.y, b.w, b.h); g.restore(); }
  ME.draw = function (g) {
    const m = cur(); if (!m) return;
    if (m !== lastMap) { lastMap = m; ME.view = null; S.sel = null; if (S.mode !== 'place') S.mode = null; closeMenu(); closeCopy(); if (pal) fillPal(); updateBar(); }
    if (POS.blk) drawBlocked(g, m);
    drawCenter(g, m);
    for (const e of mobs()) mobMark(g, e, 0.95);
    drawMulti(g, m);
    if (S.mode === 'gcopy') { if (S.gsel) gSel(g, m, S.gsel); else { const t = M.toTile(mouse.x, mouse.y, Cam); gRect(g, t.x, t.y, t.x, t.y, '#5ad0ff'); } return; }
    if (S.mode === 'gpaste' && S.clip) { const p = pasteAt(mouse.x, mouse.y); gGhost(g, m, S.clip, p.x, p.y); return; }
    if (S.mode === 'place' && S.brush && S.brush.gnd) { const t = M.toTile(mouse.x, mouse.y, Cam), cl = ME.brushCells(t.x, t.y, PF.bs).map(([x, y]) => [x, y, S.brush.mat]); gCells(g, m, cl); return; }
    if (S.mode === 'place' && S.brush) { const t0 = ME.template(S.brush.kind); if (t0) { const o = brushObj(t0), t = anchorAt(o, mouse.x, mouse.y), ok = ME.canPlace(m, o, t.x, t.y).ok; cellsAt(g, o, t.x, t.y, ok); ghost(g, o, t.x, t.y, ok); } return; }
    if (S.hover && S.hover !== S.sel && !S.mode) outline(g, S.hover, 'rgba(255,240,170,.7)');
    if (S.mode === 'sizer') { if (S.hover && S.hover.prop) { outline(g, S.hover, '#7be07b'); const b = M.sceneryBox(S.hover, Cam); if (b) { g.save(); g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000'; g.fillStyle = '#7be07b'; const t = `${Math.round((S.hover.s || 1) * 100)}% → ${pct()}`; g.strokeText(t, b.x + b.w / 2, b.y - 4); g.fillText(t, b.x + b.w / 2, b.y - 4); g.restore(); } } return; }
    const o = S.sel && get(S.sel); if (!o) return;
    if (S.mode === 'move' || (S.drag && S.drag.moving)) {
      const t = S.drag && S.drag.moving ? { x: S.drag.tx, y: S.drag.ty } : anchorAt(o, mouse.x, mouse.y), ok = ME.canPlace(m, o, t.x, t.y, o.eid).ok;
      cellsAt(g, o, t.x, t.y, ok); ghost(g, o, t.x, t.y, ok); S.ghost = t; return;
    }
    outline(g, o, '#ffd24a'); footprint(g, o, 'rgba(255,210,74,.3)', 'rgba(255,210,74,.9)');
    if (S.mode === 'copy' && S.plan) { for (const p of S.plan) cellsAt(g, o, p.x, p.y, p.ok); for (const p of S.plan) ghost(g, o, p.x, p.y, p.ok); }   // vẽ ô nền trước, bóng vật sau, từ xa tới gần
  };

  // ---- nền: dấu tâm bản đồ, ô nền xem trước (cọ, bóng dán), khung chép ----
  function drawCenter(g, m) {
    const c = ME.center(m), p = M.toScreen(c.x, c.y, Cam), k = 1 / Math.min(1, zoom()), col = c.kind === 'thoi' ? '#ffd24a' : '#7fe0ff';
    g.save(); g.globalAlpha = 0.35; g.setLineDash([8 * k, 6 * k]); g.lineWidth = 1.2 * k; g.strokeStyle = col;   // hai trục hình thoi đi qua tâm
    const a = M.toScreen(c.x, -0.5, Cam), b = M.toScreen(c.x, m.h - 0.5, Cam), d = M.toScreen(-0.5, c.y, Cam), e = M.toScreen(m.w - 0.5, c.y, Cam);
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.moveTo(d.x, d.y); g.lineTo(e.x, e.y); g.stroke(); g.restore();
    g.save(); g.lineWidth = 2.5 * k; g.strokeStyle = 'rgba(0,0,0,.85)'; g.fillStyle = col;
    g.beginPath(); g.ellipse(p.x, p.y, 15 * k, 7.5 * k, 0, 0, 7); g.stroke(); g.lineWidth = 1.5 * k; g.strokeStyle = col; g.stroke();
    g.beginPath(); g.moveTo(p.x - 22 * k, p.y); g.lineTo(p.x + 22 * k, p.y); g.moveTo(p.x, p.y - 11 * k); g.lineTo(p.x, p.y + 11 * k); g.stroke();
    g.beginPath(); g.arc(p.x, p.y, 3 * k, 0, 7); g.fill();
    const t = (c.kind === 'thoi' ? 'Tâm hình thoi' : 'Tâm chung (tự tìm)') + ` · ${Math.round(c.x * 10) / 10}, ${Math.round(c.y * 10) / 10}`;
    g.font = `bold ${Math.round(12 * k)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineWidth = 3 * k; g.strokeStyle = 'rgba(0,0,0,.9)'; g.strokeText(t, p.x, p.y + 12 * k); g.fillText(t, p.x, p.y + 12 * k); g.restore();
  }
  function gCells(g, m, cells, alpha, nobox) {   // ô nền mới vẽ mờ lên chỗ sẽ tô / dán; viền trắng
    const th = m.theme || 'grass'; g.save(); g.globalAlpha = alpha || 0.8;
    for (const [x, y, v] of cells) { if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; const c = M.toScreen(x, y, Cam), im = M.groundTile && M.groundTile(th, v);
      if (im) g.drawImage(im, c.x - HW, c.y - HH, 2 * HW, 2 * HH); else { g.beginPath(); g.moveTo(c.x, c.y - HH); g.lineTo(c.x + HW, c.y); g.lineTo(c.x, c.y + HH); g.lineTo(c.x - HW, c.y); g.closePath(); g.fillStyle = '#0b0d0a'; g.fill(); } }
    g.restore(); if (cells.length && !nobox) { const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]); gRect(g, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), '#fff'); }
  }
  function gRect(g, x0, y0, x1, y1, col) {   // khung ô (x0..x1, y0..y1): hình thoi trên màn hình
    const A = M.toScreen(x0 - 0.5, y0 - 0.5, Cam), B = M.toScreen(x1 + 0.5, y0 - 0.5, Cam), C = M.toScreen(x1 + 0.5, y1 + 0.5, Cam), D = M.toScreen(x0 - 0.5, y1 + 0.5, Cam), k = 1 / Math.min(1, zoom());
    g.save(); g.beginPath(); g.moveTo(A.x, A.y - HH); g.lineTo(B.x, B.y - HH); g.lineTo(C.x, C.y - HH); g.lineTo(D.x, D.y - HH); g.closePath(); g.fillStyle = col === '#fff' ? 'rgba(255,255,255,.06)' : 'rgba(90,208,255,.15)'; g.fill();
    g.setLineDash([6 * k, 4 * k]); g.lineWidth = 1.8 * k; g.strokeStyle = col; g.stroke(); g.restore();
    if (col !== '#fff') { g.save(); g.font = `bold ${Math.round(12 * k)}px sans-serif`; g.textAlign = 'center'; g.lineWidth = 3 * k; g.strokeStyle = '#000'; g.fillStyle = col; const t = `${x1 - x0 + 1} × ${y1 - y0 + 1} ô`; g.strokeText(t, C.x, C.y + 4 * k); g.fillText(t, C.x, C.y + 4 * k); g.restore(); }
  }
  function selCells(m, r) {   // ô có tâm nằm trong khung kéo trên màn hình
    const x0 = Math.min(r.x0, r.x1), x1 = Math.max(r.x0, r.x1), y0 = Math.min(r.y0, r.y1), y1 = Math.max(r.y0, r.y1), c = [M.toTile(x0, y0, Cam), M.toTile(x1, y0, Cam), M.toTile(x0, y1, Cam), M.toTile(x1, y1, Cam)], out = [];
    const tx0 = Math.max(0, Math.min(...c.map(t => t.x)) - 1), tx1 = Math.min(m.w - 1, Math.max(...c.map(t => t.x)) + 1), ty0 = Math.max(0, Math.min(...c.map(t => t.y)) - 1), ty1 = Math.min(m.h - 1, Math.max(...c.map(t => t.y)) + 1);
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) { const p = M.toScreen(x, y, Cam); if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) out.push([x, y]); }
    return out;
  }
  function gSel(g, m, r) {
    const k = 1 / Math.min(1, zoom()), cells = selCells(m, r), x0 = Math.min(r.x0, r.x1), y0 = Math.min(r.y0, r.y1), w = Math.abs(r.x1 - r.x0), h = Math.abs(r.y1 - r.y0);
    if (cells.length < 6000) for (const [x, y] of cells) diamond(g, x, y, 'rgba(90,208,255,.16)', 'rgba(90,208,255,.35)');
    g.save(); g.setLineDash([6 * k, 4 * k]); g.lineWidth = 1.8 * k; g.strokeStyle = '#5ad0ff'; g.strokeRect(x0, y0, w, h);
    g.font = `bold ${Math.round(12 * k)}px sans-serif`; g.textAlign = 'right'; g.textBaseline = 'top'; g.lineWidth = 3 * k; g.strokeStyle = '#000'; g.fillStyle = '#5ad0ff'; const t = cells.length + ' ô nền'; g.setLineDash([]); g.strokeText(t, x0 + w, y0 + h + 4 * k); g.fillText(t, x0 + w, y0 + h + 4 * k); g.restore();
  }
  const pasteAt = (sx, sy) => { const t = M.toTile(sx, sy, Cam); return { x: t.x - Math.floor((S.clip.w - 1) / 2), y: t.y - Math.floor((S.clip.h - 1) / 2) }; };
  function gGhost(g, m, clip, x, y) { const cells = []; for (let j = 0; j < clip.h; j++) for (let i = 0; i < clip.w; i++) { const v = clip.mats[j * clip.w + i]; if (v >= 0) cells.push([x + i, y + j, v]); } gCells(g, m, cells, 0.75, true); }
  function startGCopy() { stopBrush(); closeCopy(); S.sel = null; S.multi.clear(); S.mode = 'gcopy'; S.gsel = null; syncPal(); updateBar(); say('Kéo chuột trái trên bản đồ để khoanh vùng nền cần chép.', '#7be07b'); }
  function stopGround() { S.mode = null; S.gsel = null; syncPal(); updateBar(); }
  const brushObj = t0 => { const o = Object.assign(t0, { flip: S.brush.flip, rot: S.brush.rot || 0 }); return o.prop && S.brush.s && S.brush.s !== 1 ? ME.scaled(o, S.brush.s) : o; };
  // ---- chuột ----
  ME.mouseDown = function (ev) {
    if (!canvas) canvas = document.getElementById('game');
    closeMenu(); const q = local(ev); mouse.x = q.x; mouse.y = q.y; const m = cur(); if (!m) return;
    if (ev.button === 1 || (ev.button === 0 && space)) { const v = ME.view || (ME.view = { z: 1, x: Cam.x, y: Cam.y }); pan = { sx: ev.clientX, sy: ev.clientY, x: v.x, y: v.y }; ev.preventDefault(); return; }   // dời khung nhìn
    if (ev.button !== 0) return;
    if (S.mode === 'move') { const o = get(S.sel), t = anchorAt(o, q.x, q.y), r = ME.move(m, o.eid, t.x, t.y); if (r.ok) { S.mode = null; say('Đã dời vật.', '#7be07b'); updateBar(); } else say('Không đặt được: chỗ đó đã có vật hoặc là núi, nước, NPC, cổng.', '#ff6a5a'); return; }
    if (S.mode === 'copy') return;
    if (S.mode === 'sizer') { S.rect = { x0: q.x, y0: q.y, x1: q.x, y1: q.y, sizer: true }; return; }
    if (S.mode === 'gcopy') { S.gsel = { x0: q.x, y0: q.y, x1: q.x, y1: q.y }; return; }
    if (S.mode === 'gpaste' && S.clip) { const p = pasteAt(q.x, q.y), r = ME.pasteGround(m, S.clip, p.x, p.y); say(r.changed ? `Đã dán nền: ${r.changed} ô đổi. Nhấp tiếp để dán nữa · Ctrl+Z hoàn tác · chuột phải / Esc: thôi.` : 'Chỗ này nền đã giống hệt, không đổi gì.', r.changed ? '#7be07b' : '#ffd24a'); updateBar(); return; }
    if (S.mode === 'place' && S.brush && S.brush.gnd && ev.altKey) { const t = M.toTile(q.x, q.y, Cam); if (t.x >= 0 && t.y >= 0 && t.x < m.w && t.y < m.h) { const v = ME.matOf(m, t.x, t.y); S.brush = { kind: 'gnd:' + v, gnd: true, mat: v }; syncPal(); say('Hút nền: ' + ME.matName(m.theme || 'grass', v), '#7be07b'); } return; }
    if (S.mode === 'place') { S.paint = { last: null, n: 0 }; paintAt(q.x, q.y); return; }
    if (ev.ctrlKey || ev.metaKey) { const o = pick(q.x, q.y); S.rect = { x0: q.x, y0: q.y, x1: q.x, y1: q.y, o: o ? o.eid : null }; return; }   // Ctrl+nhấp: thêm / bớt một vật; Ctrl+kéo: khung chọn
    if (S.multi.size) { S.multi.clear(); }
    const o = pick(q.x, q.y); if (rpanel && (!o || o.eid !== S.sel)) closeRot(); S.sel = o ? o.eid : null; updateBar();
    if (o) { const t = M.toTile(q.x, q.y, Cam); S.drag = { sx: q.x, sy: q.y, ox: t.x - o.x, oy: t.y - o.y, moving: false }; }
  };
  function onMove(ev) {
    if (!ME.on || !canvas) return;
    if (pan && ME.view) { const z = ME.view.z; ME.view.x = pan.x - (ev.clientX - pan.sx) / z; ME.view.y = pan.y - (ev.clientY - pan.sy) / z; return; }
    const q = local(ev); mouse.x = q.x; mouse.y = q.y;
    if (S.rect) { S.rect.x1 = q.x; S.rect.y1 = q.y; return; }
    if (S.mode === 'gcopy' && S.gsel) { S.gsel.x1 = q.x; S.gsel.y1 = q.y; return; }
    if (S.paint && S.mode === 'place') { paintAt(q.x, q.y); return; }
    if (S.drag) { if (!S.drag.moving && Math.hypot(q.x - S.drag.sx, q.y - S.drag.sy) > 6) S.drag.moving = true;
      if (S.drag.moving) { const t = M.toTile(q.x, q.y, Cam); S.drag.tx = t.x - S.drag.ox; S.drag.ty = t.y - S.drag.oy; } return; }
    if ((!S.mode || S.mode === 'sizer') && ev.target === canvas) S.hover = pick(q.x, q.y); else S.hover = null;
  }
  // đặt vật đang cầm tại chỗ chuột; giữ chuột kéo thì đặt liền theo nét (cả nét là một bước hoàn tác)
  function paintAt(sx, sy) {
    const m = cur(), p = S.paint, b = S.brush; if (!m || !p || !b) return;
    if (b.gnd) {   // cọ nền: tô ô vuông PF.bs × PF.bs quanh chuột; kéo nhanh thì nối các điểm để nét không đứt
      const t = M.toTile(sx, sy, Cam), a = p.lt || t, n = Math.max(Math.abs(t.x - a.x), Math.abs(t.y - a.y)), cells = []; if (p.lt && !n) return; p.lt = t;
      for (let i = n ? 1 : 0; i <= n; i++) { const f = n ? i / n : 0; cells.push(...ME.brushCells(Math.round(a.x + (t.x - a.x) * f), Math.round(a.y + (t.y - a.y) * f), PF.bs)); }
      const r = ME.paintGround(m, cells, b.mat, { join: p.n > 0 }); if (r.changed) { p.n++; updateBar(); } return;
    }
    const t0 = ME.template(b.kind); if (!t0) return;
    if (t0.mob && p.n > 0) return;   // quái: mỗi lần nhấp đặt một chỗ (một bãi / một boss)
    const t = anchorAt(t0.prop && b.s ? ME.scaled(t0, b.s) : t0, sx, sy), k = t.x + ',' + t.y; if (p.last === k) return; p.last = k;
    const r = ME.place(m, b.kind, t.x, t.y, { flip: b.flip, rot: b.rot, s: b.s, join: p.n > 0 && !t0.mob, n: PF.n, r: PF.r }); if (r.ok) { p.n++; updateBar(); } else if (!p.n && !p.warned) { p.warned = true; say(t0.mob ? 'Không đặt quái được: chỗ đó là núi, nước, chân nhà hoặc trong khu an toàn.' : 'Không đặt được: chỗ đó đã có vật hoặc là núi, nước, NPC, cổng.', '#ff6a5a'); }
  }
  function onUp() {
    if (pan) { pan = null; return; }
    if (S.paint) { S.paint = null; return; }
    if (S.rect) { rectSelect(); return; }
    if (S.mode === 'gcopy' && S.gsel) { const m = cur(), r = S.gsel; S.gsel = null; if (!m) return; const small = Math.abs(r.x1 - r.x0) < 6 && Math.abs(r.y1 - r.y0) < 6, t = M.toTile(r.x0, r.y0, Cam);
      const clip = ME.copyGroundCells(m, small ? [[t.x, t.y]] : selCells(m, r)); if (!clip) return say('Khung không có ô nền nào trong bản đồ.', '#ffd24a');
      const n = clip.mats.filter(v => v >= 0).length; S.clip = clip; S.mode = 'gpaste'; syncPal(); updateBar();
      say(`Đã chép ${n} ô nền${clip.w >= ME.CLIP_MAX || clip.h >= ME.CLIP_MAX ? ` (tối đa ${ME.CLIP_MAX} ô mỗi chiều)` : ''}. Nhấp lên bản đồ để dán: nền mới đè thay nền cũ.`, '#7be07b'); return; }
    const d = S.drag; S.drag = null; if (!d || !d.moving || !ME.on) return;
    const m = cur(), o = get(S.sel); if (!o) return;
    const r = ME.move(m, o.eid, d.tx, d.ty); if (r.ok) { say('Đã dời vật.', '#7be07b'); updateBar(); } else if (d.tx !== o.x || d.ty !== o.y) say('Không đặt được: chỗ đó đã có vật hoặc là núi, nước, NPC, cổng.', '#ff6a5a');
  }
  ME.context = function (ev) {
    if (!canvas) canvas = document.getElementById('game');
    closeMenu(); const q = local(ev);
    if (S.mode === 'move') { S.mode = null; return; }
    if (S.mode === 'place') { stopBrush(); return; }
    if (S.mode === 'gcopy' || S.mode === 'gpaste') { stopGround(); return; }
    if (S.mode === 'sizer') { startSizer(false); return; }
    if (S.mode === 'copy') return;
    const o = pick(q.x, q.y);
    if (S.multi.size && (!o || S.multi.has(o.eid))) { openMultiMenu(ev.clientX, ev.clientY); return; }
    if (!o) { S.sel = null; updateBar(); return; }
    S.sel = o.eid; updateBar(); openMenu(ev.clientX, ev.clientY, o);
  };
  ME.key = function (e) {
    if (e.code === 'Space' && document.activeElement === document.body) { space = true; if (canvas) canvas.style.cursor = 'grab'; e.preventDefault(); return true; }   // giữ Space + kéo: dời khung nhìn
    if (e.code === 'Digit0' && !e.ctrlKey && document.activeElement === document.body) { ME.view = null; updateBar(); return true; }
    if (e.key === 'Escape' && S.multi.size && !menu && !S.mode) { S.multi.clear(); updateBar(); return true; }
    if (e.key === 'Escape') { if (rpanel) { closeRot(); return true; } if (menu) closeMenu(); else if (S.mode === 'copy') closeCopy(); else if (S.mode === 'place') stopBrush(); else if (S.mode === 'gcopy' || S.mode === 'gpaste') return stopGround(), true; else if (S.mode === 'sizer') return startSizer(false), true; else if (S.mode) S.mode = null; else S.sel = null; updateBar(); return true; }
    if ((e.code === 'Minus' || e.code === 'Equal') && !e.ctrlKey && !e.metaKey && document.activeElement === document.body && S.brush && S.brush.gnd) { setBs(PF.bs + (e.code === 'Equal' ? 1 : -1)); return true; }
    if ((e.code === 'Minus' || e.code === 'Equal') && !e.ctrlKey && !e.metaKey && document.activeElement === document.body) { const d = (e.code === 'Equal' ? 1 : -1) * (e.shiftKey ? 0.5 : 0.1); if (S.brush) setSize(PF.s + d); else setMapSize(PF.ms + d); return true; }
    if ((e.code === 'KeyQ' || e.code === 'KeyE') && !e.ctrlKey && !e.metaKey && document.activeElement === document.body) { turn((e.code === 'KeyE' ? 1 : -1) * (e.shiftKey ? 15 : 1)); return true; }
    if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && document.activeElement === document.body) { if (S.mode === 'place' && S.brush) { S.brush.flip = !S.brush.flip; syncPal(); } else if (S.sel && !S.mode) doFlip(); return true; }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { doUndo(); e.preventDefault(); return true; }
    if ((e.code === 'BracketLeft' || e.code === 'BracketRight') && S.brush && S.brush.gnd && document.activeElement === document.body) { setBs(PF.bs + (e.code === 'BracketRight' ? 1 : -1)); return true; }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyC' && document.activeElement === document.body && (PF.g === 'n' || (S.brush && S.brush.gnd))) { startGCopy(); e.preventDefault(); return true; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && S.multi.size && !S.mode && document.activeElement === document.body) { delMulti(); e.preventDefault(); return true; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel && !S.mode && document.activeElement === document.body) { doDel(); e.preventDefault(); return true; }
    return false;
  };

  // ---- menu chuột phải ----
  // dữ liệu vật chỉ có mã không dấu: ghi nhóm (theo tag) kèm mã cho dễ nhận
  const GROUP = { b: 'Công trình', t: 'Cây cỏ', p: 'Đồ vật', f: 'Cảnh nước', w: 'Tường', g: 'Cổng' };
  const NAME = o => { if (isMob(o)) { const K = G.MobTier.TIERS[o.tier]; return K.label + ' · ' + G.MobTier.nameOf(o.mob, o.tier) + (o.tier === 'thuong' ? ` · ${o.n} con, bán kính ${o.r} ô` : ''); } const a = G.Data.Props && G.Data.Props[o.kind], grp = o.ground ? 'Mảng nền' : a ? GROUP[a.tag] || 'Vật' : 'Cảnh'; return grp + ' · ' + o.kind.replace(/^[a-z0-9]+_/, '').replace(/_/g, ' '); };
  function openMenu(x, y, o) {
    menu = el('div', 'medmenu frame', document.body); el('div', 'mt', menu, NAME(o));
    const item = (t, f) => { const b = el('button', 'mi', menu, t); b.onclick = () => { closeMenu(); f(); }; };
    item('🗑 Xóa', doDel); item('✥ Di chuyển', () => { S.mode = 'move'; updateBar(); }); item('⧉ Sao chép…', openCopy); if (!isMob(o)) { item('⇋ Lật ngang (F)', doFlip); item('⟳ Xoay… (Q / E)', openRot); } if (o.prop) { item(`⤢ Áp cỡ đã lưu: ${pct()}`, () => bulkScale([o.eid], 'vật')); item(`⤢ Cả loại này thành ${pct()}`, () => { const m = cur(); bulkScale(m.scenery.filter(x => x.kind === o.kind).map(x => x.eid), 'vật cùng loại'); }); } if (o.prop) item('⤢ To / nhỏ… (- / =)', () => { if (!spanel) openStats(); const i = spanel.querySelector('.ssz input.cn'); if (i) { i.focus(); i.select(); } });
    menu.style.left = Math.min(x, innerWidth - 170) + 'px'; menu.style.top = Math.min(y, innerHeight - 140) + 'px';
  }
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function doDel() { const m = cur(), o = get(S.sel); if (!o) return; ME.del(m, o.eid); S.sel = null; say('Đã xóa. Ctrl+Z để hoàn tác.', '#ffd24a'); updateBar(); }
  // xoay: vật đang cầm (kho tài nguyên) hoặc vật đang chọn; Q/E từng 1°, giữ Shift 15°
  function turn(d) {
    if ((S.mode === 'place' && S.brush && /^mob:/.test(S.brush.kind)) || isMob(get(S.sel))) return;
    if (S.mode === 'place' && S.brush) { const t=ME.template(S.brush.kind);if(!t||!t.ground)return say('Vật đứng phải dùng ảnh đúng hướng; không xoay ảnh 2D.', '#ffd24a'); S.brush.rot = ME.deg((S.brush.rot || 0) + d); syncPal(); return; }
    const m = cur(), o = get(S.sel); if (!o || S.mode) return; if(!ME.rotate(m, o.eid, (o.rot || 0) + d).ok)return say('Vật đứng phải dùng ảnh đúng hướng; không xoay ảnh 2D.', '#ffd24a'); syncRot(); updateBar();
  }
  let rpanel = null, space = false, pan = null;
  function syncRot() { if (!rpanel) return; const o = get(S.sel); if (!o) return closeRot(); const v = o.rot || 0; for (const i of rpanel.querySelectorAll('input')) if (document.activeElement !== i || i.type === 'range') i.value = v; }
  function closeRot() { if (rpanel) { rpanel.remove(); rpanel = null; } }
  function openRot() {
    closeRot(); const o = get(S.sel); if (!o) return; if(!o.ground)return say('Chỉ xoay họa tiết nền; vật đứng dùng ảnh đúng hướng.', '#ffd24a'); rpanel = el('div', 'medcopy medrot frame', document.body); el('div', 'mt', rpanel, 'Xoay: ' + NAME(o));
    const r = el('div', 'crow', rpanel), rg = el('input', '', r), nb = el('input', 'cn', r); rg.type = 'range'; nb.type = 'number';
    for (const i of [rg, nb]) { i.min = 0; i.max = 359; i.step = 1; i.value = o.rot || 0; }
    const set = v => { const m = cur(), x = get(S.sel); if (!x) return closeRot(); ME.rotate(m, x.eid, v); rg.value = nb.value = ME.deg(v); updateBar(); };
    rg.oninput = () => set(rg.value); nb.onchange = () => set(nb.value); nb.onkeydown = e => e.stopPropagation();
    const bt = el('div', 'crow cbtn', rpanel); for (const d of [-15, -1, 1, 15]) { const b = el('button', 'gbtn sm', bt, (d > 0 ? '+' : '') + d + '°'); b.onclick = () => set((get(S.sel) ? get(S.sel).rot || 0 : 0) + d); }
    const z = el('button', 'gbtn sm', bt, '0°'), x = el('button', 'gbtn sm', bt, 'Xong'); z.onclick = () => set(0); x.onclick = closeRot;
    el('div', 'note', rpanel, 'Xoay ảnh vật quanh chân đế. Ô nền chiếm không đổi. Q / E: xoay 1°, giữ Shift: 15°.');
  }
  function doFlip() { const m = cur(), o = get(S.sel); if (!o || isMob(o)) return; if(!ME.flip(m, o.eid).ok)say('Không lật được: mặt đế mới bị chiếm.', '#ff6a5a'); updateBar(); }
  function doUndo() { const m = cur(), meta = m && ME.lastIsMeta(m) && !(ME.lastIsGround(m) && m.props), old = m && ME.shiftOf(m); if (m && ME.undo(m)) { if (meta) afterMeta(old); S.multi.clear(); if (S.sel && !get(S.sel)) S.sel = null; if (S.mode === 'copy') replan(); say('Đã hoàn tác.', '#7be07b'); } else say('Không còn gì để hoàn tác.', '#ffd24a'); updateBar(); }

  // ---- bảng sao chép ----
  const ROWS = ['ngang', 'doc', 'cheo_phai', 'cheo_trai'];
  function replan() { const m = cur(), o = get(S.sel); S.plan = m && o ? ME.plan(m, o.eid, S.copy).sort((p, q) => p.x + p.y - q.x - q.y) : null; if (cpanel) cpanel.querySelector('.cinfo').textContent = S.plan ? `Đặt được ${S.plan.filter(p => p.ok).length} / ${S.plan.length} (ô đỏ: đã có vật, núi, nước, NPC hoặc cổng — sẽ bỏ qua)` : ''; }
  function openCopy() {
    closeCopy(); S.mode = 'copy'; const o = get(S.sel); if (!o) return;
    const c = S.copy;
    cpanel = el('div', 'medcopy frame', document.body); el('div', 'mt', cpanel, 'Sao chép: ' + NAME(o));
    const row = (label) => { const r = el('div', 'crow', cpanel); el('span', 'cl', r, label); return r; };
    const sel = el('select', '', row('Kiểu xếp')); for (const [k, t] of Object.entries(ME.SHAPES)) { const op = el('option', '', sel, t); op.value = k; } sel.value = c.shape;
    const shapeRow = row('Dạng'), fill = el('select', '', shapeRow); for (const [v, t] of [['0', 'Viền (đường bao)'], ['1', 'Khối đặc']]) { const op = el('option', '', fill, t); op.value = v; } fill.value = c.fill ? '1' : '0';
    const bothRow = row('Hướng'), both = el('select', '', bothRow); for (const [v, t] of [['0', 'Một phía'], ['1', 'Hai phía (vật ở giữa)']]) { const op = el('option', '', both, t); op.value = v; } both.value = c.both ? '1' : '0';
    const num = (label, key, min, max, step) => { const r = row(label), rg = el('input', '', r), nb = el('input', 'cn', r); rg.type = 'range'; nb.type = 'number'; for (const i of [rg, nb]) { i.min = min; i.max = max; i.step = step || 1; i.value = c[key]; }
      const set = v => { v = Math.max(min, Math.min(max, +v || min)); c[key] = v; rg.value = nb.value = v; replan(); }; rg.oninput = () => set(rg.value); nb.onchange = () => set(nb.value); return r; };
    const sidesRow = num('Số cạnh', 'sides', 3, 12);
    // đường bao: cách tâm bao nhiêu ô; khối đặc: bao nhiêu vật mỗi hướng (chữ nhật có hai chiều)
    const rRow = num('Cách tâm (ô)', 'r', 1, 60), r2Row = num('Cách tâm chiều rộng (ô)', 'r2', 1, 60), kRow = num('Số vật mỗi hướng', 'k', 1, 40), k2Row = num('Số vật chiều rộng', 'k2', 1, 40);
    num('Khoảng cách (ô trống)', 'gap', 0, 30); const nRow = num('Số lượng', 'n', 1, 200);
    const lab = (r, t) => { r.querySelector('.cl').textContent = t; };
    const rowsRow = num('Số hàng', 'rows', 1, 50), rdRow = row('Các hàng xếp về'), rd = el('select', '', rdRow); for (const [k, t] of Object.entries(ME.ROW_DIRS)) { const op = el('option', '', rd, t); op.value = k; } rd.value = c.rowDir;
    const rgRow = num('Cách giữa hàng (ô trống)', 'rowGap', 0, 30); rd.onchange = () => { c.rowDir = rd.value; replan(); };
    const PERP = { ngang: '+doc', doc: '+ngang', cheo_phai: '+cheo_trai', cheo_trai: '+cheo_phai' };
    el('div', 'cinfo', cpanel);
    const bt = el('div', 'crow cbtn', cpanel), ok = el('button', 'gbtn', bt, 'Đặt'), no = el('button', 'gbtn', bt, 'Hủy');
    const vis = () => { const isRow = ROWS.includes(c.shape); shapeRow.style.display = isRow ? 'none' : ''; bothRow.style.display = isRow ? '' : 'none'; sidesRow.style.display = c.shape === 'dagiac' ? '' : 'none'; const rect = c.shape === 'chunhat', line = !isRow && !c.fill, solid = !isRow && c.fill;
      const round = c.shape === 'tron'; rRow.style.display = line || (solid && round) ? '' : 'none'; r2Row.style.display = line && rect ? '' : 'none'; kRow.style.display = solid && !round ? '' : 'none'; k2Row.style.display = solid && rect ? '' : 'none'; nRow.style.display = isRow ? '' : 'none';
      lab(rRow, rect ? 'Cách tâm chiều dài (ô)' : round ? 'Bán kính (ô)' : 'Cách tâm (ô)'); lab(kRow, rect ? 'Số vật chiều dài' : 'Số vật mỗi hướng'); for (const r of [rowsRow, rdRow, rgRow]) r.style.display = isRow ? '' : 'none'; };
    sel.onchange = () => { c.shape = sel.value; if (PERP[c.shape] && c.rowDir.slice(1) === c.shape) { c.rowDir = PERP[c.shape]; rd.value = c.rowDir; } vis(); replan(); };   // hướng xếp hàng trùng hướng hàng: đổi sang hướng vuông góc
    fill.onchange = () => { c.fill = fill.value === '1'; vis(); replan(); }; both.onchange = () => { c.both = both.value === '1'; replan(); };
    ok.onclick = () => { const m = cur(), o2 = get(S.sel); if (!o2) return closeCopy(); const r = ME.copy(m, o2.eid, c); say(`Đã đặt ${r.placed} bản sao${r.skipped ? `, bỏ qua ${r.skipped} chỗ bị chiếm` : ''}. Ctrl+Z để hoàn tác.`, r.placed ? '#7be07b' : '#ffd24a'); closeCopy(); updateBar(); };
    no.onclick = closeCopy;
    let drag = null; const t = cpanel.querySelector('.mt'); t.style.cursor = 'move';
    t.onmousedown = e => { drag = { dx: e.clientX - cpanel.offsetLeft, dy: e.clientY - cpanel.offsetTop }; e.preventDefault(); };
    window.addEventListener('mousemove', e => { if (drag && cpanel) { cpanel.style.left = (e.clientX - drag.dx) + 'px'; cpanel.style.top = (e.clientY - drag.dy) + 'px'; } });
    window.addEventListener('mouseup', () => { drag = null; });
    vis(); replan(); updateBar();
  }
  function closeCopy() { if (cpanel) { cpanel.remove(); cpanel = null; } if (S.mode === 'copy') S.mode = null; S.plan = null; }

  // ---- kho tài nguyên: mọi vật có sẵn trong game, chọn một món rồi nhấp lên bản đồ để đặt ----
  const PF = { q: '', g: '', here: false, tier: '', band: '', n: 6, r: 4, s: ME.clampS(POS.s || 1), ms: ME.clampS(POS.ms || 1), ov: POS.ov !== false, bs: 3 };   // s: cỡ đã lưu (chọn cỡ trước, áp cho mọi vật sau); ov: đổi cỡ hàng loạt cho chồng nhau   // bs: cỡ cọ nền (ô)   // tier / band: lọc quái theo bậc và cấp; n / r: số con và bán kính bãi quái thường
  function stopBrush() { S.brush = null; S.paint = null; if (S.mode === 'place') S.mode = null; syncPal(); updateBar(); }
  function syncPal() {
    if (!pal) return; for (const c of pal.querySelectorAll('.pc')) c.classList.toggle('on', !!S.brush && c.dataset.k === S.brush.kind);
    const f = pal.querySelector('.pflip'); f.classList.toggle('on', !!(S.brush && S.brush.flip)); const st = pal.querySelector('.pst');
    const gm = PF.g === 'n' || (S.brush && S.brush.gnd) || S.mode === 'gcopy' || S.mode === 'gpaste'; for (const r of pal.querySelectorAll('.pgnd')) r.style.display = gm ? '' : 'none'; for (const r of pal.querySelectorAll('.prot')) r.style.display = gm ? 'none' : '';
    for (const i of pal.querySelectorAll('.pbs input')) if (document.activeElement !== i || i.type === 'range') i.value = PF.bs; const gc = pal.querySelector('.pgc'); if (gc) gc.classList.toggle('on', S.mode === 'gcopy' || S.mode === 'gpaste'); f.style.display = gm ? 'none' : '';
    st.textContent = S.brush && S.brush.gnd ? `Đang cầm nền: ${ME.matName((cur() && cur().theme) || 'grass', S.brush.mat)} · cọ ${PF.bs}×${PF.bs} ô · nhấp / kéo để tô (đè nền cũ) · Alt+nhấp: hút nền` : S.mode === 'gcopy' ? 'Kéo chuột trên bản đồ để khoanh vùng nền cần chép.' : S.mode === 'gpaste' && S.clip ? `Đang dán vùng nền ${S.clip.mats.filter(v => v >= 0).length} ô: nhấp để dán (đè nền cũ) · chuột phải / Esc: thôi.` : S.brush ? 'Đang cầm: ' + (ME.catalog().find(c => c.kind === S.brush.kind) || {}).name + (S.brush.flip ? ' (lật)' : '') + (S.brush.rot ? ` (xoay ${S.brush.rot}°)` : '') : 'Chọn một vật bên trên rồi nhấp lên bản đồ để đặt. Q / E: xoay.';
    const o = !S.brush && get(S.sel), rv = S.brush ? S.brush.rot || 0 : o ? o.rot || 0 : 0; for (const i of pal.querySelectorAll('.prot input')) if (document.activeElement !== i || i.type === 'range') i.value = rv;
    const sv = Math.round(PF.s * 100); for (const i of pal.querySelectorAll('.psz input')) if (document.activeElement !== i || i.type === 'range') i.value = sv;
    const oi = pal.querySelector('.psi'); if (oi) oi.textContent = 'chỉ cho vật đặt mới';
  }
  function fillPal() {
    if (!pal) return; const grid = pal.querySelector('.pgrid'); grid.textContent = '';
    const q = PF.q.trim().toLowerCase(), list = ME.catalog(cur()).filter(c => (!PF.g || c.group === PF.g) && (!PF.here || c.here) && (!q || (c.name + ' ' + c.kind).toLowerCase().includes(q))
      && (!c.mob || ((!PF.tier || c.tier === PF.tier) && (!PF.band || c.band === PF.band))));
    const TO = { thuong: 0, boss: 1, tg: 2 };
    list.sort((a, b) => (!!b.gnd - !!a.gnd) || (a.gnd && b.gnd ? a.mat - b.mat : 0) || (b.here - a.here) || (!!a.mob - !!b.mob) || (a.mob ? TO[a.tier] - TO[b.tier] || a.level - b.level : 0) || a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
    for (const r of pal.querySelectorAll('.pmob')) r.style.display = PF.g === 'm' ? '' : 'none';
    const thumbs = [];
    for (const c of list) {
      if (c.gnd) {   // nền: ô mẫu hình thoi theo khí hậu vùng
        const d = el('div', 'pc gnd' + (c.here ? ' here' : ''), grid); d.dataset.k = c.kind; d.title = `${c.name} — nền ô · ${c.mat === 3 || c.mat === 5 ? 'chặn đường' : 'đi được'} · tô đè thay nền cũ${c.here ? ' · có ở bản đồ này' : ''}`;
        const cv = el('canvas', '', d); cv.width = 128; cv.height = 64; if (M.groundSwatch) { M.groundSwatch(cv, c.theme, c.mat); setTimeout(() => cv.isConnected && M.groundSwatch(cv, c.theme, c.mat), 800); } el('span', '', d, c.name);
        d.onclick = () => { if (S.brush && S.brush.kind === c.kind) return stopBrush(); closeCopy(); S.sel = null; S.brush = { kind: c.kind, gnd: true, mat: c.mat }; S.mode = 'place'; syncPal(); updateBar(); };
        continue;
      }
      if (c.mob) {   // quái: hình nhân vật vẽ thẳng lên ô, tên màu theo bậc
        const d = el('div', 'pc mob' + (c.here ? ' here' : ''), grid); d.dataset.k = c.kind; d.title = `${c.tierLabel} · ${c.name} · hệ ${c.element}${c.tier === 'tg' ? ' · dùng chiêu ' + ((G.Data.Sects[G.Data.WorldBosses[c.mob].sect] || {}).name || '') : ''}`;
        const cv = el('canvas', '', d); cv.width = 132; cv.height = 104; thumbs.push([cv, c]); const sp = el('span', '', d, c.name); sp.style.color = c.color;
        if (c.tier !== 'thuong') el('b', 'pt', d, c.tier === 'tg' ? 'BOSS TG' : 'BOSS').style.color = c.color;
        d.onclick = () => { if (S.brush && S.brush.kind === c.kind) return stopBrush(); closeCopy(); S.sel = null; S.brush = { kind: c.kind, flip: false, rot: 0 }; S.mode = 'place'; syncPal(); updateBar(); };
        continue;
      }
      const d = el('div', 'pc' + (c.here ? ' here' : ''), grid); d.dataset.k = c.kind; d.title = `${c.name} — ${ME.GROUPS[c.group]} · nền ${c.fp ? c.fp + '×' + c.fp + ' ô (chặn đường)' : 'không chặn'}${c.here ? ' · có ở bản đồ này' : ''}`;
      const im = el('img', '', d); im.loading = 'lazy'; im.src = c.src; im.draggable = false; el('span', '', d, c.name);
      d.onclick = () => { if (S.brush && S.brush.kind === c.kind) return stopBrush(); closeCopy(); S.sel = null; S.brush = { kind: c.kind, flip: false, rot: 0, s: PF.s }; S.mode = 'place'; syncPal(); updateBar(); };
    }
    pal.querySelector('.pn').textContent = list.length + ' vật'; syncPal();
    drawThumbs(thumbs); if (thumbs.length) setTimeout(() => { if (pal && pal.isConnected) drawThumbs(thumbs); }, 1500);   // ảnh quái tải xong thì vẽ lại
  }
  // hình quái trong kho: dựng một con quái giả rồi vẽ bằng chính hàm vẽ của game
  function drawThumbs(list) {
    const R = G.Render, T = G.MobTier; if (!R || !T) return;
    for (const [cv, c] of list) {
      if (!cv.isConnected) continue; const def = T.def(c.mob, c.tier); if (!def) continue;
      if (G.AnimalSprites && G.AnimalSprites.load) try { G.AnimalSprites.load(c.mob); } catch (e) { /* bỏ qua */ }
      const e = new G.Entities.Monster(def, 0, 0); e.tier = c.tier; if (c.tier === 'tg') e.isWorldBoss = true; e.facing = Math.PI / 4;
      const k = (c.tier === 'tg' ? 0.9 : 1.15) / T.TIERS[c.tier].scale, g = cv.getContext('2d'), cw = cv.width / k, ch = cv.height / k;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0);
      try { R.drawEntity(g, e, { x: 0, y: HH - ch / 2 + 9 / k, w: cw, h: ch }, { noPlate: true }); } catch (err) { /* vẽ hỏng thì để trống */ }   // chân quái ở giữa, sát đáy ô
    }
  }
  function openPal() {
    if (pal) return; pal = el('div', 'medpal frame', document.body);
    const t = el('div', 'mt', pal, 'Kho tài nguyên'); el('span', 'pn', t);
    // QA assets are intentionally not members of the released catalog.
    // Open a separate in-engine test scene so current map edits remain untouched.
    const qaRow = el('div', 'prow', pal), qa = el('button', 'gbtn sm', qaRow, 'Tài nguyên mới: Thanh Long (kiểm duyệt)');
    qa.style.width = '100%'; qa.title = 'Xem và đặt thử 19 ảnh nguồn / 165 mảnh nền; không đổi bản đồ đang chỉnh';
    qa.onclick = () => window.open('thanh-long-asset-review.html?v=1', '_blank', 'noopener');

    const r1 = el('div', 'prow', pal), qi = el('input', '', r1); qi.placeholder = 'Tìm: nha, tre, den da, cay...'; qi.value = PF.q; qi.oninput = () => { PF.q = qi.value; fillPal(); };
    qi.onkeydown = e => e.stopPropagation();
    const gs = el('select', '', r1); for (const [k, v] of [['', 'Mọi nhóm']].concat(Object.entries(ME.GROUPS))) { const o = el('option', '', gs, v); o.value = k; } gs.value = PF.g; gs.onchange = () => { PF.g = gs.value; fillPal(); };
    const rm = el('div', 'prow pmob', pal), ts = el('select', '', rm), bs = el('select', '', rm);   // lọc quái: bậc, cấp; số con và bán kính bãi quái thường
    for (const [k, v] of [['', 'Mọi loại'], ['thuong', 'Quái thường'], ['boss', 'Boss'], ['tg', 'Boss thế giới']]) { const o = el('option', '', ts, v); o.value = k; } ts.value = PF.tier; ts.onchange = () => { PF.tier = ts.value; fillPal(); };
    for (const [k, v] of [['', 'Mọi cấp']].concat(G.MobTier ? G.MobTier.BANDS.map(b => [b, 'Cấp ' + b]) : [])) { const o = el('option', '', bs, v); o.value = k; } bs.value = PF.band; bs.onchange = () => { PF.band = bs.value; fillPal(); };
    const rn = el('div', 'prow pmob', pal); el('span', '', rn, 'Bãi quái thường: số con'); const ni = el('input', 'cn', rn); el('span', '', rn, 'bán kính'); const ri = el('input', 'cn', rn);
    for (const [i, key, lo, hi] of [[ni, 'n', 1, 40], [ri, 'r', 0, 20]]) { i.type = 'number'; i.min = lo; i.max = hi; i.value = PF[key]; i.onchange = () => { PF[key] = Math.max(lo, Math.min(hi, Math.floor(+i.value || lo))); i.value = PF[key]; }; i.onkeydown = e => e.stopPropagation(); }
    const r2 = el('label', 'prow ph', pal), cb = el('input', '', r2); cb.type = 'checkbox'; cb.checked = PF.here; el('span', '', r2, 'Chỉ vật có ở bản đồ này (hợp khí hậu vùng)'); cb.onchange = () => { PF.here = cb.checked; fillPal(); };
    el('div', 'pgrid', pal);
    const rb = el('div', 'prow pgnd pbs', pal); el('span', '', rb, 'Cỡ cọ'); const br = el('input', '', rb), bn = el('input', 'cn', rb); br.type = 'range'; bn.type = 'number';
    for (const i of [br, bn]) { i.min = 1; i.max = 25; i.step = 1; i.value = PF.bs; } br.title = bn.title = 'Cọ nền vuông N×N ô (phím [ ] hoặc - / =)'; br.oninput = () => setBs(br.value); bn.onchange = () => setBs(bn.value); bn.onkeydown = e => e.stopPropagation();
    const rg = el('div', 'prow pgnd', pal), gc = el('button', 'gbtn sm pgc', rg, '⧉ Chép vùng nền (Ctrl+C)'), gp = el('button', 'gbtn sm', rg, '⎘ Dán lại');
    gc.onclick = startGCopy; gp.onclick = () => { if (!S.clip) return say('Chưa chép vùng nền nào. Bấm "Chép vùng nền" rồi kéo khung trên bản đồ.', '#ffd24a'); stopBrush(); S.mode = 'gpaste'; syncPal(); updateBar(); };
    el('div', 'prow pgnd pnote', pal, 'Nền mới luôn đè thay nền cũ (cả khi dán). Nước và "Bỏ trống" chặn đường; tô nền khác lên thì đi lại được.');
    const r4 = el('div', 'prow prot', pal); el('span', '', r4, 'Xoay'); const pr = el('input', '', r4), pn = el('input', 'cn', r4); pr.type = 'range'; pn.type = 'number';
    for (const i of [pr, pn]) { i.min = 0; i.max = 359; i.step = 1; i.value = 0; }
    const setR = v => { v = ME.deg(v); if (S.brush) {const t=ME.template(S.brush.kind); if(!t||!t.ground){S.brush.rot=0;syncPal();return say('Chỉ xoay họa tiết nền.', '#ffd24a');} S.brush.rot=v;} else { const m = cur(), o = get(S.sel); if (o) { if(!ME.rotate(m, o.eid, v).ok)say('Chỉ xoay họa tiết nền.', '#ffd24a'); updateBar(); } } syncPal(); };
    pr.oninput = () => setR(pr.value); pn.onchange = () => setR(pn.value); pn.onkeydown = e => e.stopPropagation();
    const r5 = el('div', 'prow prot psz', pal); el('span', '', r5, 'Cỡ %'); const sr = el('input', '', r5), sn = el('input', 'cn', r5); sr.type = 'range'; sn.type = 'number';
    for (const i of [sr, sn]) { i.min = ME.SMIN * 100; i.max = ME.SMAX * 100; i.step = 5; i.value = 100; } sr.title = sn.title = `Cỡ vật đặt mới từ kho: ${ME.SMIN * 100}%–${ME.SMAX * 100}% (phím - / = khi đang cầm vật). Không đổi vật đã có trên bản đồ (đổi ở bảng Thống kê).`;
    sr.oninput = () => setSize(sr.value / 100); sn.onchange = () => setSize(sn.value / 100); sn.onkeydown = e => e.stopPropagation(); el('small', 'psi', r5);
    const r3 = el('div', 'prow', pal), fl = el('button', 'gbtn sm pflip', r3, '⇋ Lật ngang (F)'), st = el('button', 'gbtn sm', r3, '✋ Thôi cầm');
    fl.onclick = () => { if (S.brush) { S.brush.flip = !S.brush.flip; syncPal(); } else if (S.sel) doFlip(); }; st.onclick = stopBrush;
    el('div', 'pst', pal);
    dock(pal, 'pal'); fillPal();
  }
  // hai cỡ độc lập: PF.s = cỡ vật đặt mới từ Kho tài nguyên (không đụng vật đã có); PF.ms = cỡ áp cho vật đã nằm trên bản đồ (bảng Thống kê, chế độ nhấp áp cỡ, menu chuột phải)
  function setSize(v) { v = ME.clampS(v); PF.s = v; POS.s = v; savePos(); if (S.brush) S.brush.s = v; syncPal(); updateBar(); }
  function setMapSize(v) {
    v = ME.clampS(v); PF.ms = v; POS.ms = v; savePos(); syncStatsBtn();
    const m = cur(), o = S.mode ? null : get(S.sel);
    if (m && o && o.prop) { const r = ME.scale(m, o.eid, v); if (!r.ok) say('Không đủ chỗ: to ra sẽ đè lên vật, NPC, cổng hoặc núi bên cạnh.', '#ff6a5a'); }
    else if (m && S.multi.size && !S.mode) bulkScale([...S.multi], 'vật đã chọn');
    syncPal(); updateBar(); syncStatsBtn();
  }
  const pct = () => Math.round(PF.ms * 100) + '%';
  function bulkScale(ids, label) {
    const m = cur(); if (!m) return; const r = ME.scaleMany(m, ids, PF.ms, { overlap: PF.ov });
    say(r.scaled ? `Đã đổi ${r.scaled} ${label} thành cỡ ${pct()}${r.skipped ? ` · bỏ qua ${r.skipped} chỗ không đủ chỗ` : ''}. Ctrl+Z để hoàn tác.` : r.skipped ? `Không đổi được: ${r.skipped} chỗ không đủ chỗ (bật "Cho chồng nhau" hoặc chọn cỡ nhỏ hơn).` : `Đã đúng cỡ ${pct()} rồi (quái và cảnh kiểu cũ không đổi cỡ).`, r.scaled ? '#7be07b' : '#ffd24a');
    syncPal(); updateBar(); syncStatsBtn(); return r;
  }
  function startSizer(on) { if (on) { stopBrush(); closeCopy(); S.sel = null; S.mode = 'sizer'; if (!spanel) openStats(); say(`Nhấp vào vật để đổi cỡ thành ${pct()} · kéo khung để đổi cả cụm.`, '#7be07b'); } else if (S.mode === 'sizer') S.mode = null; syncPal(); updateBar(); syncStatsBtn(); }
  function setBs(v) { PF.bs = Math.max(1, Math.min(25, Math.round(+v || 1))); syncPal(); }
  function closePal() { if (pal) { pal.remove(); pal = null; } S.brush = null; S.paint = null; if (S.mode === 'place') S.mode = null; }
  function togglePal() { if (pal) closePal(); else openPal(); updateBar(); }

  // ---- chọn nhiều vật: Ctrl+nhấp, Ctrl+kéo khung; xóa cả nhóm là một bước hoàn tác ----
  function rectSelect() {
    const r = S.rect, m = cur(); S.rect = null; if (!m) return; const x0 = Math.min(r.x0, r.x1), x1 = Math.max(r.x0, r.x1), y0 = Math.min(r.y0, r.y1), y1 = Math.max(r.y0, r.y1);
    if (r.sizer) {   // chế độ áp cỡ: nhấp một vật hoặc kéo khung cả cụm
      if (x1 - x0 < 6 && y1 - y0 < 6) { const o = pick(r.x0, r.y0); if (!o) return; if (!o.prop) return say(isMob(o) ? 'Quái không đổi cỡ ở đây (cỡ theo bậc quái).' : 'Loại cảnh cũ này không đổi cỡ được.', '#ffd24a'); bulkScale([o.eid], o.kind.replace(/^[a-z0-9]+_/, '').replace(/_/g, ' ')); return; }
      const ids = m.scenery.filter(o => { if (!o.prop) return false; const b = M.sceneryBox(o, Cam), cx = b ? b.x + b.w / 2 : 0, cy = b ? b.y + b.h * 0.7 : 0; return b && cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1; }).map(o => o.eid);   // giữa hình vật nằm trong khung
      if (!ids.length) return say('Không có vật nào trong khung.', '#ffd24a'); bulkScale(ids, 'vật trong khung'); return;
    }
    if (x1 - x0 < 6 && y1 - y0 < 6) { if (r.o) { if (S.multi.has(r.o)) S.multi.delete(r.o); else S.multi.add(r.o); S.sel = null; } updateBar(); return; }
    let n = 0; for (const o of (m.scenery || []).concat(mobs())) { const c = M.toScreen(o.x, o.y, Cam); if (c.x >= x0 && c.x <= x1 && c.y >= y0 && c.y <= y1 && !S.multi.has(o.eid)) { S.multi.add(o.eid); n++; } }
    S.sel = null; say(n ? `Chọn thêm ${n} vật (đang chọn ${S.multi.size}).` : 'Không có vật nào trong khung.', n ? '#7be07b' : '#ffd24a'); updateBar();
  }
  function delMulti() {
    const m = cur(); if (!m || !S.multi.size) return; const r = ME.delMany(m, [...S.multi]); S.multi.clear(); S.sel = null;
    say(r.removed ? `Đã xóa ${r.removed} vật. Ctrl+Z để hoàn tác.` : 'Không còn vật nào để xóa.', '#ffd24a'); updateBar();
  }
  function openMultiMenu(x, y) {
    menu = el('div', 'medmenu frame', document.body); el('div', 'mt', menu, `Đang chọn ${S.multi.size} vật`);
    const item = (t, f) => { const b = el('button', 'mi', menu, t); b.onclick = () => { closeMenu(); f(); }; };
    item(`🗑 Xóa ${S.multi.size} vật đã chọn`, delMulti); item(`⤢ Đổi cỡ ${S.multi.size} vật thành ${pct()}`, () => bulkScale([...S.multi], 'vật đã chọn')); item('✕ Bỏ chọn', () => { S.multi.clear(); updateBar(); });
    menu.style.left = Math.min(x, innerWidth - 190) + 'px'; menu.style.top = Math.min(y, innerHeight - 100) + 'px';
  }
  function drawMulti(g, m) {
    if (S.multi.size) { let k = 0; for (const id of S.multi) { const o = ME.get(m, id); if (!o) { S.multi.delete(id); continue; } if (k++ < 600) outline(g, o, '#5ad0ff'); else for (const [i, j] of ME.cells(o)) diamond(g, i, j, 'rgba(90,208,255,.25)', 'rgba(90,208,255,.8)'); } }
    if (S.rect) { const r = S.rect; g.save(); g.setLineDash([6, 4]); g.lineWidth = 1.5 / Math.min(1, zoom()); g.strokeStyle = '#5ad0ff'; g.fillStyle = 'rgba(90,208,255,.12)'; g.fillRect(Math.min(r.x0, r.x1), Math.min(r.y0, r.y1), Math.abs(r.x1 - r.x0), Math.abs(r.y1 - r.y0)); g.strokeRect(Math.min(r.x0, r.x1), Math.min(r.y0, r.y1), Math.abs(r.x1 - r.x0), Math.abs(r.y1 - r.y0)); g.restore(); }
    const f = S.flash; if (!f) return; const t = performance.now(); if (t > f.until) { S.flash = null; return; }
    const a = 0.45 + 0.45 * Math.sin(t / 110), k = 1 / Math.min(1, zoom());   // nháy: vòng sáng giữ cỡ trên màn hình dù thu nhỏ bản đồ
    g.save(); g.globalAlpha = a; g.lineWidth = 3 * k; g.strokeStyle = '#ff5ad0';
    for (const p of f.pts) { const c = M.toScreen(p.x, p.y, Cam); g.beginPath(); g.ellipse(c.x, c.y, 16 * k, 8 * k, 0, 0, 7); g.stroke(); }
    g.restore(); let n = 0; for (const id of f.ids) { const o = ME.get(m, id); if (o && n++ < 300) outline(g, o, '#ff5ad0'); }
  }
  function afterMeta(old) { if (G.Main && G.Main.reloadForEdit) G.Main.reloadForEdit(old); S.sel = null; S.multi.clear(); updateBar(); }

  // ---- thống kê tài nguyên ----
  const GL = () => Object.assign({ nen: 'Mảng nền', spawn: 'Bãi quái có sẵn', x: 'Cảnh cũ' }, ME.GROUPS);
  const SF = { sort: 'count', q: '', checked: new Set() };
  let spanel = null, sQueued = false;
  function queueStats() { if (!spanel || sQueued) return; sQueued = true; requestAnimationFrame(() => { sQueued = false; fillStats(); }); }
  function flashKind(s) {
    const m = cur(); if (!m) return; const ids = new Set(s.ids), pts = [];
    for (const id of s.ids) { const o = ME.get(m, id); if (o) pts.push({ x: o.x, y: o.y }); }
    if (s.group === 'spawn') for (const sp of (G.Data.Maps[m.id] || m).monsterSpawns || []) if ('spawn:' + sp.monster === s.kind) pts.push({ x: sp.x, y: sp.y });
    if (!pts.length) return; S.flash = { ids, pts, until: performance.now() + 3500 };
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pts) { const wx = (p.x - p.y) * HW, wy = (p.x + p.y + 1) * HH; x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); y0 = Math.min(y0, wy); y1 = Math.max(y1, wy); }
    const vw = innerWidth, vh = innerHeight, zf = Math.min(1, vw * 0.8 / Math.max(1, x1 - x0), vh * 0.7 / Math.max(1, y1 - y0)), z = Math.max(ME.fitZoom(m, vw, vh), Math.min(zf, ME.view ? Math.max(ME.view.z, zf) : 1));
    ME.view = { z, x: (x0 + x1) / 2, y: (y0 + y1) / 2 }; say(`${s.name}: ${s.count} chỗ đang nháy trên bản đồ.`, '#ff9ad8'); updateBar();
  }
  function delKinds(list) {
    const m = cur(); if (!m || !list.length) return; const n = list.reduce((a, s) => a + s.count, 0), sp = list.some(s => s.group === 'spawn'), old = ME.shiftOf(m);
    const r = ME.delKinds(m, list.map(s => s.kind)); for (const s of list) SF.checked.delete(s.kind); if (sp) afterMeta(old);
    S.multi.clear(); S.sel = null; say(r.removed ? `Đã xóa ${r.removed} ${list.length === 1 ? list[0].name : 'vật / bãi quái'}. Ctrl+Z để hoàn tác.` : 'Không còn gì để xóa.', '#ffd24a'); updateBar(); return n;
  }
  function fillStats() {
    const m = cur(); if (!spanel || !m) return; const box = spanel.querySelector('.slist'), top = box.scrollTop; box.textContent = '';
    const gl = GL(), q = SF.q.trim().toLowerCase(), all = ME.stats(m), list = all.filter(s => !q || (s.name + ' ' + s.kind + ' ' + (gl[s.group] || '')).toLowerCase().includes(q));
    if (SF.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name)); else if (SF.sort === 'group') list.sort((a, b) => (gl[a.group] || '').localeCompare(gl[b.group] || '') || b.count - a.count);
    for (const k of [...SF.checked]) if (!all.some(s => s.kind === k)) SF.checked.delete(k);
    const total = all.reduce((a, s) => a + s.count, 0); spanel.querySelector('.pn').textContent = `${all.length} loại · ${total} vật / bãi`;
    const thumbs = [];
    for (const s of list) {
      const r = el('div', 'srow', box), cb = el('input', '', r); cb.type = 'checkbox'; cb.checked = SF.checked.has(s.kind); cb.onclick = e => { e.stopPropagation(); if (cb.checked) SF.checked.add(s.kind); else SF.checked.delete(s.kind); syncStatsBtn(); };
      const ic = el('div', 'sic', r);
      if (s.mob) { const cv = el('canvas', '', ic); cv.width = 132; cv.height = 104; thumbs.push([cv, { mob: s.mob, tier: s.tier }]); } else if (s.src) { const im = el('img', '', ic); im.loading = 'lazy'; im.src = s.src; im.draggable = false; }
      const nm = el('div', 'snm', r); const t = el('span', '', nm, s.name); if (s.mob && G.MobTier) t.style.color = G.MobTier.TIERS[s.tier].color; let szt = ''; if (s.ids.length && !s.mob && s.group !== 'spawn') { let lo = Infinity, hi = 0; for (const id of s.ids) { const o = ME.get(m, id); if (o && o.prop) { const v = o.s || 1; if (v < lo) lo = v; if (v > hi) hi = v; } } if (hi) szt = ' · cỡ ' + (lo === hi ? Math.round(lo * 100) + '%' : Math.round(lo * 100) + '–' + Math.round(hi * 100) + '%'); } el('small', '', nm, (gl[s.group] || s.group) + szt);
      el('b', 'scn', r, s.count.toLocaleString('vi-VN'));
      if (s.ids.length && !s.mob && s.group !== 'spawn') { const z = el('button', 'gbtn sm sdel szb', r, '⤢'); z.title = `Đổi cỡ cả ${s.count} ${s.name} thành ${pct()} (cỡ ở dòng Cỡ % bên dưới)`; z.onclick = e => { e.stopPropagation(); bulkScale(s.ids, s.name); }; }
      const d = el('button', 'gbtn sm sdel', r, '🗑'); d.title = `Xóa hết ${s.count} ${s.name} trên bản đồ này`; d.onclick = e => { e.stopPropagation(); if (s.count < 20 || confirm(`Xóa hết ${s.count} "${s.name}" trên bản đồ "${m.name}"?`)) delKinds([s]); };
      r.title = 'Nhấp để xem các chỗ có loại này trên bản đồ'; r.onclick = () => flashKind(s);
    }
    if (!list.length) el('div', 'note', box, q ? 'Không có loại nào khớp.' : 'Bản đồ này không còn tài nguyên nào.');
    box.scrollTop = top; syncStatsBtn(); drawThumbs(thumbs);
  }
  function syncStatsBtn() { if (!spanel) return; const b = spanel.querySelector('.sdk'); b.textContent = `🗑 Xóa các loại đã chọn (${SF.checked.size})`; b.disabled = !SF.checked.size; const z = spanel.querySelector('.szk'); z.textContent = `⤢ Loại đã chọn (${SF.checked.size}) → ${pct()}`; z.disabled = !SF.checked.size; spanel.querySelector('.sza').textContent = `⤢ Tất cả → ${pct()}`; for (const i of spanel.querySelectorAll('.ssz input')) if (document.activeElement !== i || i.type === 'range') i.value = Math.round(PF.ms * 100); const sz = spanel.querySelector('.psm'); if (sz) sz.checked = S.mode === 'sizer'; const so = spanel.querySelector('.pso'); if (so) so.checked = PF.ov; for (const b of spanel.querySelectorAll('.srow .szb')) b.title = b.title.replace(/\(\d+%/, '(' + pct()); }
  function openStats() {
    if (spanel) return; spanel = el('div', 'medstat frame', document.body);
    const t = el('div', 'mt', spanel, 'Thống kê tài nguyên bản đồ'); el('span', 'pn', t);
    const r1 = el('div', 'prow', spanel), qi = el('input', '', r1); qi.placeholder = 'Tìm loại: tre, nha, soi...'; qi.value = SF.q; qi.oninput = () => { SF.q = qi.value; fillStats(); }; qi.onkeydown = e => e.stopPropagation();
    const so = el('select', '', r1); for (const [k, v] of [['count', 'Nhiều nhất trước'], ['name', 'Theo tên'], ['group', 'Theo nhóm']]) { const o = el('option', '', so, v); o.value = k; } so.value = SF.sort; so.onchange = () => { SF.sort = so.value; fillStats(); };
    el('div', 'slist', spanel);
    const r2 = el('div', 'prow sbtns', spanel), dk = el('button', 'gbtn sm sdk', r2, ''), da = el('button', 'gbtn sm sda', r2, '⚠ Xóa tất cả tài nguyên bản đồ');
    const rz = el('div', 'prow ssz', spanel); el('span', '', rz, 'Cỡ %'); const zr = el('input', '', rz), zn = el('input', 'cn', rz); zr.type = 'range'; zn.type = 'number';
    for (const i of [zr, zn]) { i.min = ME.SMIN * 100; i.max = ME.SMAX * 100; i.step = 5; i.value = Math.round(PF.ms * 100); } zr.title = zn.title = 'Cỡ cho vật đã có trên bản đồ (riêng với cỡ ở Kho tài nguyên): nút ⤢ ở mỗi dòng đổi cả loại thành cỡ này; vật đang chọn đổi theo luôn';
    zr.oninput = () => setMapSize(zr.value / 100); zn.onchange = () => setMapSize(zn.value / 100); zn.onkeydown = e => e.stopPropagation();
    const r6 = el('label', 'prow ph', spanel), sm = el('input', 'psm', r6); sm.type = 'checkbox'; el('span', '', r6, '🖌 Nhấp / kéo khung trên bản đồ để áp cỡ này'); sm.onchange = () => startSizer(sm.checked);
    const r7 = el('div', 'prow pszb', spanel), bb = (t, tip, f) => { const x = el('button', 'gbtn sm', r7, t); x.title = tip; x.onclick = f; };
    bb('Vật chọn', 'Đổi cỡ vật đang chọn (hoặc các vật đã chọn bằng Ctrl) thành cỡ ở bảng này', () => { const o = get(S.sel); if (S.multi.size) bulkScale([...S.multi], 'vật đã chọn'); else if (o) bulkScale([o.eid], o.kind.replace(/^[a-z0-9]+_/, '').replace(/_/g, ' ')); else say('Chưa chọn vật nào: nhấp một vật, hoặc Ctrl+kéo khung để chọn cả cụm.', '#ffd24a'); });
    bb('Cả loại', 'Đổi cỡ mọi vật cùng loại với vật đang chọn trên bản đồ này', () => { const m = cur(), o = get(S.sel); if (!m || !o || !o.prop) return say('Nhấp chọn một vật để biết loại cần đổi cỡ.', '#ffd24a'); const ids = m.scenery.filter(x => x.kind === o.kind).map(x => x.eid); bulkScale(ids, 'vật loại ' + o.kind.replace(/^[a-z0-9]+_/, '').replace(/_/g, ' ')); });
    const r8 = el('label', 'prow ph', spanel), ov = el('input', 'pso', r8); ov.type = 'checkbox'; ov.checked = PF.ov; el('span', '', r8, 'Cho vật to ra chồng lên vật bên cạnh (không bao giờ đè NPC, cổng)'); ov.onchange = () => { PF.ov = ov.checked; POS.ov = PF.ov; savePos(); };
    const r3 = el('div', 'prow sbtns', spanel), zk = el('button', 'gbtn sm szk', r3, ''), za = el('button', 'gbtn sm sza', r3, '');
    za.onclick = () => { const m = cur(); if (!m) return; const ids = m.scenery.filter(x => x.prop).map(x => x.eid); if (ids.length && confirm(`Đổi cỡ TẤT CẢ ${ids.length} vật trên bản đồ "${m.name}" thành ${pct()}?\nQuái và bãi quái giữ nguyên. Ctrl+Z để hoàn tác.`)) bulkScale(ids, 'vật'); }; zk.onclick = () => { const m = cur(); if (!m) return; const list = ME.stats(m).filter(x => SF.checked.has(x.kind) && !x.mob && x.group !== 'spawn'); if (list.length) bulkScale(list.flatMap(x => x.ids), 'vật thuộc ' + list.length + ' loại đã chọn'); };
    dk.onclick = () => { const m = cur(); if (!m) return; const list = ME.stats(m).filter(s => SF.checked.has(s.kind)); if (!list.length) return; const n = list.reduce((a, s) => a + s.count, 0); if (confirm(`Xóa ${n} vật / bãi quái thuộc ${list.length} loại đã chọn?`)) delKinds(list); };
    da.onclick = () => { const m = cur(); if (!m) return; const st = ME.stats(m), n = st.reduce((a, s) => a + s.count, 0); if (!n) return; if (!confirm(`Xóa TẤT CẢ ${n} vật, quái và bãi quái trên bản đồ "${m.name}"?\nNPC, cổng và địa hình (núi, sông) giữ nguyên. Ctrl+Z để hoàn tác.`)) return; delKinds(st); };
    el('div', 'note', spanel, 'Nhấp một dòng: các chỗ có loại đó nháy hồng trên bản đồ. Cỡ % ở bảng này chỉ dành cho vật đã có trên bản đồ (cỡ ở Kho chỉ cho vật đặt mới). ⤢: đổi cả loại thành cỡ này · 🗑: xóa cả loại. Bãi quái có sẵn là chỗ quái của game tự sinh.');
    dock(spanel, 'stat'); fillStats();
  }
  function closeStats() { if (spanel) { spanel.remove(); spanel = null; } }
  function toggleStats() { if (spanel) closeStats(); else openStats(); }

  // ---- tên và kích thước bản đồ ----
  let mpanel = null;
  function openMetaPanel() {
    const m = cur(); if (mpanel || !m) return; mpanel = el('div', 'medmeta frame', document.body);
    dock(mpanel, 'meta', el('div', 'mt', mpanel, 'Tên và kích thước bản đồ'));
    const num = (parent, v) => { const i = el('input', 'cn', parent); i.type = 'number'; i.min = ME.MIN_SIZE; i.max = ME.MAX_SIZE; i.value = v; i.onkeydown = e => e.stopPropagation(); return i; };
    const r1 = el('div', 'prow', mpanel); el('span', '', r1, 'Tên'); const ni = el('input', 'mname', r1); ni.value = m.name; ni.maxLength = 40; ni.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') rn.click(); };
    const rn = el('button', 'gbtn sm', r1, 'Đổi tên');
    rn.onclick = () => { const mm = cur(), old = mm.name, r = ME.rename(mm, ni.value); if (!r.ok) return say('Tên bản đồ không được để trống.', '#ff6a5a'); if (mm.name !== old) { afterMeta(ME.shiftOf(mm)); say(`Đã đổi tên: ${old} → ${mm.name}.`, '#7be07b'); } sync(); };
    el('div', 'note', mpanel, `Mã bản đồ giữ nguyên (${m.id}): cổng, nhiệm vụ, lời NPC, Thông Thiên Lệnh, bản đồ nhỏ đều tự hiện tên mới.`);
    const r2 = el('div', 'prow', mpanel); el('span', '', r2, 'Rộng'); const wi = num(r2, m.w); el('span', '', r2, '× Cao'); const hi = num(r2, m.h); el('span', 'msz', r2, '');
    const r3 = el('div', 'prow', mpanel), an = el('select', '', r3); for (const [k, v] of Object.entries(ME.ANCHORS)) { const o = el('option', '', an, v); o.value = k; } an.value = 'tam';
    const r4 = el('div', 'prow', mpanel), ap = el('button', 'gbtn sm', r4, 'Áp dụng kích thước'), cl = el('button', 'gbtn sm', r4, 'Đóng');
    el('div', 'note', mpanel, `Từ ${ME.MIN_SIZE} đến ${ME.MAX_SIZE} ô mỗi chiều. Phần nới thêm lát nền chính của vùng (đúng khí hậu). Thu nhỏ: vật nằm ngoài bị bỏ; NPC, cổng, điểm vào, bãi quái được dời vào trong; cổng ở bản đồ khác dẫn tới đây cũng tự dời theo.`);
    ap.onclick = () => {
      const mm = cur(), W = Math.floor(+wi.value), H = Math.floor(+hi.value); if (!(W >= ME.MIN_SIZE && W <= ME.MAX_SIZE && H >= ME.MIN_SIZE && H <= ME.MAX_SIZE)) return say(`Kích thước phải từ ${ME.MIN_SIZE} đến ${ME.MAX_SIZE} ô.`, '#ff6a5a');
      if (W === mm.w && H === mm.h) return say('Kích thước không đổi.', '#ffd24a');
      if ((W < mm.w || H < mm.h) && !confirm(`Thu nhỏ "${mm.name}" từ ${mm.w}×${mm.h} xuống ${W}×${H} ô?\nVật nằm ngoài phần cắt sẽ bị bỏ (Ctrl+Z để hoàn tác).`)) return;
      const old = ME.shiftOf(mm), w0 = mm.w, h0 = mm.h, r = ME.resize(mm, W, H, an.value); if (!r.ok) return say('Không đổi được kích thước.', '#ff6a5a');
      afterMeta(old); ME.view = ME.fitView(mm, innerWidth, innerHeight); updateBar(); say(`Đã đổi cỡ bản đồ: ${w0}×${h0} → ${mm.w}×${mm.h} ô.`, '#7be07b'); sync();
    };
    cl.onclick = closeMetaPanel;
    const sync = () => { const mm = cur(); if (!mpanel || !mm) return; mpanel.querySelector('.msz').textContent = `(hiện ${mm.w}×${mm.h})`; if (document.activeElement !== ni) ni.value = mm.name; };
    mpanel.sync = sync; sync();
  }
  function closeMetaPanel() { if (mpanel) { mpanel.remove(); mpanel = null; } }
  function toggleMetaPanel() { if (mpanel) closeMetaPanel(); else openMetaPanel(); }

  // ---- nhập file chỉnh sửa ----
  let ipanel = null, ppanel = null;
  function openImport() {
    if (ipanel) return; ipanel = el('div', 'medexp frame', document.body); el('div', 'mt', ipanel, 'Nhập bản đồ');
    el('div', 'note', ipanel, 'Chọn file map-edits.json (đã xuất trước đó, hoặc từ máy khác) hoặc dán chữ vào ô bên dưới. Chỉnh sửa trong file được áp ngay trong trình duyệt này; muốn mọi người cùng thấy thì bấm "✅ Đưa vào game" sau đó.');
    const fi = el('input', '', ipanel); fi.type = 'file'; fi.accept = '.json,application/json,text/plain';
    const ta = el('textarea', '', ipanel); ta.placeholder = '…hoặc dán nội dung file vào đây'; ta.onkeydown = e => e.stopPropagation();
    fi.onchange = () => { const f = fi.files && fi.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { ta.value = String(rd.result || ''); }; rd.readAsText(f); };
    const bt = el('div', 'crow cbtn', ipanel), go = el('button', 'gbtn', bt, 'Nhập'), x = el('button', 'gbtn', bt, 'Đóng'), st = el('div', 'note', ipanel, '');
    go.onclick = () => {
      const m = cur(), old = m ? ME.shiftOf(m) : null, r = ME.importJSON(ta.value);
      if (!r.ok) { st.textContent = r.error; st.style.color = '#ff8a7a'; return; }
      const nm = id => (G.Data.Maps[id] || {}).name || id, parts = [];
      if (r.maps.length) parts.push('Đã áp: ' + r.maps.map(nm).join(', ') + '.'); if (r.old.length) parts.push('Trong game đã có sẵn: ' + r.old.map(nm).join(', ') + '.');
      if (r.conflict.length) parts.push('Bỏ qua vì khác bản đang có trong game: ' + r.conflict.map(nm).join(', ') + '.');
      st.textContent = parts.join(' ') || 'File không có chỉnh sửa nào.'; st.style.color = r.maps.length ? '#7be07b' : '#ffd24a';
      if (m) afterMeta(old); say(st.textContent, r.maps.length ? '#7be07b' : '#ffd24a');
    };
    x.onclick = () => { ipanel.remove(); ipanel = null; };
  }
  // ---- đưa vào game cho mọi người: ghi lên GitHub ----
  const TK = 'vltk_gh_token';
  const pending = () => { const out = JSON.parse(ME.exportJSON()), res = []; for (const [id, ops] of Object.entries(out)) { const n = ops.length - ((G.Data.MapEdits || {})[id] || []).length; if (n > 0) res.push([id, n]); } return res; };
  function openPublish() {
    if (ppanel) return; ppanel = el('div', 'medexp medpub frame', document.body); el('div', 'mt', ppanel, 'Đưa chỉnh sửa vào game cho mọi người');
    const pl = pending(), nm = id => (G.Data.Maps[id] || {}).name || id;
    el('div', 'note', ppanel, pl.length ? 'Sẽ đưa lên: ' + pl.map(([id, n]) => `${nm(id)} (${n} thay đổi)`).join(', ') + '.' : 'Không có chỉnh sửa mới nào so với bản trong game.');
    const r1 = el('div', 'prow', ppanel); el('span', '', r1, 'Mã GitHub'); const ti = el('input', 'mname', r1); ti.type = 'password'; ti.autocomplete = 'off'; ti.placeholder = 'github_pat_…'; ti.onkeydown = e => e.stopPropagation();
    let saved = ''; try { saved = localStorage.getItem(TK) || ''; } catch (e) { /* bỏ qua */ } ti.value = saved;
    const r2 = el('label', 'prow ph', ppanel), cb = el('input', '', r2); cb.type = 'checkbox'; cb.checked = !!saved; el('span', '', r2, 'Nhớ mã trên máy này (chỉ dùng trên máy riêng của bạn)');
    const how = el('details', 'note', ppanel); el('summary', '', how, 'Cách tạo mã (làm một lần)');
    el('div', '', how, `1) Mở github.com → ảnh đại diện → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.  2) Repository access: Only select repositories → chọn ${ME.REPO.split('/')[1]}.  3) Permissions → Repository permissions → Contents: Read and write.  4) Generate token, sao chép mã (bắt đầu bằng github_pat_) rồi dán vào ô trên. Mã này cho phép sửa repo: không gửi cho ai.`);
    const bt = el('div', 'crow cbtn', ppanel), go = el('button', 'gbtn', bt, '✅ Đưa vào game'), x = el('button', 'gbtn', bt, 'Đóng'), st = el('div', 'note pst', ppanel, '');
    go.disabled = !pl.length;
    go.onclick = async () => {
      const tk = ti.value.trim(); if (!tk) { st.textContent = 'Hãy dán mã truy cập GitHub.'; st.style.color = '#ff8a7a'; return; }
      try { if (cb.checked) localStorage.setItem(TK, tk); else localStorage.removeItem(TK); } catch (e) { /* bỏ qua */ }
      go.disabled = true; st.style.color = '#cfc09a'; st.textContent = 'Đang ghi lên GitHub…';
      const r = await ME.publish({ token: tk });
      if (r.ok) { st.style.color = '#7be07b'; st.textContent = `Đã đưa vào game (commit ${r.commit.slice(0, 7)}). Link game tự cập nhật sau khoảng 1–2 phút; người chơi tải lại trang là thấy.`; say('Đã đưa chỉnh sửa bản đồ vào game.', '#7be07b'); updateBar(); }
      else { st.style.color = '#ff8a7a'; st.textContent = r.error; go.disabled = false; }
    };
    x.onclick = () => { ppanel.remove(); ppanel = null; };
  }

  // ---- thanh công cụ ----
  function updateBar() {
    queueStats(); if (mpanel && mpanel.sync) mpanel.sync(); if (!bar) return; const m = cur(), n = m ? ME.ops(m.id).length : 0;
    bar.querySelector('.bt').textContent = `✏️ ${m ? m.name : ''}` + (n ? ` · ${n} thay đổi` : '') + ` · ${Math.round(zoom() * 100)}%` + (m && m.collisionConflicts && m.collisionConflicts.length ? ` · ⚠ ${m.collisionConflicts.length} xung đột` : ''); bar.querySelector('.dhelp').classList.toggle('on', !!POS.help);
    bar.querySelector('.bh').textContent = S.mode === 'place' && S.brush && S.brush.gnd ? 'Tô nền: nhấp / giữ và kéo để tô (nền mới đè thay nền cũ) · [ ] hoặc - / =: cỡ cọ · Alt+nhấp: hút nền dưới chuột · Ctrl+C: chép vùng nền · chuột phải / Esc: thôi cầm'
      : S.mode === 'gcopy' ? 'Chép vùng nền: giữ chuột trái và kéo khung trên bản đồ (mọi ô trong khung) · nhấp một chỗ: chép một ô · chuột phải / Esc: hủy'
      : S.mode === 'gpaste' ? 'Dán vùng nền: nhấp chuột trái để dán (đè thay nền cũ), dán được nhiều lần · Ctrl+Z: hoàn tác · chuột phải / Esc: thôi'
      : S.mode === 'place' ? 'Đặt vật: nhấp chuột trái để đặt · giữ và kéo để đặt liền nhiều vật · F: lật ngang · Q / E: xoay (Shift: 15°) · - / =: nhỏ / to · chuột phải / Esc: thôi cầm'
      : S.mode === 'move' ? 'Di chuyển: nhấp chuột trái vào chỗ muốn thả · chuột phải / Esc để hủy'
      : S.mode === 'copy' ? 'Sao chép: chỉnh trong bảng, xem trước mờ trên bản đồ (xanh = đặt được, đỏ = bỏ qua)'
      : S.multi.size ? `Đang chọn ${S.multi.size} vật · Ctrl+nhấp: thêm / bớt · Ctrl+kéo: khung chọn thêm · Delete hoặc chuột phải: xóa cả nhóm · Esc: bỏ chọn`
      : S.mode === 'sizer' ? `Áp cỡ ${Math.round(PF.ms * 100)}%: nhấp vào vật để đổi cỡ · kéo khung: đổi cỡ mọi vật trong khung · chuột phải / Esc: thôi`
      : !POS.help ? '' : 'Chuột trái: chọn vật · Ctrl+nhấp / Ctrl+kéo khung: chọn nhiều · chuột phải vào vật: Xóa / Di chuyển / Sao chép · Q / E: xoay · - / =: nhỏ / to · F: lật · Delete: xóa · Ctrl+Z: hoàn tác · Lăn chuột: phóng to / thu nhỏ · giữ Space hoặc nút giữa chuột rồi kéo: dời khung nhìn';
    const bh = bar.querySelector('.bh'); bh.style.display = bh.textContent ? '' : 'none';
  }
  function exportFile() {
    const txt = ME.exportJSON(), w = el('div', 'medexp frame', document.body);
    el('div', 'mt', w, 'Xuất bản đồ'); el('div', 'note', w, 'File này chứa mọi chỉnh sửa bản đồ trong trình duyệt này. Gửi file (hoặc đoạn chữ bên dưới) cho người làm game để đưa vào game cho mọi người chơi.');
    const ta = el('textarea', '', w); ta.value = txt; ta.readOnly = true;
    const bt = el('div', 'crow cbtn', w), dl = el('button', 'gbtn', bt, 'Tải file map-edits.json'), cp = el('button', 'gbtn', bt, 'Sao chép chữ'), x = el('button', 'gbtn', bt, 'Đóng');
    dl.onclick = () => { try { const a = el('a', '', null); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'map-edits.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) { say('Trình duyệt chặn tải file: hãy dùng "Sao chép chữ".', '#ff6a5a'); } };
    cp.onclick = () => { ta.select(); try { navigator.clipboard.writeText(txt).then(() => say('Đã sao chép.', '#7be07b'), () => { document.execCommand('copy'); say('Đã sao chép.', '#7be07b'); }); } catch (e) { document.execCommand('copy'); } };
    x.onclick = () => w.remove();
  }
  ME.toggle = function () {
    ME.on = !ME.on; canvas = document.getElementById('game');
    if (ME.on) {
      bar = el('div', 'medbar frame', document.body); const hd = el('div', 'mt', bar); el('span', 'bt', hd);
      const hp = el('button', 'dmin dhelp', hd, '?'); hp.title = 'Hiện / ẩn hướng dẫn phím'; hp.onmousedown = e => e.stopPropagation(); hp.onclick = e => { e.stopPropagation(); POS.help = !POS.help; savePos(); updateBar(); };
      const bx = el('button', 'dmin', hd, '✕'); bx.title = 'Thoát chỉnh sửa bản đồ'; bx.onmousedown = e => e.stopPropagation(); bx.onclick = e => { e.stopPropagation(); ME.toggle(); };
      el('div', 'bh', bar); dock(bar, 'bar', hd);
      const bs = el('div', 'bb', bar), b = (t, f, tip) => { const x = el('button', 'gbtn sm', bs, t); x.onclick = f; if (tip) x.title = tip; };
      b('🧱 Kho', togglePal, 'Chọn vật có sẵn trong game để đặt lên bản đồ'); { const x = el('button', 'gbtn sm', bs, '🟥 Ô chặn'); x.title = 'Hiện / ẩn mọi chỗ không đi được (vi ô 16×8 px)'; const sync = () => x.classList.toggle('on', !!POS.blk); sync(); x.onclick = () => { POS.blk = !POS.blk; savePos(); sync(); }; } b('Kiểm lối', () => {const m=cur();if(!m)return;const conflicts=[...(m.collisionConflicts||[]),...ME.auditConnectivity(m)];if(!conflicts.length)return say('Không có điểm bị chặn hay lối đi bị vây trên lưới vi ô.', '#7be07b');const w=el('div','medexp frame',document.body);el('div','mt',w,'Xung đột chân vật / lối đi');const ta=el('textarea','',w);ta.readOnly=true;ta.value=conflicts.map(p=>p.type+' · '+(p.id||p.to||p.monster||p.kind)+' @ '+p.x+','+p.y).join('\n');el('button','gbtn',w,'Đóng').onclick=()=>w.remove();}, 'Kiểm tra mục tiêu bị chặn; không tự xóa vùng chặn'); b('🗺 Toàn cảnh', () => { const m = cur(); if (m) { ME.view = ME.fitView(m, innerWidth, innerHeight); updateBar(); } }, 'Thu nhỏ vừa cả bản đồ, vẫn sửa được (lăn chuột để phóng to lại)'); b('🎯 Nhân vật', () => { ME.view = null; updateBar(); }, 'Cỡ thật, khung nhìn theo nhân vật (phím 0)'); b('📊 Thống kê', toggleStats, 'Đếm từng loại vật, quái trên bản đồ này; xóa một loại, nhiều loại hoặc tất cả'); b('📐 Tên / cỡ', toggleMetaPanel, 'Đổi tên bản đồ, nới rộng hoặc thu nhỏ bản đồ'); b('↶', doUndo, 'Ctrl+Z'); b('✅ Đưa vào game', openPublish, 'Ghi chỉnh sửa lên game cho mọi người chơi (tự cập nhật link game sau 1–2 phút)'); b('⇧ Nhập', openImport, 'Nạp file map-edits.json (sao lưu, hoặc chuyển từ máy khác) và áp ngay'); b('⇩ Xuất', exportFile, 'Tải file chỉnh sửa để đưa vào game cho mọi người');
      b('⟲ Khôi phục', () => { const m = cur(); if (m && confirm(`Bỏ mọi chỉnh sửa chưa đưa vào game của "${m.name}"?`)) { const meta = !!m._orig, old = ME.shiftOf(m); ME.resetMap(m); if (meta) afterMeta(old); S.multi.clear(); S.sel = null; updateBar(); say('Đã khôi phục bản đồ.', '#7be07b'); } });
      lastMap = cur(); openPal(); updateBar(); say('Bật chỉnh sửa bản đồ.', '#7be07b');
    } else { closeMenu(); closeCopy(); closePal(); closeRot(); closeStats(); closeMetaPanel(); if (ipanel) { ipanel.remove(); ipanel = null; } if (ppanel) { ppanel.remove(); ppanel = null; } S.multi.clear(); S.rect = null; S.flash = null; if (bar) bar.remove(); bar = null; S.sel = S.hover = S.mode = S.drag = null; ME.view = null; pan = null; space = false; }
  };
  // lăn chuột: phóng to / thu nhỏ quanh điểm dưới chuột, nhỏ nhất là thấy cả bản đồ
  function onWheel(ev) {
    if (!ME.on || ev.target !== canvas) return; ev.preventDefault(); const m = cur(); if (!m) return;
    const r = canvas.getBoundingClientRect(), v = ME.view || { z: 1, x: Cam.x, y: Cam.y }, zmin = Math.min(0.9, ME.fitZoom(m, r.width, r.height));
    let nv = ME.zoomAbout(v, ev.deltaY < 0 ? 1.15 : 1 / 1.15, ev.clientX - r.left, ev.clientY - r.top, r.width, r.height, zmin, ME.ZMAX);
    if (Math.abs(nv.z - 1) < 0.04) nv = Object.assign(nv, { z: 1 });
    ME.view = nv; updateBar();
  }
  window.addEventListener('keyup', e => { if (e.code === 'Space' && space) { space = false; if (canvas) canvas.style.cursor = ''; } });
  window.addEventListener('wheel', e => { if (!canvas) canvas = document.getElementById('game'); onWheel(e); }, { passive: false });
  window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
  document.addEventListener('mousedown', e => { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
})();
