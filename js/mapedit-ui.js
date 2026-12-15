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
  const S = { sel: null, hover: null, mode: null, drag: null, ghost: null, copy: { shape: 'ngang', n: 5, gap: 1, r: 4, r2: 2, k: 3, k2: 2, rows: 1, rowDir: '+doc', rowGap: 1, fill: false, both: false, sides: 6 }, plan: null };
  let bar = null, menu = null, cpanel = null, pal = null, canvas = null, lastMap = null;
  S.brush = null; S.paint = null;   // brush: { kind, flip } đang cầm từ kho tài nguyên; paint: đang giữ chuột vẽ liền
  const cur = () => M.current;
  const get = id => cur() && cur().scenery.find(o => o.eid === id);
  const mouse = { x: 0, y: 0 };
  const local = ev => { const r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };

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
  function pick(sx, sy) {
    const m = cur(); if (!m || !m.scenery) return null;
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
  function cellsAt(g, o, x, y, ok) { for (const [i, j] of ME.cells(Object.assign({}, o, { x, y }))) diamond(g, i, j, ok ? 'rgba(90,220,120,.28)' : 'rgba(255,70,60,.35)', ok ? 'rgba(120,255,150,.9)' : 'rgba(255,90,80,.95)'); }
  function ghost(g, o, x, y, ok) {
    g.save(); g.globalAlpha = 0.55; M.drawScenery(g, Object.assign({}, o, { x, y }), Cam); g.restore();
    if (!ok) { const b = M.sceneryBox(Object.assign({}, o, { x, y }), Cam); if (b) { g.save(); g.strokeStyle = 'rgba(255,80,70,.9)'; g.setLineDash([5, 4]); g.lineWidth = 2; g.strokeRect(b.x, b.y, b.w, b.h); g.restore(); } }
  }
  function outline(g, o, color) { const b = M.sceneryBox(o, Cam); if (!b) return; g.save(); g.strokeStyle = color; g.lineWidth = 2; g.shadowColor = color; g.shadowBlur = 8; g.strokeRect(b.x, b.y, b.w, b.h); g.restore(); }
  ME.draw = function (g) {
    const m = cur(); if (!m) return;
    if (m !== lastMap) { lastMap = m; S.sel = null; if (S.mode !== 'place') S.mode = null; closeMenu(); closeCopy(); if (pal) fillPal(); updateBar(); }
    if (S.mode === 'place' && S.brush) { const t0 = ME.template(S.brush.kind); if (t0) { const o = Object.assign(t0, { flip: S.brush.flip, rot: S.brush.rot || 0 }), t = anchorAt(o, mouse.x, mouse.y), ok = ME.canPlace(m, o, t.x, t.y).ok; cellsAt(g, o, t.x, t.y, ok); ghost(g, o, t.x, t.y, ok); } return; }
    if (S.hover && S.hover !== S.sel && !S.mode) outline(g, S.hover, 'rgba(255,240,170,.7)');
    const o = S.sel && get(S.sel); if (!o) return;
    if (S.mode === 'move' || (S.drag && S.drag.moving)) {
      const t = S.drag && S.drag.moving ? { x: S.drag.tx, y: S.drag.ty } : anchorAt(o, mouse.x, mouse.y), ok = ME.canPlace(m, o, t.x, t.y, o.eid).ok;
      cellsAt(g, o, t.x, t.y, ok); ghost(g, o, t.x, t.y, ok); S.ghost = t; return;
    }
    outline(g, o, '#ffd24a'); for (const [i, j] of ME.cells(o)) diamond(g, i, j, 'rgba(255,210,74,.18)', 'rgba(255,210,74,.8)');
    if (S.mode === 'copy' && S.plan) { for (const p of S.plan) cellsAt(g, o, p.x, p.y, p.ok); for (const p of S.plan) ghost(g, o, p.x, p.y, p.ok); }   // vẽ ô nền trước, bóng vật sau, từ xa tới gần
  };

  // ---- chuột ----
  ME.mouseDown = function (ev) {
    if (!canvas) canvas = document.getElementById('game');
    closeMenu(); const q = local(ev); mouse.x = q.x; mouse.y = q.y; const m = cur(); if (!m) return;
    if (ev.button !== 0) return;
    if (S.mode === 'move') { const o = get(S.sel), t = anchorAt(o, q.x, q.y), r = ME.move(m, o.eid, t.x, t.y); if (r.ok) { S.mode = null; say('Đã dời vật.', '#7be07b'); updateBar(); } else say('Không đặt được: chỗ đó đã có vật hoặc là núi, nước, NPC, cổng.', '#ff6a5a'); return; }
    if (S.mode === 'copy') return;
    if (S.mode === 'place') { S.paint = { last: null, n: 0 }; paintAt(q.x, q.y); return; }
    const o = pick(q.x, q.y); if (rpanel && (!o || o.eid !== S.sel)) closeRot(); S.sel = o ? o.eid : null; updateBar();
    if (o) { const t = M.toTile(q.x, q.y, Cam); S.drag = { sx: q.x, sy: q.y, ox: t.x - o.x, oy: t.y - o.y, moving: false }; }
  };
  function onMove(ev) {
    if (!ME.on || !canvas) return; const q = local(ev); mouse.x = q.x; mouse.y = q.y;
    if (S.paint && S.mode === 'place') { paintAt(q.x, q.y); return; }
    if (S.drag) { if (!S.drag.moving && Math.hypot(q.x - S.drag.sx, q.y - S.drag.sy) > 6) S.drag.moving = true;
      if (S.drag.moving) { const t = M.toTile(q.x, q.y, Cam); S.drag.tx = t.x - S.drag.ox; S.drag.ty = t.y - S.drag.oy; } return; }
    if (!S.mode && ev.target === canvas) S.hover = pick(q.x, q.y); else S.hover = null;
  }
  // đặt vật đang cầm tại chỗ chuột; giữ chuột kéo thì đặt liền theo nét (cả nét là một bước hoàn tác)
  function paintAt(sx, sy) {
    const m = cur(), p = S.paint, b = S.brush; if (!m || !p || !b) return; const t0 = ME.template(b.kind); if (!t0) return;
    const t = anchorAt(t0, sx, sy), k = t.x + ',' + t.y; if (p.last === k) return; p.last = k;
    const r = ME.place(m, b.kind, t.x, t.y, { flip: b.flip, rot: b.rot, join: p.n > 0 }); if (r.ok) { p.n++; updateBar(); } else if (!p.n && !p.warned) { p.warned = true; say('Không đặt được: chỗ đó đã có vật hoặc là núi, nước, NPC, cổng.', '#ff6a5a'); }
  }
  function onUp() {
    if (S.paint) { S.paint = null; return; }
    const d = S.drag; S.drag = null; if (!d || !d.moving || !ME.on) return;
    const m = cur(), o = get(S.sel); if (!o) return;
    const r = ME.move(m, o.eid, d.tx, d.ty); if (r.ok) { say('Đã dời vật.', '#7be07b'); updateBar(); } else if (d.tx !== o.x || d.ty !== o.y) say('Không đặt được: chỗ đó đã có vật hoặc là núi, nước, NPC, cổng.', '#ff6a5a');
  }
  ME.context = function (ev) {
    if (!canvas) canvas = document.getElementById('game');
    closeMenu(); const q = local(ev);
    if (S.mode === 'move') { S.mode = null; return; }
    if (S.mode === 'place') { stopBrush(); return; }
    if (S.mode === 'copy') return;
    const o = pick(q.x, q.y); if (!o) { S.sel = null; updateBar(); return; }
    S.sel = o.eid; updateBar(); openMenu(ev.clientX, ev.clientY, o);
  };
  ME.key = function (e) {
    if (e.key === 'Escape') { if (rpanel) { closeRot(); return true; } if (menu) closeMenu(); else if (S.mode === 'copy') closeCopy(); else if (S.mode === 'place') stopBrush(); else if (S.mode) S.mode = null; else S.sel = null; updateBar(); return true; }
    if ((e.code === 'KeyQ' || e.code === 'KeyE') && !e.ctrlKey && !e.metaKey && document.activeElement === document.body) { turn((e.code === 'KeyE' ? 1 : -1) * (e.shiftKey ? 15 : 1)); return true; }
    if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && document.activeElement === document.body) { if (S.mode === 'place' && S.brush) { S.brush.flip = !S.brush.flip; syncPal(); } else if (S.sel && !S.mode) doFlip(); return true; }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { doUndo(); e.preventDefault(); return true; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel && !S.mode && document.activeElement === document.body) { doDel(); e.preventDefault(); return true; }
    return false;
  };

  // ---- menu chuột phải ----
  // dữ liệu vật chỉ có mã không dấu: ghi nhóm (theo tag) kèm mã cho dễ nhận
  const GROUP = { b: 'Công trình', t: 'Cây cỏ', p: 'Đồ vật', f: 'Cảnh nước', w: 'Tường', g: 'Cổng' };
  const NAME = o => { const a = G.Data.Props && G.Data.Props[o.kind], grp = o.ground ? 'Mảng nền' : a ? GROUP[a.tag] || 'Vật' : 'Cảnh'; return grp + ' · ' + o.kind.replace(/^[a-z0-9]+_/, '').replace(/_/g, ' '); };
  function openMenu(x, y, o) {
    menu = el('div', 'medmenu frame', document.body); el('div', 'mt', menu, NAME(o));
    const item = (t, f) => { const b = el('button', 'mi', menu, t); b.onclick = () => { closeMenu(); f(); }; };
    item('🗑 Xóa', doDel); item('✥ Di chuyển', () => { S.mode = 'move'; updateBar(); }); item('⧉ Sao chép…', openCopy); item('⇋ Lật ngang (F)', doFlip); item('⟳ Xoay… (Q / E)', openRot);
    menu.style.left = Math.min(x, innerWidth - 170) + 'px'; menu.style.top = Math.min(y, innerHeight - 140) + 'px';
  }
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function doDel() { const m = cur(), o = get(S.sel); if (!o) return; ME.del(m, o.eid); S.sel = null; say('Đã xóa. Ctrl+Z để hoàn tác.', '#ffd24a'); updateBar(); }
  // xoay: vật đang cầm (kho tài nguyên) hoặc vật đang chọn; Q/E từng 1°, giữ Shift 15°
  function turn(d) {
    if (S.mode === 'place' && S.brush) { S.brush.rot = ME.deg((S.brush.rot || 0) + d); syncPal(); return; }
    const m = cur(), o = get(S.sel); if (!o || S.mode) return; ME.rotate(m, o.eid, (o.rot || 0) + d); syncRot(); updateBar();
  }
  let rpanel = null;
  function syncRot() { if (!rpanel) return; const o = get(S.sel); if (!o) return closeRot(); const v = o.rot || 0; for (const i of rpanel.querySelectorAll('input')) if (document.activeElement !== i || i.type === 'range') i.value = v; }
  function closeRot() { if (rpanel) { rpanel.remove(); rpanel = null; } }
  function openRot() {
    closeRot(); const o = get(S.sel); if (!o) return; rpanel = el('div', 'medcopy medrot frame', document.body); el('div', 'mt', rpanel, 'Xoay: ' + NAME(o));
    const r = el('div', 'crow', rpanel), rg = el('input', '', r), nb = el('input', 'cn', r); rg.type = 'range'; nb.type = 'number';
    for (const i of [rg, nb]) { i.min = 0; i.max = 359; i.step = 1; i.value = o.rot || 0; }
    const set = v => { const m = cur(), x = get(S.sel); if (!x) return closeRot(); ME.rotate(m, x.eid, v); rg.value = nb.value = ME.deg(v); updateBar(); };
    rg.oninput = () => set(rg.value); nb.onchange = () => set(nb.value); nb.onkeydown = e => e.stopPropagation();
    const bt = el('div', 'crow cbtn', rpanel); for (const d of [-15, -1, 1, 15]) { const b = el('button', 'gbtn sm', bt, (d > 0 ? '+' : '') + d + '°'); b.onclick = () => set((get(S.sel) ? get(S.sel).rot || 0 : 0) + d); }
    const z = el('button', 'gbtn sm', bt, '0°'), x = el('button', 'gbtn sm', bt, 'Xong'); z.onclick = () => set(0); x.onclick = closeRot;
    el('div', 'note', rpanel, 'Xoay ảnh vật quanh chân đế. Ô nền chiếm không đổi. Q / E: xoay 1°, giữ Shift: 15°.');
  }
  function doFlip() { const m = cur(), o = get(S.sel); if (!o) return; ME.flip(m, o.eid); updateBar(); }
  function doUndo() { const m = cur(); if (m && ME.undo(m)) { if (S.sel && !get(S.sel)) S.sel = null; if (S.mode === 'copy') replan(); say('Đã hoàn tác.', '#7be07b'); } else say('Không còn gì để hoàn tác.', '#ffd24a'); updateBar(); }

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
  const PF = { q: '', g: '', here: false };
  function stopBrush() { S.brush = null; S.paint = null; if (S.mode === 'place') S.mode = null; syncPal(); updateBar(); }
  function syncPal() {
    if (!pal) return; for (const c of pal.querySelectorAll('.pc')) c.classList.toggle('on', !!S.brush && c.dataset.k === S.brush.kind);
    const f = pal.querySelector('.pflip'); f.classList.toggle('on', !!(S.brush && S.brush.flip)); const st = pal.querySelector('.pst');
    st.textContent = S.brush ? 'Đang cầm: ' + (ME.catalog().find(c => c.kind === S.brush.kind) || {}).name + (S.brush.flip ? ' (lật)' : '') + (S.brush.rot ? ` (xoay ${S.brush.rot}°)` : '') : 'Chọn một vật bên trên rồi nhấp lên bản đồ để đặt. Q / E: xoay.';
    const o = !S.brush && get(S.sel), rv = S.brush ? S.brush.rot || 0 : o ? o.rot || 0 : 0; for (const i of pal.querySelectorAll('.prot input')) if (document.activeElement !== i || i.type === 'range') i.value = rv;
  }
  function fillPal() {
    if (!pal) return; const grid = pal.querySelector('.pgrid'); grid.textContent = '';
    const q = PF.q.trim().toLowerCase(), list = ME.catalog(cur()).filter(c => (!PF.g || c.group === PF.g) && (!PF.here || c.here) && (!q || (c.name + ' ' + c.kind).toLowerCase().includes(q)));
    list.sort((a, b) => (b.here - a.here) || a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
    for (const c of list) {
      const d = el('div', 'pc' + (c.here ? ' here' : ''), grid); d.dataset.k = c.kind; d.title = `${c.name} — ${ME.GROUPS[c.group]} · nền ${c.fp ? c.fp + '×' + c.fp + ' ô (chặn đường)' : 'không chặn'}${c.here ? ' · có ở bản đồ này' : ''}`;
      const im = el('img', '', d); im.loading = 'lazy'; im.src = c.src; im.draggable = false; el('span', '', d, c.name);
      d.onclick = () => { if (S.brush && S.brush.kind === c.kind) return stopBrush(); closeCopy(); S.sel = null; S.brush = { kind: c.kind, flip: false, rot: S.brush ? S.brush.rot || 0 : 0 }; S.mode = 'place'; syncPal(); updateBar(); };
    }
    pal.querySelector('.pn').textContent = list.length + ' vật'; syncPal();
  }
  function openPal() {
    if (pal) return; pal = el('div', 'medpal frame', document.body);
    const t = el('div', 'mt', pal, 'Kho tài nguyên'); el('span', 'pn', t);
    const r1 = el('div', 'prow', pal), qi = el('input', '', r1); qi.placeholder = 'Tìm: nha, tre, den da, cay...'; qi.value = PF.q; qi.oninput = () => { PF.q = qi.value; fillPal(); };
    qi.onkeydown = e => e.stopPropagation();
    const gs = el('select', '', r1); for (const [k, v] of [['', 'Mọi nhóm']].concat(Object.entries(ME.GROUPS))) { const o = el('option', '', gs, v); o.value = k; } gs.value = PF.g; gs.onchange = () => { PF.g = gs.value; fillPal(); };
    const r2 = el('label', 'prow ph', pal), cb = el('input', '', r2); cb.type = 'checkbox'; cb.checked = PF.here; el('span', '', r2, 'Chỉ vật có ở bản đồ này (hợp khí hậu vùng)'); cb.onchange = () => { PF.here = cb.checked; fillPal(); };
    el('div', 'pgrid', pal);
    const r4 = el('div', 'prow prot', pal); el('span', '', r4, 'Xoay'); const pr = el('input', '', r4), pn = el('input', 'cn', r4); pr.type = 'range'; pn.type = 'number';
    for (const i of [pr, pn]) { i.min = 0; i.max = 359; i.step = 1; i.value = 0; }
    const setR = v => { v = ME.deg(v); if (S.brush) S.brush.rot = v; else { const m = cur(), o = get(S.sel); if (o) { ME.rotate(m, o.eid, v); updateBar(); } } syncPal(); };
    pr.oninput = () => setR(pr.value); pn.onchange = () => setR(pn.value); pn.onkeydown = e => e.stopPropagation();
    const r3 = el('div', 'prow', pal), fl = el('button', 'gbtn sm pflip', r3, '⇋ Lật ngang (F)'), st = el('button', 'gbtn sm', r3, '✋ Thôi cầm');
    fl.onclick = () => { if (S.brush) { S.brush.flip = !S.brush.flip; syncPal(); } else if (S.sel) doFlip(); }; st.onclick = stopBrush;
    el('div', 'pst', pal);
    let drag = null; t.style.cursor = 'move';
    t.onmousedown = e => { drag = { dx: e.clientX - pal.offsetLeft, dy: e.clientY - pal.offsetTop }; e.preventDefault(); };
    window.addEventListener('mousemove', e => { if (drag && pal) { pal.style.left = (e.clientX - drag.dx) + 'px'; pal.style.top = (e.clientY - drag.dy) + 'px'; } });
    window.addEventListener('mouseup', () => { drag = null; });
    fillPal();
  }
  function closePal() { if (pal) { pal.remove(); pal = null; } S.brush = null; S.paint = null; if (S.mode === 'place') S.mode = null; }
  function togglePal() { if (pal) closePal(); else openPal(); updateBar(); }

  // ---- thanh công cụ ----
  function updateBar() {
    if (!bar) return; const m = cur(), n = m ? ME.ops(m.id).length : 0;
    bar.querySelector('.bt').textContent = `✏️ Chỉnh sửa bản đồ: ${m ? m.name : ''}` + (n ? ` · ${n} thay đổi` : '');
    bar.querySelector('.bh').textContent = S.mode === 'place' ? 'Đặt vật: nhấp chuột trái để đặt · giữ và kéo để đặt liền nhiều vật · F: lật ngang · Q / E: xoay (Shift: 15°) · chuột phải / Esc: thôi cầm'
      : S.mode === 'move' ? 'Di chuyển: nhấp chuột trái vào chỗ muốn thả · chuột phải / Esc để hủy'
      : S.mode === 'copy' ? 'Sao chép: chỉnh trong bảng, xem trước mờ trên bản đồ (xanh = đặt được, đỏ = bỏ qua)'
      : 'Chuột trái: chọn vật · giữ và kéo: dời vật · chuột phải vào vật: Xóa / Di chuyển / Sao chép · Q / E: xoay · F: lật · Delete: xóa · Ctrl+Z: hoàn tác';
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
      bar = el('div', 'medbar frame', document.body); el('div', 'bt', bar); el('div', 'bh', bar);
      const bs = el('div', 'bb', bar), b = (t, f, tip) => { const x = el('button', 'gbtn sm', bs, t); x.onclick = f; if (tip) x.title = tip; };
      b('🧱 Kho tài nguyên', togglePal, 'Chọn vật có sẵn trong game để đặt lên bản đồ'); b('🗺 Toàn cảnh', () => G.Overview.toggle(), 'Xem cả bản đồ (N)'); b('↶ Hoàn tác', doUndo, 'Ctrl+Z'); b('⇩ Xuất bản đồ', exportFile, 'Tải file chỉnh sửa để đưa vào game cho mọi người');
      b('⟲ Khôi phục bản đồ này', () => { const m = cur(); if (m && confirm(`Bỏ mọi chỉnh sửa chưa đưa vào game của "${m.name}"?`)) { ME.resetMap(m); S.sel = null; updateBar(); say('Đã khôi phục bản đồ.', '#7be07b'); } });
      b('✕ Thoát', () => ME.toggle());
      lastMap = cur(); openPal(); updateBar(); say('Bật chỉnh sửa bản đồ.', '#7be07b');
    } else { closeMenu(); closeCopy(); closePal(); closeRot(); if (bar) bar.remove(); bar = null; S.sel = S.hover = S.mode = S.drag = null; }
  };
  window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
  document.addEventListener('mousedown', e => { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
})();
