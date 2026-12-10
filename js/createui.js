(function () {
  const G = globalThis.Game;
  const UI = G.CreateUI = {};
  function el(tag, cls, parent, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  UI.show = function (onDone, onCancel) {
    const C = G.Create, SP = G.Sprites, st = { name: '', look: C.defaults(), faction: 'Tong', dir: 2, family: 'basic', gender: 'nam' };
    const wrap = el('div', '', document.body); wrap.id = 'create';
    const box = el('div', 'cbox', wrap); el('h2', '', box, 'Tạo Nhân Vật');
    const row = el('div', 'crow', box), cv = el('canvas', '', row); cv.width = 220; cv.height = 260; cv.id = 'cprev';
    const form = el('div', 'cform', row);
    const nl = el('label', '', form, 'Tên hiệp khách'), inp = el('input', '', nl); inp.maxLength = C.NAME_MAX + 4; inp.placeholder = 'Nhập tên…'; inp.id = 'cname';
    const msg = el('div', 'cmsg', form, '');
    const proc = el('div', 'cproc', form);   // chỉ dùng cho kiểu 'Hiệp khách tự chỉnh' (nhân vật sprite có sẵn diện mạo)
    const swatches = (label, list, key) => {
      el('div', 'clab', proc, label); const r = el('div', 'csw', proc);
      list.forEach(c => { const b = el('button', 'sw', r); b.style.background = c; b.title = c; b.onclick = () => { st.look[key] = c; sync(); }; b.dataset.v = c; b.dataset.k = key; });
    };
    el('div', 'clab', proc, 'Kiểu tóc'); const hs = el('div', 'csw', proc);
    for (let i = 0; i < C.STYLES; i++) { const b = el('button', 'gbtn', hs, 'Kiểu ' + (i + 1)); b.onclick = () => { st.look.hairStyle = i; sync(); }; b.dataset.k = 'hairStyle'; b.dataset.v = i; }
    el('div', 'clab', form, 'Môn phái / hình tượng'); const fs0 = el('div', 'csw', form);
    for (const [k, n] of [['basic', 'Hiệp khách (tự chỉnh)']].concat(SP.FAMILIES.map(f => [f.id, f.name]))) { const b = el('button', 'gbtn', fs0, n); b.onclick = () => { st.family = k; sync(); }; b.dataset.k = 'family'; b.dataset.v = k; }
    el('div', 'clab', form, 'Giới tính'); const gs = el('div', 'csw', form);
    for (const k of C.GENDERS) { const b = el('button', 'gbtn', gs, SP.GENDER_NAME[k]); b.onclick = () => { st.gender = k; sync(); }; b.dataset.k = 'gender'; b.dataset.v = k; }
    swatches('Màu tóc', C.HAIR, 'hair'); swatches('Màu áo', C.ROBE, 'robe'); swatches('Màu da', C.SKIN, 'skin');
    el('div', 'clab', form, 'Phe'); const fs = el('div', 'csw', form);
    for (const [k, n] of [['Tong', 'Tống (xanh)'], ['Kim', 'Kim (đỏ)']]) { const b = el('button', 'gbtn', fs, n); b.onclick = () => { st.faction = k; sync(); }; b.dataset.k = 'faction'; b.dataset.v = k; }
    const go = el('button', 'gbtn cbig', box, 'Vào Giang Hồ'); go.id = 'cgo';
    function sync() {
      for (const b of wrap.querySelectorAll('[data-k]')) { const k = b.dataset.k, cur = k === 'faction' ? st.faction : (k === 'family' ? st.family : (k === 'gender' ? st.gender : st.look[k])); b.classList.toggle('on', String(cur) === b.dataset.v); }
      const fam = SP.FAMILIES.find(f => f.id === st.family); proc.style.display = fam ? 'none' : '';
      if (fam && !fam.genders.includes(st.gender)) st.gender = fam.genders.find(Boolean) || st.gender;      // Nga Mi / Cổ Mộ chỉ có nữ
      for (const b of gs.children) b.disabled = !!fam && (fam.genders[0] == null || !fam.genders.includes(b.dataset.v));
      st.look.outfit = st.family === 'basic' ? 'basic' : SP.skinId(st.family, st.gender); st.look.gender = st.gender;
      const sk = st.look.outfit !== 'basic' ? st.look.outfit : null; if (sk) SP.preload(sk);
      const v = C.validateName(inp.value); msg.textContent = inp.value && !v.ok ? C.NAME_MSG[v.reason] : ''; go.disabled = !v.ok;
    }
    inp.oninput = sync; sync();
    let alive = true;
    const draw = () => {
      if (!alive) return; const c = cv.getContext('2d'), t = performance.now() / 1000;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      const g = c.createRadialGradient(110, 200, 10, 110, 200, 110); g.addColorStop(0, 'rgba(255,230,160,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 220, 260);
      const fake = { isPlayer: true, name: inp.value || 'x', look: st.look, equipment: {}, sect: null };
      c.translate(110, 215); const sk = G.Sprites.skinFor(fake);
      if (sk) G.Sprites.load(sk);
      if (sk && G.Sprites.ready(sk)) {   // xem trước lặp: chạy → ra đòn → đứng, bấm vào hình để xoay 8 hướng
        const ph = t % 4.5, name = ph < 2.2 ? 'walk' : ph < 3.1 ? 'attack' : 'idle'; c.scale(2.6, 2.6);
        G.Sprites.draw(c, sk, st.dir, G.Sprites.pose({ name, p: name === 'attack' ? (ph - 2.2) / 0.9 : 0 }, st.dir, t, sk), {});
      } else { c.scale(3.4, 3.4); const V = G.Anim.view(st.dir); c.scale(V.flip, 1); G.Figure.human(c, G.Anim.look(fake), V, { name: 'idle', p: 0 }, t); }
      requestAnimationFrame(draw);
    };
    cv.onclick = () => { st.dir = (st.dir + 1) % 8; };
    draw();
    if (onCancel) { const bk = el('button', 'gbtn', box, 'Quay lại'); bk.id = 'cback'; bk.style.cssText = 'display:block;margin:8px auto 0'; bk.onclick = () => { alive = false; wrap.remove(); onCancel(); }; }
    go.onclick = () => {
      const p = C.make({ name: inp.value, look: st.look, faction: st.faction }); if (!p) { sync(); return; }
      alive = false; wrap.remove(); onDone(p);
    };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !go.disabled) go.click(); });
    setTimeout(() => inp.focus(), 50);
  };
})();
