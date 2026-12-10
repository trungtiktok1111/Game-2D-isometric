(function () {
  // Nhân vật hoạt ảnh sprite 8 hướng (atlas WebP/PNG theo trạng thái). Không vẽ gì ngoài trình duyệt.
  // Atlas: cột = khung, hàng = 8 hướng theo Anim.dirOf (E,SE,S,SW,W,NW,N,NE). Chân đặt tại (footX, footY).
  const G = globalThis.Game;
  const U = G.Util;
  const S = G.Sprites = {};
  const imgs = {};       // 'skin:state' -> Image | {width,height} (đã nạp) | null (đang nạp) | undefined (lỗi / chưa xin)
  const meta = skin => (G.Data.Sprites || {})[skin] || null;
  const mod = (n, m) => ((n % m) + m) % m;
  const key = (skin, state) => skin + ':' + state;
  // ---- phái / giới tính → skin ----
  S.FAMILIES = [
    { id: 'thieulam', name: 'Thiếu Lâm', genders: [null] }, { id: 'vodang', name: 'Võ Đang', genders: ['nam', 'nu'] },
    { id: 'caibang', name: 'Cái Bang', genders: ['nam', 'nu'] }, { id: 'duongmon', name: 'Đường Môn', genders: ['nam', 'nu'] },
    { id: 'ngudoc', name: 'Ngũ Độc', genders: ['nam', 'nu'] }, { id: 'minhgiao', name: 'Minh Giáo', genders: ['nam', 'nu'] },
    { id: 'conlon', name: 'Côn Lôn', genders: ['nam', 'nu'] }, { id: 'hoason', name: 'Hoa Sơn', genders: ['nam', 'nu'] },
    { id: 'ngamy', name: 'Nga Mi', genders: ['nu'] }, { id: 'como', name: 'Cổ Mộ', genders: ['nu'] }];
  S.GENDER_NAME = { nam: 'Nam', nu: 'Nữ' };
  S.skins = () => Object.keys(G.Data.Sprites || {});
  S.skinId = function (family, gender) {
    const f = S.FAMILIES.find(x => x.id === family); if (!f) return null;
    const g = f.genders.includes(gender) ? gender : f.genders[0]; const id = g ? family + '_' + g : family;
    return meta(id) ? id : null;
  };
  S.familyOf = function (skin) {
    const f = S.FAMILIES.find(x => skin === x.id || skin.startsWith(x.id + '_')); if (!f) return null;
    return { family: f.id, gender: skin === f.id ? null : skin.slice(f.id.length + 1) };
  };
  const BOT_SKINS = ['vodang_nam', 'caibang_nam', 'duongmon_nu', 'ngudoc_nu', 'minhgiao_nam', 'hoason_nu', 'conlon_nam', 'ngamy_nu'];
  // ---- nạp ảnh (không làm gì khi chạy ngoài trình duyệt) ----
  S.load = function (skin, state) {
    const m = meta(skin); if (!m || typeof Image === 'undefined') return;
    for (const st of state ? [state] : ['idle', 'run']) {
      const sm = m.states[st], k = key(skin, st); if (!sm || imgs[k] !== undefined) continue;
      const im = new Image(); imgs[k] = null; im.onload = () => { imgs[k] = im; }; im.onerror = () => { imgs[k] = undefined; }; im.src = sm.file;
    }
  };
  S.preload = skin => { const m = meta(skin); if (m) for (const st of Object.keys(m.states)) S.load(skin, st); };   // người chơi: tải đủ cả đánh / chết
  S.ready = (skin, state) => !!imgs[key(skin, state || 'idle')];
  S._inject = (skin, v, state) => { imgs[key(skin, state || 'idle')] = v; };   // dùng cho test
  // ---- chọn trang phục: chỉ người chơi (theo outfit đã chọn) và bot (cho đám đông đa dạng) ----
  S.skinFor = function (e) {
    if (!e || e.isMonster) return null;
    if (e.isPlayer) {
      const o = e.look && e.look.outfit;
      if (o && o !== 'basic' && meta(o)) return o;
      return !o && e.sect === 'thieulam' ? 'thieulam' : null;   // bản cũ / chơi nhanh: vào Thiếu Lâm thì hiện tăng nhân
    }
    if (e.remote && e.look) { const o = e.look.outfit; return o && o !== 'basic' && meta(o) ? o : null; }   // người chơi thật mặc đúng đồ của họ
    if (e.isBot && e.name) return BOT_SKINS.filter(meta)[(G.Anim.strHash ? G.Anim.strHash(e.name) : e.name.length) % BOT_SKINS.filter(meta).length] || null;
    return null;
  };
  S.rect = function (skin, state, dir, frame) {
    const m = meta(skin), sm = m && m.states[state]; if (!sm) return null;
    return { sx: mod(frame, sm.frames) * sm.frameW, sy: mod(dir, 8) * sm.frameH, sw: sm.frameW, sh: sm.frameH };
  };
  // ---- tư thế theo trạng thái Anim: chọn atlas + khung + nghiêng/nhún ----
  const STRIDE = [0.34, 0.24, 0.07, 0.24, 0.34, 0.24, 0.07, 0.24];   // biên độ bước chân theo hướng: nhìn ngang rõ nhất, nhìn thẳng/lưng gần như không
  const HOP = 9;   // nhịp nhún khi chạy (rad/s) cho skin chưa có cảnh chạy thật
  S.pose = function (st, dir, t, skin) {
    const m = meta(skin || 'thieulam'), p = U.clamp(st.p || 0, 0, 1), has = n => !!m.states[n], at = n => m.states[n];
    const idle = { state: 'idle', frame: Math.floor(t * at('idle').fps) % at('idle').frames, lean: 0, squash: 1 + Math.sin(t * 2) * 0.012, lift: 0 };
    switch (st.name) {
      case 'walk': {
        if (has('run')) return { state: 'run', frame: Math.floor(t * at('run').fps) % at('run').frames, lean: 0, squash: 1, lift: 0 };
        const h = Math.abs(Math.sin(t * HOP));
        return { state: 'idle', frame: 0, lean: Math.sin(t * HOP) * 0.04, squash: 1 + h * 0.04, lift: h * 2.6, stride: Math.sin(t * HOP) * STRIDE[mod(dir, 8)] };   // nhún + chân bước xen kẽ
      }
      case 'attack': case 'cast':
        if (has('attack')) return { state: 'attack', frame: Math.min(at('attack').frames - 1, Math.floor(p * at('attack').frames)), lean: 0, squash: 1, lift: 0 };
        return Object.assign(idle, { lean: Math.sin(p * Math.PI) * 0.14, squash: 1 - Math.sin(p * Math.PI) * 0.04 });
      case 'die':
        if (has('death')) return { state: 'death', frame: Math.min(at('death').frames - 1, Math.floor(p * at('death').frames)), lean: 0, squash: 1, lift: 0 };
        return idle;
      case 'hit': return Object.assign(idle, { lean: -Math.sin(p * Math.PI) * 0.12 });
      default: return idle;
    }
  };
  // Vẽ với gốc toạ độ ở chân nhân vật. Trả về false nếu chưa có ảnh nào dùng được.
  S.draw = function (ctx, skin, dir, pose, o) {
    const m = meta(skin); if (!m) return false;
    let state = pose.state, frame = pose.frame, im = imgs[key(skin, state)];
    if (!im) {                      // atlas trạng thái này chưa tải xong → xin tải, tạm dùng khung đứng yên
      S.load(skin, state); state = 'idle'; frame = 0; im = imgs[key(skin, 'idle')]; if (!im) return false;
    }
    const sm = m.states[state], r = S.rect(skin, state, dir, frame), k = sm.drawScale, lift = ((o && o.lift) || 0) + (pose.lift || 0);
    ctx.save(); ctx.translate(0, -lift);
    if (pose.lean || pose.squash !== 1) { ctx.rotate(pose.lean * ((o && o.leanDir) || 1)); ctx.scale(1, pose.squash); }
    const dx = -sm.footX * k, dy = -sm.footY * k, dw = sm.frameW * k, dh = sm.frameH * k;
    if (pose.stride) {   // nửa trên đứng yên, nửa dưới (từ hông) nghiêng qua lại như bước chân; đường nối không lệch vì độ lệch = 0 tại hông
      const hip = sm.footY * k * -0.40;
      ctx.save(); ctx.beginPath(); ctx.rect(dx - 4, dy - 4, dw + 8, hip - dy + 5.5); ctx.clip(); ctx.drawImage(im, r.sx, r.sy, r.sw, r.sh, dx, dy, dw, dh); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(dx - 4, hip - 1.5, dw + 8, dh + dy - hip + 3.5); ctx.clip(); ctx.transform(1, 0, pose.stride, 1, -pose.stride * hip, 0);
      ctx.drawImage(im, r.sx, r.sy, r.sw, r.sh, dx, dy, dw, dh); ctx.restore();
    } else ctx.drawImage(im, r.sx, r.sy, r.sw, r.sh, dx, dy, dw, dh);
    ctx.restore(); return true;
  };
  S.height = skin => { const m = meta(skin), sm = m && m.states.idle; return sm ? sm.footY * sm.drawScale : 0; };
})();
