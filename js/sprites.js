(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const S = G.Sprites = {};
  const imgs = {};       // skin -> HTMLImageElement | {width,height} (đã nạp) | null
  const meta = skin => (G.Data.Sprites || {})[skin] || null;
  const mod = (n, m) => ((n % m) + m) % m;
  // ---- nạp ảnh (không làm gì khi chạy ngoài trình duyệt) ----
  S.load = function (skin) {
    const m = meta(skin); if (!m || imgs[skin] !== undefined || typeof Image === 'undefined') return;
    const im = new Image(); imgs[skin] = null; im.onload = () => { imgs[skin] = im; }; im.onerror = () => { imgs[skin] = undefined; }; im.src = m.file;
  };
  S.ready = skin => !!imgs[skin];
  S._inject = (skin, v) => { imgs[skin] = v; };   // dùng cho test
  // ---- chọn trang phục ----
  S.skinFor = function (e) {
    if (!e || !e.isPlayer) return null;
    if (e.look && e.look.outfit === 'thieulam') return 'thieulam';
    return e.sect === 'thieulam' ? 'thieulam' : null;
  };
  S.rect = function (skin, dir, frame) {
    const m = meta(skin); if (!m) return null;
    return { sx: mod(frame, m.cols) * m.frameW, sy: mod(dir, m.rows) * m.frameH, sw: m.frameW, sh: m.frameH };
  };
  // ---- tư thế: khung hình + nghiêng người / nhún theo trạng thái Anim ----
  S.pose = function (st, dir, t, skin) {
    const m = meta(skin || 'thieulam'), idle = m.idle[mod(dir, m.rows)];
    switch (st.name) {
      case 'walk': return { frame: Math.floor(t * m.fps) % m.cols, lean: 0, squash: 1 };
      case 'attack': case 'cast': return { frame: Math.min(m.cols - 1, Math.floor(U.clamp(st.p, 0, 1) * m.cols)), lean: Math.sin(U.clamp(st.p, 0, 1) * Math.PI) * 0.14, squash: 1 - Math.sin(U.clamp(st.p, 0, 1) * Math.PI) * 0.04 };
      default: return { frame: idle, lean: 0, squash: 1 + Math.sin(t * 2) * 0.012 };   // thở nhẹ khi đứng yên
    }
  };
  // Vẽ với gốc toạ độ ở chân nhân vật. Trả về false nếu ảnh chưa sẵn sàng.
  S.draw = function (ctx, skin, dir, pose, o) {
    const m = meta(skin), im = imgs[skin]; if (!m || !im) return false;
    const r = S.rect(skin, dir, pose.frame), k = m.drawScale, lift = (o && o.lift) || 0;
    ctx.save(); ctx.translate(0, -lift);
    if (pose.lean || pose.squash !== 1) { ctx.rotate(pose.lean * ((o && o.leanDir) || 1)); ctx.scale(1, pose.squash); }
    ctx.drawImage(im, r.sx, r.sy, r.sw, r.sh, -m.footX * k, -m.footY * k, m.frameW * k, m.frameH * k);
    ctx.restore(); return true;
  };
  S.height = skin => { const m = meta(skin); return m ? m.footY * m.drawScale : 0; };
})();
