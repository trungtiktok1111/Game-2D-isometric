(function () {
  const G = globalThis.Game;
  const H = G.HUD = { chatTab: 'tonghop', quests: { kills: 0, bossKills: 0, dailyDone: false, bossDone: false, loginClaimed: false } };
  const $ = id => document.getElementById(id);
  function el(tag, cls, parent, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  const setText = (n, t) => { if (n._t !== t) { n._t = t; n.textContent = t; } };
  const act = (a) => G.Events.emit('ui', { action: a });
  const R = {};
  let acc = { buffs: 0, party: 0, mini: 0, quest: 0 };

  function bar(parent, cls) { const b = el('div', 'bar ' + cls, parent); const i = el('i', '', b); const t = el('b', '', b); return { b, i, t }; }

  H.init = function () {
    const hud = $('hud'); R.lv = el('span', 'lv', hud, 'Cấp 1'); const bars = el('div', 'bars', hud);
    R.hp = bar(bars, 'hp'); R.mp = bar(bars, 'mp'); R.sp = bar(bars, 'sp'); R.xp = bar(bars, 'xp'); R.rank = el('span', 'rank', hud, 'Hạng ?');
    const lan = $('lantern'); el('div', 'cap t', lan); el('div', 'body', lan); el('div', 'cap b', lan); el('div', 'tas', lan);
    el('span', '', $('badge'), '18+');
    // top buttons
    for (const [e, t, a] of [['📅', '7 Ngày', 'daily'], ['🏪', 'Cửa Hàng', 'panel:shop'], ['💎', 'Kỳ Trân Các', 'panel:shop:1']]) {
      const b = el('button', 'rbtn', $('topbtns')); el('span', 'e', b, e); el('span', '', b, t); b.onclick = () => act(a);
    }
    { const A = G.Audio, b = el('button', 'rbtn', $('topbtns')), ic = el('span', 'e', b, ''), lb = el('span', '', b, 'Âm thanh');
      const sync = () => { ic.textContent = A.settings().muted ? '🔇' : '🔊'; }; sync();
      b.onclick = () => { A.setSettings({ muted: !A.settings().muted }); A.saveSettings(); A.unlock(); sync(); if (!A.settings().muted) A.play('click'); }; H.syncSound = sync; lb.title = 'Bật/tắt âm thanh'; }
    // minimap
    const mm = $('minimap'); const wrap = el('div', 'mw', mm); R.mmCanvas = el('canvas', '', wrap); if (G.Overview && G.Overview.hookMinimap) G.Overview.hookMinimap(R.mmCanvas); R.mapName = el('span', 'mn', wrap, ''); R.mapTime = el('span', 'mtime', wrap, ''); H.mmSet(mmBig()); H.applyHid();   // tên bản đồ nằm đè lên cảnh như Võ Lâm
    const mb = el('div', 'mb', mm); R.coord = el('span', '', mb, '0/0'); const bt = el('span', 'mbb', mb);
    const zoom = el('button', 'gbtn mi', bt, '⛶'); zoom.title = 'Phóng to / thu nhỏ bản đồ nhỏ (nhìn được rộng gấp đôi)'; zoom.onclick = () => { const b = !mmBig(); try { globalThis.localStorage.setItem('vltk_mm_big', b ? '1' : '0'); } catch (e) { /* không lưu được */ } H.mmSet(b); };
    const mh = el('button', 'gbtn mi mh', bt, '–'); mh.title = 'Ẩn / hiện bản đồ'; mh.onclick = () => H.toggleHide('mini');
    const ovb = el('button', 'gbtn mi', bt, '🗺'); ovb.title = 'Xem toàn cảnh bản đồ (N) — nhấp vào đâu thì tự đi tới đó'; ovb.onclick = () => G.Overview.toggle();
    const find = el('button', 'gbtn', bt, 'Tìm'); find.onclick = () => act('panel:guide');
    $('party').addEventListener('click', e => { if (e.target.closest('.pt')) { H.toggleHide('party'); H.renderParty(G.Main.state.player, G.Main.state.bots || []); } });
    $('quest').addEventListener('click', e => { if (e.target.closest('.qt')) { H.toggleHide('quest'); H.renderQuests(G.Main.state.player); } });
    // right strip
    { const hb = el('button', '', $('strip'), '👁'); hb.id = 'hidebtn'; hb.title = 'Ẩn / hiện các khung chữ (chat, tổ đội, nhiệm vụ)'; hb.onclick = () => H.toggleHideText(); R.hideBtn = hb; }
    for (const [e, a, tip] of [['🎁', 'daily', 'Quà đăng nhập'], ['🔥', 'travel:bacthaonguyen', 'Đến nơi có Boss'], ['📜', 'toggleQuest', 'Nhiệm vụ'], ['🏆', 'panel:guide', 'Sơn Hà Xã Tắc'], ['🛡', 'panel:character', 'Nhân vật'], ['⭐', 'panel:skills', 'Kỹ năng']]) {
      const b = el('button', '', $('strip'), e); b.title = tip; b.onclick = () => act(a);
    }
    // chat
    const chat = $('chat'); const grip = el('div', 'grip', chat); grip.title = 'Kéo lên/xuống để chỉnh độ cao khung chat'; H.chatGrip(chat, grip); R.msgs = el('div', 'msgs', chat); const tabs = el('div', 'tabs', chat); R.tabs = {};
    for (const c of G.Chat.CHANNELS) { const b = el('button', c.id === H.chatTab ? 'on' : '', tabs, c.label); b.onclick = () => H.setTab(c.id); R.tabs[c.id] = b; }
    { const cz = el('button', 'cz', tabs, '▾'); cz.title = 'Ẩn / hiện khung chat'; cz.onclick = () => H.toggleHide('chat'); }
    const inp = el('div', 'inp', chat); R.input = el('input', '', inp); R.input.placeholder = 'Nhấn Enter để chat…'; R.input.maxLength = 120;
    R.input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const t = R.input.value.trim(); if (t) G.Events.emit('chatSend', { channel: H.chatTab, text: t }); R.input.value = ''; R.input.blur(); } if (e.key === 'Escape') R.input.blur(); });
    const send = el('button', 'gbtn', inp, '➤'); send.onclick = () => { const e = new KeyboardEvent('keydown', { key: 'Enter' }); R.input.dispatchEvent(e); };
    G.Events.on('chat', m => {
      if (m.channel === H.chatTab || (m.system && (H.chatTab === 'tonghop' || m.notice))) addLine(m);
      else if (R.tabs[m.channel]) R.tabs[m.channel].classList.add('new');
    });
    H.renderChat();
    // skillbar
    const sb = $('skillbar'); R.slots = [];
    const menu = el('div', 'menu', sb); R.mini = {};
    const mini = menu;
    // ô biểu tượng trong assets/ui/menu-icons.webp (lưới 4×4) theo hành động; nút không có (chạy nước rút, phi thân, cài đặt) giữ emoji để không lặp hình
    const IC = { toggleAuto: 0, toggleLoot: 1, mount: 2, 'potion:hp': 3, 'potion:mp': 4, 'panel:inventory': 5, 'panel:character': 6, 'panel:skills': 7, 'panel:guide': 8, 'panel:assist': 9, 'panel:shop': 10, 'panel:market': 11, siege: 12, 'panel:pet': 13, 'panel:achieve': 14, 'panel:guild': 15 };
    for (const [e, a, tip] of [['⚔', 'toggleAuto', 'Tự động đánh (H)'], ['🧲', 'toggleLoot', 'Tự nhặt (Alt+Space)'], ['🐎', 'mount', 'Cưỡi ngựa (Z)'], ['🧪', 'potion:hp', 'Dùng Kim Sang Dược (F1)'], ['🍶', 'potion:mp', 'Dùng Hồi Khí Tán (F2)'], ['🏃', 'sprint', 'Chạy nước rút (giữ Shift hoặc bấm bật tắt) — tốn thể lực'], ['🪽', 'leap', 'Phi thân (X): vọt 4 ô theo hướng đi — tốn 30 thể lực']]) { const b = el('button', 'mic', mini, e); b.title = tip; if (IC[a] != null) b.dataset.ic = IC[a]; b.onclick = () => act(a); R.mini[a] = b; }
    el('span', 'sep', menu);
    for (const [e, a, tip] of [['🎒', 'panel:inventory', 'Túi (I)'], ['🧍', 'panel:character', 'Nhân vật (C)'], ['📖', 'panel:skills', 'Kỹ năng (K)'], ['🗺', 'panel:guide', 'Sơn Hà Xã Tắc (M)'], ['🤖', 'panel:assist', 'Trợ Thủ (J)'], ['🛒', 'panel:shop', 'Cửa hàng (B)'], ['⚖', 'panel:market', 'Chợ giao dịch (T)'], ['🏰', 'siege', 'Chiến trường (P)'], ['🐾', 'panel:pet', 'Thú cưng (O)'], ['🏆', 'panel:achieve', 'Thành tựu & xếp hạng (Y)'], ['👥', 'panel:guild', 'Bang hội (G)'], ['⚙', 'panel:settings', 'Cài đặt']]) { const b = el('button', 'mic', menu, e); b.title = tip; if (IC[a] != null) b.dataset.ic = IC[a]; b.onclick = () => act(a); }
    const pot = el('div', 'group', sb); R.pot = {};
    for (const [k, id, a] of [['F1', 'hp_potion', 'potion:hp'], ['F2', 'mp_potion', 'potion:mp']]) { const s = el('button', 'slot has', pot); el('span', 'k', s, k); G.ArtIcons.apply(el('span', 'ic', s, G.Data.Items[id].icon), G.Data.Items[id]); R.pot[id] = el('span', 'n', s, '0'); s.onclick = () => act(a); }
    const grp = el('div', 'group', sb);
    for (let i = 0; i < 9; i++) {
      const s = el('button', 'slot', grp); s.dataset.i = i; const k = el('span', 'k', s, String(i + 1)); const ic = el('span', 'ic', s); const n = el('span', 'n', s); const cd = el('span', 'cd', s); const cdt = el('span', 'cdt', s);
      s.onclick = () => act('skill:' + i); s.addEventListener('mouseenter', ev => H.tipSkill(i, ev)); s.addEventListener('mouseleave', () => H.hideTip());
      R.slots.push({ s, ic, n, cd, cdt, id: undefined });
    }
    R.bigAuto = el('button', 'big', sb, '⚔'); el('small', '', R.bigAuto, 'Auto H'); R.bigAuto.onclick = () => act('toggleAuto');
    R.bigMount = el('button', 'big', sb, '🐎'); el('small', '', R.bigMount, 'Cưỡi Z'); R.bigMount.onclick = () => act('mount');
    R.bossName = el('div', 'bn', $('bossbar')); const bb = el('div', 'bb', $('bossbar')); R.bossFill = el('i', '', bb); R.bossTxt = el('b', '', bb);
    G.Events.on('levelup', e => H.toast(`Chúc mừng! Bạn đã đạt cấp ${e.level}.`, '#ffd24a'));
  };

  function addLine(m) {
    const d = el('div', '', R.msgs); d.style.color = m.color || '#eee';
    if (m.system) d.textContent = '❗Thông báo: ' + m.text;
    else {
      const s = el('span', 'pre', d); s.style.color = '#8fd0ff'; s.appendChild(document.createTextNode('['));
      const who = n => { const w = el('span', 'cn', s, n); w.title = 'Nhấp để xem thông tin và trang bị'; w.onclick = () => G.Events.emit('inspect', { name: n }); };
      if (m.to) { if (G.Chat.me && m.sender === G.Chat.me.name) { s.appendChild(document.createTextNode('Bạn → ')); who(m.to); } else { who(m.sender); s.appendChild(document.createTextNode(' → bạn')); } } else who(m.sender);
      s.appendChild(document.createTextNode('] ')); d.appendChild(document.createTextNode(m.text));
    }
    while (R.msgs.childNodes.length > 120) R.msgs.removeChild(R.msgs.firstChild);
    R.msgs.scrollTop = R.msgs.scrollHeight;
  }
  H.renderChat = function () { R.msgs.textContent = ''; for (const m of G.Chat.get(H.chatTab).slice(-60)) addLine(m); };
  const HINT = { mat: 'Nhắn riêng: tên nội dung (hoặc /w tên nội dung)', ten: '@tên nội dung — nhắc tên người trong bản đồ', banghoi: 'Chat với bang hội…', monphai: 'Chat với môn phái…' };
  H.setTab = function (id) { H.chatTab = id; for (const k in R.tabs) R.tabs[k].className = k === id ? 'on' : ''; R.input.placeholder = HINT[id] || 'Nhấn Enter để chat… (/help xem lệnh)'; H.renderChat(); };
  // kéo mép trên khung chat để dài ra / ngắn lại (khung neo ở đáy nên dài ra là lên trên), nhớ độ cao
  const CHKEY = 'vltk_chat_h', clampH = h => Math.round(Math.max(64, Math.min(globalThis.innerHeight * 0.7, h)));
  H.chatGrip = function (chat, grip) {
    const set = (h, save) => { h = clampH(h); chat.style.height = h + 'px'; if (save) try { globalThis.localStorage.setItem(CHKEY, String(h)); } catch (e) { /* không lưu được */ } };
    try { const v = +globalThis.localStorage.getItem(CHKEY); if (v) set(v); } catch (e) { /* bỏ qua */ }
    grip.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); const y0 = e.clientY, h0 = chat.getBoundingClientRect().height; try { grip.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
      const mv = ev => set(h0 + (y0 - ev.clientY)), up = ev => { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); set(h0 + (y0 - ev.clientY), true); };
      grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    });
    globalThis.addEventListener('resize', () => { if (chat.style.height) set(parseFloat(chat.style.height)); });
  };
  H.focusChat = () => { if (H.hid.chat) H.toggleHide('chat', false); R.input.focus(); };
  // ---- ẩn/hiện các khung (chat, tổ đội, nhiệm vụ, bản đồ nhỏ), nhớ trạng thái ----
  const HKEY = 'vltk_hud_hide', loadHid = () => { try { return JSON.parse(globalThis.localStorage.getItem(HKEY) || '{}') || {}; } catch (e) { return {}; } };
  H.hid = loadHid();
  H.applyHid = function () {
    for (const k of ['chat', 'party', 'quest', 'mini']) document.body.classList.toggle('hid-' + k, !!H.hid[k]);
    document.documentElement.style.setProperty('--mmh', (H.hid.mini ? 0 : (H.mmBox ? H.mmBox.h : 100)) + 'px');
    if (R.hideBtn) R.hideBtn.classList.toggle('on', !!(H.hid.chat && H.hid.party && H.hid.quest));
  };
  H.toggleHide = function (k, v) { H.hid[k] = v === undefined ? !H.hid[k] : !!v; try { globalThis.localStorage.setItem(HKEY, JSON.stringify(H.hid)); } catch (e) { /* không lưu được */ } H.applyHid(); };
  H.toggleHideText = function () { const all = H.hid.chat && H.hid.party && H.hid.quest, v = !all; for (const k of ['chat', 'party', 'quest']) H.hid[k] = v; H.toggleHide('chat', v); };
  H.whisperTo = function (name) { H.setTab('mat'); R.input.value = name + ' '; R.input.focus(); };
  H.chatFocused = () => document.activeElement === R.input;

  H.toast = function (text, color) {
    const t = el('div', 'toast', $('toasts'), text); if (color) t.style.color = color; setTimeout(() => t.remove(), 3500);
    while ($('toasts').childNodes.length > 4) $('toasts').removeChild($('toasts').firstChild);
  };
  H.showLoading = function (text, ms, done) {
    const L = $('loading'); L.style.display = 'flex'; L.querySelector('.lt').textContent = text; const i = L.querySelector('i'); i.style.transition = 'none'; i.style.width = '0'; void i.offsetWidth; i.style.transition = `width ${ms}ms linear`; i.style.width = '100%';
    setTimeout(() => { L.style.display = 'none'; if (done) done(); }, ms);
  };
  H.tip = function (title, lines, x, y, cls) {
    const t = $('tooltip'); t.textContent = ''; el('div', 'tt', t, title);
    for (const l of lines) { const d = el('div', 'l', t, l); if (l.startsWith('Thuộc tính Ngũ hành')) d.className = 'el'; if (l.startsWith('Yêu cầu')) d.className = 'req'; }
    t.style.display = 'block'; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.min(x + 14, innerWidth - w - 6) + 'px'; t.style.top = Math.min(y + 14, innerHeight - h - 6) + 'px';
  };
  H.hideTip = () => { $('tooltip').style.display = 'none'; };
  H.tipSkill = function (i, ev) {
    const p = H.player, id = p && p.skillBar[i]; if (!id) return; const s = G.Data.Skills[id];
    H.tip(s.name, [`Cấp ${p.learnedSkills[id]}/${s.maxRank}`, `Nội lực: ${s.mpCost}`, `Hồi chiêu: ${s.cooldown.toFixed(1)}s`, `Sát thương: x${s.dmgMult.toFixed(2)}`, s.element ? 'Thuộc tính Ngũ hành: ' + G.Data.Elements[s.element] : 'Không thuộc tính', 'Tầm đánh: ' + s.range], ev.clientX, ev.clientY);
  };

  H.setBoss = function (state) {
    const b = $('bossbar'); if (!state.active) { b.style.display = 'none'; return; }
    b.style.display = 'block'; setText(R.bossName, `🎯 ${state.name}  Lv.${state.level}`);
    const r = state.hp / state.maxHp; R.bossFill.style.width = (r * 100) + '%'; setText(R.bossTxt, `${Math.ceil(state.hp).toLocaleString('vi-VN')} / ${state.maxHp.toLocaleString('vi-VN')}  (${(r * 100).toFixed(1)}%)`);
  };

  H.update = function (p, dt, ctx) {
    H.player = p; const mh = p.maxHp(), mm = p.maxMp(), need = G.Entities.expToNext(p.level);
    setText(R.lv, 'Cấp ' + p.level);
    R.hp.i.style.width = (100 * G.Util.clamp(p.hp / mh, 0, 1)) + '%'; setText(R.hp.t, `${Math.max(0, Math.ceil(p.hp))}/${mh}`);
    R.mp.i.style.width = (100 * G.Util.clamp(p.mp / mm, 0, 1)) + '%'; setText(R.mp.t, `${Math.ceil(p.mp)}/${mm}`);
    R.sp.i.style.width = p.stamina + '%'; setText(R.sp.t, `${Math.ceil(p.stamina)}/100`);
    const xr = p.level >= G.Const.MAXLV ? 1 : p.exp / need; R.xp.i.style.width = (xr * 100) + '%'; setText(R.xp.t, (xr * 100).toFixed(0) + '%');
    const C = G.Combat.state;
    R.bigAuto.classList.toggle('on', C.auto); R.mini.toggleAuto.classList.toggle('on', C.auto); R.mini.toggleLoot.classList.toggle('on', C.autoLoot); R.mini.mount.classList.toggle('on', p.mounted); R.mini.sprint.classList.toggle('on', !!p.sprint); R.bigMount.classList.toggle('on', p.mounted);
    $('autotext').style.display = C.auto ? 'block' : 'none'; $('autotext').style.top = (ctx && ctx.autoTextY ? ctx.autoTextY : 40) + (ctx && ctx.autoTextY ? 'px' : '%');
    for (const id in R.pot) setText(R.pot[id], String(G.Inventory.count(p, id)));
    R.slots.forEach((sl, i) => {
      const id = p.skillBar[i];
      if (sl.id !== id) { sl.id = id; sl.ic.textContent = id ? G.Data.Skills[id].icon : ''; sl.ic.className = 'ic'; sl.ic.style.backgroundImage = ''; if (id) G.ArtIcons.apply(sl.ic, G.Data.Skills[id]); sl.s.className = 'slot' + (id ? ' has el-' + (G.Data.Skills[id].element || 'none') : ''); }
      if (id) { const s = G.Data.Skills[id], cd = G.Skills.cooldownOf(id); sl.cd.style.height = (100 * cd / s.cooldown) + '%'; setText(sl.cdt, cd > 0 ? cd.toFixed(1) : ''); setText(sl.n, 'R' + p.learnedSkills[id]); sl.s.classList.toggle('noweapon', !G.Skills.weaponOk(p, s)); } else { sl.cd.style.height = 0; setText(sl.cdt, ''); setText(sl.n, ''); }
    });
    setText(R.coord, `${p.tile.x}/${p.tile.y}`); setText(R.mapName, G.Map.areaLabel(p.tile)); setText(R.mapTime, new Date().toTimeString().slice(0, 5));
    acc.buffs += dt; acc.party += dt; acc.mini += dt; acc.quest += dt;
    if (acc.buffs > 0.25) { acc.buffs = 0; H.renderBuffs(p); }
    if (acc.party > 0.5 && ctx) { acc.party = 0; H.renderParty(p, ctx.bots || []); const ci = G.Panels && G.Panels.state.charinfo; if (G.Panels && G.Panels.isOpen('charinfo') && ci && ci.live) ci.live(); }
    if (acc.mini > 0.2 && ctx) { acc.mini = 0; H.renderMinimap(p, ctx); }
    if (acc.quest > 0.5) { acc.quest = 0; H.renderQuests(p); }
    H.setBoss(G.Boss.state);
  };
  H.renderBuffs = function (p) {
    const box = $('buffs'); box.textContent = '';
    const list = p.buffs.map(b => ({ icon: b.icon, t: Math.ceil(b.remaining) + 's' })).concat(p.mounted ? [{ icon: '🐎', t: '∞' }] : []).concat(G.Status ? G.Status.list(p).map(x => ({ icon: x.icon, t: Math.ceil(x.t) + 's', bad: x.name })) : []);
    if (!list.length) { const b = el('div', 'buff frame', box, 'N/A'); b.style.fontSize = '9px'; return; }
    for (const x of list) { const b = el('div', 'buff frame' + (x.bad ? ' bad' : ''), box, x.icon); if (x.bad) b.title = x.bad; el('small', '', b, x.t); }
  };
  H.renderParty = function (p, bots) {
    const box = $('party'); box.textContent = ''; const col = { Tong: '#3b6fd4', Kim: '#b3382c' }, ms = G.Party ? G.Party.members(p) : [];
    el('div', 'pt', box, `Tổ Đội ${ms.length + 1}/${G.Party ? G.Party.MAX + 1 : 5} ${H.hid.party ? '▸' : '▾'}`).title = 'Ẩn / hiện danh sách';
    if (!ms.length) { el('div', 'pe', box, 'Chưa có tổ đội. Nhấp tên người trong chat hoặc trên bản đồ để mời.'); return; }
    for (const mem of ms) {
      const b = bots.find(x => x.isParty && x.name === mem.name), m = el('div', 'm', box); m.title = 'Nhấp để xem vị trí và trang bị';
      m.onclick = () => { H.pingPlayer(mem.name); G.Events.emit('inspect', { name: mem.name }); };
      const av = el('div', 'av', m, mem.name[0]); av.style.background = G.Guild.colorFor(mem) !== '#cfcfcf' ? G.Guild.colorFor(mem) : col[mem.faction]; const r = el('div', '', m);
      el('div', 'nm', r, `${mem.name} Lv${mem.level}`); const pb = el('div', 'pb', r); const i = el('i', '', pb); i.style.width = b ? (100 * G.Util.clamp(b.hp / b.maxHp, 0, 1)) + '%' : '100%';
      if (!b || mem.eta > 0) el('div', 'lc', r, mem.eta > 0 ? `Đang tới (${Math.ceil(mem.eta)}s)` : `Ở ${G.Data.Maps[mem.mapId].name}`);
    }
  };
  // chấm sáng nhấp nháy trên bản đồ nhỏ để chỉ chỗ một người
  H.pingPlayer = function (name) { H.ping = { name, until: Date.now() + 8000 }; };
  // Bản đồ nhỏ: khung thường ~1/4 chiều rộng màn hình, tầm nhìn 1,5 lần màn game; khung lớn 1,5 lần khung thường; tỉ lệ bản đồ giữ nguyên nên khung lớn nhìn được rộng gấp đôi.
  const mmBig = () => { try { return globalThis.localStorage.getItem('vltk_mm_big') === '1'; } catch (e) { return false; } };
  H.mmSet = function (big) {
    const { w, h } = G.Map.mmSize(big, innerWidth, innerHeight), d = Math.min(2, globalThis.devicePixelRatio || 1); H.mmBox = { w, h, d, big };
    R.mmCanvas.width = Math.round(w * d); R.mmCanvas.height = Math.round(h * d); R.mmCanvas.style.width = w + 'px'; R.mmCanvas.style.height = h + 'px';
    document.getElementById('minimap').style.width = (w + 8) + 'px'; document.documentElement.style.setProperty('--mmw', w + 'px'); H.applyHid(); document.body.classList.toggle('mmbig', !!big); if (G.Map.current && G.Main && G.Main.state && G.Main.state.player) H.renderMinimap(G.Main.state.player, G.Main.state);
  };
  H.mmDraw = function (c, mk, p) { const b = H.mmBox; c.setTransform(b.d, 0, 0, b.d, 0, 0); G.Map.drawMinimap(c, b.w, b.h, mk, { x: p.pos.x, y: p.pos.y }, G.Map.mmScale(innerWidth, innerHeight), G.Camera && G.Camera.w ? G.Camera : null); };
  H.renderMinimap = function (p, ctx) {
    const c = R.mmCanvas.getContext('2d'), m = G.Map.current, mk = [];
    for (const d of ctx.drops || []) mk.push({ x: d.tile.x, y: d.tile.y, color: '#ffd24a', size: 2 });
    for (const x of ctx.monsters || []) if (x.state !== 'dead') mk.push({ x: x.pos.x, y: x.pos.y, color: G.Map.mmColor(x), size: x.isBoss ? 7 : 2.4 });
    for (const x of ctx.npcs || []) mk.push({ x: x.tile.x, y: x.tile.y, color: '#ffe14a', size: 4 });
    for (const x of ctx.bots || []) mk.push({ x: x.pos.x, y: x.pos.y, color: G.Map.mmColor(x), size: x.isParty ? 4 : 3 });   // đồng đội xanh lá, người chơi khác đỏ
    const pg = H.ping && H.ping.until > Date.now() ? (ctx.bots || []).find(x => x.name === H.ping.name) : null; if (pg && Math.floor(Date.now() / 300) % 2) mk.push({ x: pg.tile.x, y: pg.tile.y, color: '#ffffff', size: 8 });
    for (const x of m.portals) mk.push({ x: x.x, y: x.y, color: '#6ab0ff', size: 5, kind: 'ring' });
    for (const b of (G.PvP.state.active ? G.PvP.state.banners : [])) mk.push({ x: b.x, y: b.y, color: b.faction === 'Tong' ? '#3b8de0' : '#e0453a', size: 6 });
    const wp = G.Nav && G.Nav.waypoint(ctx); if (wp) mk.push({ x: wp.x, y: wp.y, color: Math.floor(Date.now() / 350) % 2 ? '#ffe14a' : '#ff6a1a', size: 7 });
    mk.push({ x: p.pos.x, y: p.pos.y, color: '#ffffff', size: 5, kind: 'arrow', f: p.facing });
    H.mmDraw(c, mk, p);
  };
  H.renderQuests = function (p) {
    const q = $('quest'), Q = H.quests; if (q.dataset.hidden === '1') { q.style.display = 'none'; return; } q.style.display = 'block'; q.textContent = '';
    const t = el('div', 'qt', q); el('span', '', t, 'Nhiệm vụ Theo Dấu'); el('span', '', t, H.hid.quest ? '▸' : '◂'); t.title = 'Ẩn / hiện nội dung';
    const next = Object.keys(G.Dialogue.MILESTONES).map(Number).find(l => !p.milestonesClaimed.includes(l));
    const line = (h, body, ok, nav) => { const d = el('div', 'q' + (nav ? ' link' : ''), q); el('span', 'h', d, h + ': '); el('span', ok ? 'ok' : 'b', d, body); if (nav) { d.title = 'Nhấp để tự đi tới nơi nhận / làm nhiệm vụ'; d.onclick = () => G.Events.emit('navQuest', { id: nav }); } };
    if (next) line('Nhiệm Vụ Tân Thủ', p.level >= next ? `Đã đạt Lv${next}, hãy gặp Lễ Quan nhận thưởng.` : `Đạt Lv${next} rồi nói chuyện với Lễ Quan (${p.level}/${next})`, p.level >= next, '_newbie');
    else line('Nhiệm Vụ Tân Thủ', 'Đã hoàn thành mọi mốc.', true);
    const tr = G.Quests.tracked(p);
    if (!tr.length) line('Nhiệm vụ', 'Gặp Quan Sư ở Sơn Hà Đế Đô để nhận nhiệm vụ.', false, '_none');
    for (const t of tr.concat(G.Party ? G.Party.tracked(p) : []).slice(0, 5)) line(t.name, t.text, t.ready, t.id);
  };
  H.toggleQuest = function () { const q = $('quest'); q.dataset.hidden = q.dataset.hidden === '1' ? '0' : '1'; q.style.display = q.dataset.hidden === '1' ? 'none' : 'block'; };
})();
