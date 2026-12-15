(function () {
  // Xem toàn cảnh bản đồ (nút 🗺 cạnh bản đồ nhỏ, phím N): cả bản đồ trong một khung lớn, lăn chuột phóng to / thu nhỏ, kéo để dời,
  // nhấp chuột trái vào chỗ nào thì nhân vật tự đi tới đó. Bản đồ nhỏ góc phải cũng nhấp được để đi.
  const G = globalThis.Game, M = G.Map;
  const OV = G.Overview = { el: null };
  if (typeof document === 'undefined') return;
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const HW = G.Const.TILE_W / 2, HH = G.Const.TILE_H / 2;
  const say = (t, c) => G.HUD && G.HUD.toast ? G.HUD.toast(t, c) : null;
  // nhân vật tự đi tới ô (x, y) trên bản đồ đang đứng (đi xa được: tìm lại đường mỗi chặng)
  OV.walkTo = function (t) {
    const S = G.Main && G.Main.state, m = M.current; if (!S || !S.player || !m || !t) return false;
    if (t.x < 0 || t.y < 0 || t.x >= m.w || t.y >= m.h) { say('Chỗ đó nằm ngoài bản đồ.', '#ffd24a'); return false; }
    if (G.Combat) { G.Combat.state.auto = false; G.Combat.state.target = null; }
    const r = G.Nav.goTo(S, { mapId: S.mapId, tile: { x: t.x, y: t.y }, label: `điểm (${t.x}, ${t.y})`, reach: 1 });
    if (!r.ok) say(r.reason === 'dead' ? 'Bạn đang trọng thương, chưa thể đi.' : r.reason === 'dungeon' ? 'Đang ở phó bản, hãy ra khỏi phó bản trước.' : 'Không đi được tới đó.', '#ffd24a');
    return r.ok;
  };
  let cv = null, view = null, drag = null, raf = 0;
  const fit = (sc, w, h) => { const z = Math.min(w / sc.cv.width, h / sc.cv.height) * 0.96; return { z, ox: (w - sc.cv.width * z) / 2, oy: (h - sc.cv.height * z) / 2 }; };
  const toScr = (sc, x, y) => ({ x: view.ox + ((x - y) * HW - sc.minX) * sc.S * view.z, y: view.oy + (x + y + 1) * HH * sc.S * view.z });
  const toTile = (sc, qx, qy) => M.worldToTile((qx - view.ox) / view.z / sc.S + sc.minX, (qy - view.oy) / view.z / sc.S);
  function draw() {
    raf = 0; if (!OV.el) return; const sc = M.sceneBitmap(), c = cv.getContext('2d'), d = Math.min(2, globalThis.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#050403'; c.fillRect(0, 0, w, h); if (!sc) return;
    if (!view || view.cv !== sc.cv) view = Object.assign(fit(sc, w, h), { cv: sc.cv });
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(sc.cv, view.ox, view.oy, sc.cv.width * view.z, sc.cv.height * view.z);
    const S = G.Main.state, m = M.current, dot = (x, y, r, col, ring) => { const q = toScr(sc, x + 0.5, y + 0.5); c.beginPath(); c.arc(q.x, q.y, r, 0, 7); if (ring) { c.strokeStyle = col; c.lineWidth = 2; c.stroke(); } else { c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 1; c.stroke(); } };
    for (const pt of m.portals || []) dot(pt.x, pt.y, 6, '#6ab0ff', true);
    for (const n of S.npcs || []) dot(n.tile.x, n.tile.y, 3.5, '#ffe14a');
    for (const b of S.bots || []) if (b.isParty) dot(b.pos.x - 0.5, b.pos.y - 0.5, 3, M.MM_COLORS.party);
    const wp = G.Nav.waypoint(S); if (wp) dot(wp.x, wp.y, 6, Math.floor(Date.now() / 350) % 2 ? '#ffe14a' : '#ff6a1a');
    if (G.Camera && G.Camera.w) { const k = sc.S * view.z, cm = G.Camera; c.strokeStyle = 'rgba(220,240,120,.9)'; c.lineWidth = 1.5; c.strokeRect(view.ox + (cm.x - cm.w / 2 - sc.minX) * k, view.oy + (cm.y - cm.h / 2) * k, cm.w * k, cm.h * k); }
    const p = S.player; if (p) { const q = toScr(sc, p.pos.x, p.pos.y); c.beginPath(); c.arc(q.x, q.y, 6, 0, 7); c.fillStyle = '#e8281c'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); }
    if (OV.hover) { const t = OV.hover, ok = t.x >= 0 && t.y >= 0 && t.x < m.w && t.y < m.h; OV.el.querySelector('.ovc').textContent = ok ? `Ô (${t.x}, ${t.y})${M.isWalkable(t.x, t.y) ? '' : ' · không đi vào được, sẽ tới chỗ gần nhất'}` : ''; }
    raf = requestAnimationFrame(draw);
  }
  OV.open = function () {
    if (OV.el || !M.current) return; OV.el = el('div', 'ovw'); document.body.appendChild(OV.el); view = null; OV.hover = null;
    const top = el('div', 'ovt frame', OV.el); el('b', '', top, '🗺 Toàn cảnh: ' + (M.current.name || ''));
    el('span', '', top, 'Lăn chuột: phóng to / thu nhỏ · giữ chuột kéo: dời · nhấp: nhân vật tự đi tới đó · N / Esc: đóng'); el('span', 'ovc', top);
    const fitb = el('button', 'gbtn sm', top, '⤢ Vừa khung'); fitb.onclick = () => { view = null; };
    const x = el('button', 'gbtn sm', top, '✕ Đóng'); x.onclick = OV.close;
    cv = el('canvas', 'ovcv', OV.el);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (!view) return; const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, f = e.deltaY < 0 ? 1.2 : 1 / 1.2, z = Math.max(0.05, Math.min(8, view.z * f)), k = z / view.z; view.ox = mx - (mx - view.ox) * k; view.oy = my - (my - view.oy) * k; view.z = z; }, { passive: false });
    cv.addEventListener('mousedown', e => { if (e.button === 0) drag = { x: e.clientX, y: e.clientY, ox: view ? view.ox : 0, oy: view ? view.oy : 0, moved: false }; e.preventDefault(); e.stopPropagation(); });
    cv.addEventListener('mousemove', e => { const sc = M.sceneBitmap(), r = cv.getBoundingClientRect(); if (sc && view) OV.hover = toTile(sc, e.clientX - r.left, e.clientY - r.top);
      if (drag && view) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 4) drag.moved = true; if (drag.moved) { view.ox = drag.ox + dx; view.oy = drag.oy + dy; } } });
    cv.addEventListener('mouseup', e => { const d = drag; drag = null; if (!d || d.moved || !view) return; const sc = M.sceneBitmap(), r = cv.getBoundingClientRect(); if (sc) OV.walkTo(toTile(sc, e.clientX - r.left, e.clientY - r.top)); });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    draw();
  };
  OV.close = function () { if (!OV.el) return; OV.el.remove(); OV.el = null; drag = null; if (raf) cancelAnimationFrame(raf); raf = 0; };
  OV.toggle = () => (OV.el ? OV.close() : OV.open());
  // phím N bật/tắt, Esc đóng (bắt trước game để không lọt phím xuống nhân vật)
  window.addEventListener('keydown', e => {
    const a = document.activeElement, typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
    if (typing) return;
    if (e.code === 'KeyN' && !e.ctrlKey && !e.metaKey && !e.altKey) { OV.toggle(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (OV.el && e.key === 'Escape') { OV.close(); e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  // bản đồ nhỏ: nhấp để đi tới chỗ đó
  OV.hookMinimap = function (canvas) {
    canvas.style.cursor = 'pointer'; canvas.title = 'Nhấp để nhân vật tự đi tới chỗ đó · N: xem toàn cảnh';
    canvas.addEventListener('click', e => {
      const S = G.Main && G.Main.state, p = S && S.player, b = G.HUD && G.HUD.mmBox; if (!p || !b || !M.current) return;
      const r = canvas.getBoundingClientRect(), t = M.minimapTile(b.w, b.h, { x: p.pos.x, y: p.pos.y }, M.mmScale(innerWidth, innerHeight), e.clientX - r.left, e.clientY - r.top);
      OV.walkTo(t);
    });
  };
})();
