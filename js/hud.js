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
    const mm = $('minimap'); const mt = el('div', 'mt', mm); R.mapName = el('span', '', mt, ''); R.mapTime = el('span', '', mt, '');
    R.mmCanvas = el('canvas', '', mm); R.mmCanvas.width = 200; R.mmCanvas.height = 124;
    const mb = el('div', 'mb', mm); R.coord = el('span', '', mb, '0/0'); const find = el('button', 'gbtn', mb, 'Tìm'); find.onclick = () => act('panel:guide');
    // right strip
    for (const [e, a, tip] of [['🎁', 'daily', 'Quà đăng nhập'], ['🔥', 'travel:bacthaonguyen', 'Đến nơi có Boss'], ['📜', 'toggleQuest', 'Nhiệm vụ'], ['🏆', 'panel:guide', 'Bản đồ đề xuất'], ['🛡', 'panel:character', 'Nhân vật'], ['⭐', 'panel:skills', 'Kỹ năng']]) {
      const b = el('button', '', $('strip'), e); b.title = tip; b.onclick = () => act(a);
    }
    // chat
    const chat = $('chat'); R.msgs = el('div', 'msgs', chat); const tabs = el('div', 'tabs', chat); R.tabs = {};
    for (const c of G.Chat.CHANNELS) { const b = el('button', c.id === H.chatTab ? 'on' : '', tabs, c.label); b.onclick = () => H.setTab(c.id); R.tabs[c.id] = b; }
    const inp = el('div', 'inp', chat); R.input = el('input', '', inp); R.input.placeholder = 'Nhấn Enter để chat…'; R.input.maxLength = 120;
    R.input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const t = R.input.value.trim(); if (t) G.Events.emit('chatSend', { channel: H.chatTab, text: t }); R.input.value = ''; R.input.blur(); } if (e.key === 'Escape') R.input.blur(); });
    const send = el('button', 'gbtn', inp, '➤'); send.onclick = () => { const e = new KeyboardEvent('keydown', { key: 'Enter' }); R.input.dispatchEvent(e); };
    G.Events.on('chat', m => {
      if (m.channel === H.chatTab || (m.system && H.chatTab === 'tonghop')) addLine(m);
      else if (R.tabs[m.channel]) R.tabs[m.channel].classList.add('new');
    });
    H.renderChat();
    // skillbar
    const sb = $('skillbar'); R.slots = [];
    const menu = el('div', 'menu', sb); R.mini = {};
    const mini = menu;
    for (const [e, a, tip] of [['⚔', 'toggleAuto', 'Tự động đánh (H)'], ['🧲', 'toggleLoot', 'Tự nhặt (Alt+Space)'], ['🐎', 'mount', 'Cưỡi ngựa (Z)'], ['🧪', 'potion:hp', 'Dùng Kim Sang Dược (F1)'], ['🍶', 'potion:mp', 'Dùng Hồi Khí Tán (F2)']]) { const b = el('button', 'mic', mini, e); b.title = tip; b.onclick = () => act(a); R.mini[a] = b; }
    el('span', 'sep', menu);
    for (const [e, a, tip] of [['🎒', 'panel:inventory', 'Túi (I)'], ['🧍', 'panel:character', 'Nhân vật (C)'], ['📖', 'panel:skills', 'Kỹ năng (K)'], ['🗺', 'panel:guide', 'Bản đồ đề xuất (M)'], ['🤖', 'panel:assist', 'Trợ Thủ (A)'], ['🛒', 'panel:shop', 'Cửa hàng (B)'], ['⚖', 'panel:market', 'Chợ giao dịch (T)'], ['🏰', 'siege', 'Chiến trường (P)'], ['👥', 'panel:guild', 'Bang hội (G)'], ['⚙', 'panel:settings', 'Cài đặt']]) { const b = el('button', 'mic', menu, e); b.title = tip; b.onclick = () => act(a); }
    const pot = el('div', 'group', sb); R.pot = {};
    for (const [k, id, a] of [['F1', 'hp_potion', 'potion:hp'], ['F2', 'mp_potion', 'potion:mp']]) { const s = el('button', 'slot has', pot); el('span', 'k', s, k); el('span', 'ic', s, G.Data.Items[id].icon); R.pot[id] = el('span', 'n', s, '0'); s.onclick = () => act(a); }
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
    if (m.system) d.textContent = '❗Thông báo: ' + m.text; else { const s = el('span', '', d, '[' + m.sender + '] '); s.style.color = '#8fd0ff'; d.appendChild(document.createTextNode(m.text)); }
    while (R.msgs.childNodes.length > 120) R.msgs.removeChild(R.msgs.firstChild);
    R.msgs.scrollTop = R.msgs.scrollHeight;
  }
  H.renderChat = function () { R.msgs.textContent = ''; for (const m of G.Chat.get(H.chatTab).slice(-60)) addLine(m); };
  H.setTab = function (id) { H.chatTab = id; for (const k in R.tabs) R.tabs[k].className = k === id ? 'on' : ''; H.renderChat(); };
  H.focusChat = () => R.input.focus();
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
    R.bigAuto.classList.toggle('on', C.auto); R.mini.toggleAuto.classList.toggle('on', C.auto); R.mini.toggleLoot.classList.toggle('on', C.autoLoot); R.mini.mount.classList.toggle('on', p.mounted); R.bigMount.classList.toggle('on', p.mounted);
    $('autotext').style.display = C.auto ? 'block' : 'none'; $('autotext').style.top = (ctx && ctx.autoTextY ? ctx.autoTextY : 40) + (ctx && ctx.autoTextY ? 'px' : '%');
    for (const id in R.pot) setText(R.pot[id], String(G.Inventory.count(p, id)));
    R.slots.forEach((sl, i) => {
      const id = p.skillBar[i];
      if (sl.id !== id) { sl.id = id; sl.ic.textContent = id ? G.Data.Skills[id].icon : ''; sl.s.className = 'slot' + (id ? ' has el-' + (G.Data.Skills[id].element || 'none') : ''); }
      if (id) { const s = G.Data.Skills[id], cd = G.Skills.cooldownOf(id); sl.cd.style.height = (100 * cd / s.cooldown) + '%'; setText(sl.cdt, cd > 0 ? cd.toFixed(1) : ''); setText(sl.n, 'R' + p.learnedSkills[id]); } else { sl.cd.style.height = 0; setText(sl.cdt, ''); setText(sl.n, ''); }
    });
    setText(R.coord, `${p.tile.x}/${p.tile.y}`); setText(R.mapName, G.Map.current.name); setText(R.mapTime, new Date().toTimeString().slice(0, 5));
    acc.buffs += dt; acc.party += dt; acc.mini += dt; acc.quest += dt;
    if (acc.buffs > 0.25) { acc.buffs = 0; H.renderBuffs(p); }
    if (acc.party > 0.5 && ctx) { acc.party = 0; H.renderParty(p, ctx.bots || []); }
    if (acc.mini > 0.2 && ctx) { acc.mini = 0; H.renderMinimap(p, ctx); }
    if (acc.quest > 0.5) { acc.quest = 0; H.renderQuests(p); }
    H.setBoss(G.Boss.state);
  };
  H.renderBuffs = function (p) {
    const box = $('buffs'); box.textContent = '';
    const list = p.buffs.map(b => ({ icon: b.icon, t: Math.ceil(b.remaining) + 's' })).concat(p.mounted ? [{ icon: '🐎', t: '∞' }] : []);
    if (!list.length) { const b = el('div', 'buff frame', box, 'N/A'); b.style.fontSize = '9px'; return; }
    for (const x of list) { const b = el('div', 'buff frame', box, x.icon); el('small', '', b, x.t); }
  };
  H.renderParty = function (p, bots) {
    const box = $('party'); box.textContent = ''; const col = { Tong: '#3b6fd4', Kim: '#b3382c' };
    for (const b of G.Guild.party(p, bots)) { const m = el('div', 'm', box); const av = el('div', 'av', m, b.name[0]); av.style.background = G.Guild.colorFor(b) !== '#cfcfcf' ? G.Guild.colorFor(b) : col[b.faction]; const r = el('div', '', m); el('div', 'nm', r, b.name); const pb = el('div', 'pb', r); const i = el('i', '', pb); i.style.width = (100 * G.Util.clamp(b.hp / b.maxHp, 0, 1)) + '%'; }
  };
  H.renderMinimap = function (p, ctx) {
    const c = R.mmCanvas.getContext('2d'), m = G.Map.current, mk = [];
    for (const d of ctx.drops || []) mk.push({ x: d.tile.x, y: d.tile.y, color: '#ffd24a', size: 2 });
    for (const x of ctx.monsters || []) if (x.state !== 'dead') mk.push({ x: x.tile.x, y: x.tile.y, color: x.isBoss ? '#ff2a1a' : '#e04a3a', size: x.isBoss ? 6 : 3 });
    for (const x of ctx.npcs || []) mk.push({ x: x.tile.x, y: x.tile.y, color: '#ffe14a', size: 4 });
    for (const x of ctx.bots || []) mk.push({ x: x.tile.x, y: x.tile.y, color: x.faction === 'Kim' && G.PvP.state.active ? '#ff6a5a' : '#6ee06e', size: 3 });
    for (const x of m.portals) mk.push({ x: x.x, y: x.y, color: '#6ab0ff', size: 5 });
    for (const b of (G.PvP.state.active ? G.PvP.state.banners : [])) mk.push({ x: b.x, y: b.y, color: b.faction === 'Tong' ? '#3b8de0' : '#e0453a', size: 6 });
    mk.push({ x: p.tile.x, y: p.tile.y, color: '#ffffff', size: 5 });
    G.Map.drawMinimap(c, 200, 124, mk);
  };
  H.renderQuests = function (p) {
    const q = $('quest'), Q = H.quests; if (q.dataset.hidden === '1') { q.style.display = 'none'; return; } q.style.display = 'block'; q.textContent = '';
    const t = el('div', 'qt', q); el('span', '', t, 'Nhiệm vụ Theo Dấu'); el('span', '', t, '◂');
    const next = Object.keys(G.Dialogue.MILESTONES).map(Number).find(l => !p.milestonesClaimed.includes(l));
    const line = (h, body, ok) => { const d = el('div', 'q', q); el('span', 'h', d, h + ': '); el('span', ok ? 'ok' : 'b', d, body); };
    if (next) line('Nhiệm Vụ Tân Thủ', p.level >= next ? `Đã đạt Lv${next}, hãy gặp Lễ Quan nhận thưởng.` : `Đạt Lv${next} rồi nói chuyện với Lễ Quan (${p.level}/${next})`, p.level >= next);
    else line('Nhiệm Vụ Tân Thủ', 'Đã hoàn thành mọi mốc.', true);
    line('Nhiệm Vụ Ngày', Q.dailyDone ? 'Đã hoàn thành.' : `Tiêu diệt 20 quái (${Math.min(Q.kills, 20)}/20)`, Q.dailyDone);
    line('Săn Boss', Q.bossDone ? 'Đã hạ Hắc Phong Trại Chủ.' : `Hạ Hắc Phong Trại Chủ tại Mạc Bắc Thảo Nguyên (${Q.bossKills}/1)`, Q.bossDone);
    line('Môn Phái Hàng Ngày', `Đã hoàn thành ${Math.min(10, Q.kills)} lần`, false);
  };
  H.toggleQuest = function () { const q = $('quest'); q.dataset.hidden = q.dataset.hidden === '1' ? '0' : '1'; q.style.display = q.dataset.hidden === '1' ? 'none' : 'block'; };
  G.Events.on('monsterKilled', e => { if (!e.monster.isBoss) { H.quests.kills++; if (H.quests.kills >= 20 && !H.quests.dailyDone && H.player) { H.quests.dailyDone = true; G.Economy.earn(H.player, 'luong', 2000); H.toast('Hoàn thành Nhiệm Vụ Ngày: +2000 lượng', '#ffd24a'); } } });
  G.Events.on('bossKilled', () => { H.quests.bossKills++; if (!H.quests.bossDone && H.player) { H.quests.bossDone = true; G.Economy.earn(H.player, 'kimBinh', 10); H.toast('Hoàn thành Săn Boss: +10 Kim Bính', '#ffd24a'); } });
})();
