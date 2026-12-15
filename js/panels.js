(function () {
  const G = globalThis.Game;
  const H = G.HUD;
  const P = G.Panels = { player: null, ctx: null, defs: {}, openPanels: {}, state: {} };
  const $ = id => document.getElementById(id);
  function el(tag, cls, parent, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  P.el = el;
  P.art = (node, entry) => G.ArtIcons.apply(node, entry);
  let zTop = 20, dirty = false;

  P.define = (name, def) => { P.defs[name] = def; };
  P.bind = (ctx) => { P.ctx = ctx; P.player = ctx.player; };
  P.isOpen = name => !!P.openPanels[name];
  P.open = function (name, arg) {
    const def = P.defs[name]; if (!def) { H.toast('Tính năng sắp ra mắt', '#ffd24a'); return; }
    if (arg !== undefined) P.state[name] = Object.assign(P.state[name] || {}, { arg });
    let pn = P.openPanels[name];
    if (!pn) {
      const box = el('div', 'panel frame', $('panels')); const title = el('div', 'ptitle', box, def.title); const x = el('button', 'pclose', title, '✕'); x.onclick = () => P.close(name);
      const body = el('div', 'pbody', box); box.style.width = def.w + 'px';
      const vw = innerWidth, vh = innerHeight, pos = def.pos(vw, vh); box.style.left = Math.max(0, Math.min(pos[0], vw - 120)) + 'px'; box.style.top = Math.max(0, Math.min(pos[1], vh - 80)) + 'px';
      box.addEventListener('mousedown', () => { box.style.zIndex = ++zTop; });
      let drag = null; title.addEventListener('mousedown', e => { if (e.target === x) return; drag = { dx: e.clientX - box.offsetLeft, dy: e.clientY - box.offsetTop }; e.preventDefault(); });
      window.addEventListener('mousemove', e => { if (drag) { box.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - drag.dx)) + 'px'; box.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - drag.dy)) + 'px'; } });
      window.addEventListener('mouseup', () => { drag = null; });
      pn = P.openPanels[name] = { box, body, title };
    }
    pn.box.style.zIndex = ++zTop; P.refresh(name);
    if (!pn.fitted) { // kẹp bảng nằm trọn trong cửa sổ sau khi đã có nội dung
      pn.fitted = true; const b = pn.box;
      b.style.left = Math.max(0, Math.min(b.offsetLeft, innerWidth - b.offsetWidth)) + 'px'; b.style.top = Math.max(0, Math.min(b.offsetTop, innerHeight - b.offsetHeight)) + 'px';
    }
  };
  P.close = function (name) { const pn = P.openPanels[name]; if (!pn) return; pn.box.remove(); delete P.openPanels[name]; H.hideTip(); };
  P.toggle = function (name, arg) { if (P.isOpen(name) && arg === undefined) P.close(name); else P.open(name, arg); };
  P.closeAll = () => { for (const n of Object.keys(P.openPanels)) P.close(n); };
  P.closeTop = function () {
    let best = null, z = -1; for (const [n, pn] of Object.entries(P.openPanels)) { const zi = +pn.box.style.zIndex || 0; if (zi > z) { z = zi; best = n; } }
    if (best) { P.close(best); return true; } return false;
  };
  P.refresh = function (name) {
    const pn = P.openPanels[name]; if (!pn || !P.player) return;
    const st = P.state[name] = P.state[name] || {}; const sc = pn.body.scrollTop; pn.body.textContent = ''; P.defs[name].render(pn.body, P.player, st); pn.body.scrollTop = sc;
    if (P.defs[name].title2) pn.title.firstChild.nodeValue = P.defs[name].title2(st);
  };
  // làm mới theo sự kiện nền: bỏ qua bảng đang có ô chọn/ô nhập được focus (dựng lại sẽ làm hộp chọn thả xuống đóng sập), làm bù khi rời ô
  const editing = pn => { const a = document.activeElement; return !!(a && pn.body.contains(a) && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName)); };
  P.refreshAll = (soft) => { for (const n of Object.keys(P.openPanels)) { const pn = P.openPanels[n]; if (soft && typeof document !== 'undefined' && editing(pn)) { if (!pn.lateRefresh) { pn.lateRefresh = true; pn.body.addEventListener('focusout', () => { pn.lateRefresh = false; setTimeout(() => P.refresh(n), 0); }, { once: true }); } continue; } P.refresh(n); } };
  for (const ev of ['achievement', 'petChanged', 'inventoryChanged', 'walletChanged', 'equipChanged', 'skillLearned', 'marketChanged', 'chestChanged', 'levelup', 'buff'])
    G.Events.on(ev, () => { if (!dirty) { dirty = true; (globalThis.requestAnimationFrame || setTimeout)(() => { dirty = false; P.refreshAll(true); }); } });

  P.tabs = function (parent, names, cur, onPick) {
    const t = el('div', 'tabs2', parent);
    names.forEach((n, i) => { const b = el('button', 'tab2' + (i === cur ? ' on' : ''), t, n); b.onclick = () => onPick(i); });
    return t;
  };
  P.fmtLuong = n => n >= 10000 ? `${Math.floor(n / 10000)} vạn ${n % 10000} lượng` : `${n} lượng`;
  P.money = function (parent, p) {
    const m = el('div', 'money', parent);
    for (const [k, l, f] of [['luong', 'Ng.lượng', P.fmtLuong], ['xu', 'Xu', String], ['kimBinh', 'Kim Bính', String]]) { const r = el('div', 'm', m); el('span', '', r, l + ':'); el('span', '', r, f(p.wallet[k])); }
  };
  P.itemCell = function (parent, slot, extra) {
    const c = el('button', 'cell', parent); if (!slot) return c;
    const it = G.Data.Items[slot.id]; P.art(el('span', '', c, it.icon), it);
    if (slot.qty > 1) el('span', 'n', c, String(slot.qty));
    if (slot.plus > 0) el('span', 'pl', c, '+' + slot.plus);
    if (slot.gem) P.art(el('span', 'gm', c, G.Data.Items[slot.gem].icon), G.Data.Items[slot.gem]);
    if (it.durability && slot.dur != null) { const d = el('span', 'du', c); const i = el('i', '', d); i.style.width = (100 * slot.dur / it.durability) + '%'; if (slot.dur <= 0) c.classList.add('red'); }
    c.addEventListener('mouseenter', ev => { const t = G.Inventory.tooltip(it, slot); H.tip(t.title + (slot.dur <= 0 ? ' (hỏng)' : ''), t.lines, ev.clientX, ev.clientY); });
    c.addEventListener('mousemove', ev => { const t = $('tooltip'); t.style.left = Math.min(ev.clientX + 14, innerWidth - t.offsetWidth - 6) + 'px'; t.style.top = Math.min(ev.clientY + 14, innerHeight - t.offsetHeight - 6) + 'px'; });
    c.addEventListener('mouseleave', H.hideTip);
    return c;
  };
  const say = (t, c) => H.toast(t, c);
  const REASON = { level: 'Chưa đủ cấp độ', strength: 'Chưa đủ sức mạnh', internal: 'Chưa đủ nội lực', type: 'Vật phẩm này không thể trang bị' };

  // ---- inventory ----
  P.define('inventory', { title: 'Vật phẩm', w: 330, pos: (w, h) => [w - 370, 190],
    render(body, p) {
      const g = el('div', 'grid', body); g.style.gridTemplateColumns = 'repeat(6,40px)';
      p.inventory.forEach((s, i) => {
        const c = P.itemCell(g, s);
        c.onclick = () => {
          if (!s) return; H.hideTip();
          const it = G.Data.Items[s.id];
          if (P.isOpen('shop') && it.type !== 'potion' && !P.state.inventory.noSell) { const r = G.Economy.sell(p, i, s.qty); if (r.ok) say(`Đã bán ${it.name} được ${r.gained} lượng`, '#ffd24a'); return; }
          if (P.isOpen('chest')) { const r = G.Chest.deposit(p, i, s.qty); if (!r.ok) say(G.Chest.REASON[r.reason] || 'Không gửi được', '#ff6a5a'); return; }
          const r = G.Inventory.useItem(p, i);
          if (r.ok === false) say(REASON[r.reason] || (r.reason === 'bagFull' ? 'Túi đầy, không thể mở rương' : 'Không thể dùng'), '#ff6a5a');
        };
        c.oncontextmenu = e => {
          e.preventDefault(); if (!s) return;
          if (P.isOpen('market')) { const m = P.state.market = P.state.market || {}; m.tab = 1; m.sel = i; m.qty = m.price = null; P.refresh('market'); say('Chọn giá và bấm Đăng bán trong Chợ', '#ffd24a'); }
          else { const r = G.Economy.sell(p, i, s.qty); if (r.ok) say(`Đã bán nhanh +${r.gained} lượng`, '#ffd24a'); }
        };
      });
      P.money(body, p);
      const b = el('div', 'btnrow', body);
      const sort = el('button', 'gbtn', b, 'Sắp xếp'); sort.onclick = () => { const items = p.inventory.filter(Boolean).sort((a, c) => G.Data.Items[a.id].type.localeCompare(G.Data.Items[c.id].type) || a.id.localeCompare(c.id)); p.inventory = items.concat(Array(36 - items.length).fill(null)); P.refresh('inventory'); };
      el('button', 'gbtn', b, 'Chợ').onclick = () => P.open('market'); el('button', 'gbtn', b, 'Cửa hàng').onclick = () => P.open('shop');
      el('div', 'note', body, 'Click: dùng / mặc (khi Rương Chứa Đồ mở: gửi vào rương). Chuột phải: bán nhanh (hoặc rao bán khi mở Chợ). Mở Cửa hàng rồi click để bán.');
    } });

  // ---- character ----
  const SLOTLAB = { helmet: 'Mũ', necklace: 'Dây chuyền', armor: 'Áo giáp', weapon: 'Vũ khí', ring1: 'Nhẫn', ring2: 'Nhẫn', boots: 'Giày', mount: 'Ngựa' };
  const SLOTPOS = { helmet: [106, 6], necklace: [30, 40], armor: [106, 76], weapon: [30, 120], ring1: [182, 40], ring2: [182, 100], boots: [106, 160], mount: [182, 190] };
  const SLOTICON = { helmet: '⛑️', necklace: '📿', armor: '👘', weapon: '🗡️', ring1: '💍', ring2: '💍', boots: '👟', mount: '🐎' };
  P.define('character', { title: 'Thông tin nhân vật', w: 330, pos: (w, h) => [60, 90],
    render(body, p, st) {
      st.tab = st.tab || 0; P.tabs(body, ['Thuộc Tính', 'Trang Bị'], st.tab, i => { st.tab = i; P.refresh('character'); });
      const r1 = el('div', 'row', body); el('span', '', r1, 'Tên: ' + p.name); el('span', '', r1, 'Điểm PK: ' + (p.pk || 0)); el('span', '', r1, 'Môn phái: ' + (p.sect ? G.Data.Sects[p.sect].name : 'Chưa có'));
      const r2 = el('div', 'row', body); el('span', '', r2, 'D.Hiệu: ' + (G.Guild.titleFor(p) || 'Chưa có')); el('span', '', r2, p.faction === 'Kim' ? 'Phe Kim' : 'Phe Tống');
      if (st.tab === 0) {
        const b = G.Inventory.bonus(p), a = G.Inventory.attrs(p), need = G.Entities.expToNext(p.level);
        const rows = [['Cấp', p.level], ['Kinh nghiệm', `${p.exp}/${need}`], ['Sinh lực', `${Math.ceil(p.hp)}/${p.maxHp()}`], ['Nội lực', `${Math.ceil(p.mp)}/${p.maxMp()}`], ['Thể lực', `${Math.ceil(p.stamina)}/100`],
          ['Sức mạnh', a.strength], ['Nội công', a.internal], ['Sát thương', `${3 + p.level * 2 + b.dmgMin} - ${6 + p.level * 3 + b.dmgMax}`], ['Phòng thủ', b.def], ['Chính xác', '+' + Math.round(b.accuracy * 100) + '%'],
          ['Ngũ hành', b.element ? G.Data.Elements[b.element] : 'Không'], ['Giảm choáng', Math.round(b.stun * 100) + '%'], ['Điểm kỹ năng', p.skillPoints]];
        for (const [k, v] of rows) { const r = el('div', 'row', body); el('span', '', r, k); el('b', '', r, String(v)); }
        const St = G.Stats, aff = St.affinity(p), pb = St.bonus(p), sd0 = p.sect && G.Data.Sects[p.sect];
        el('div', 'skfoot', body, `Điểm tiềm năng còn: ${p.potential || 0}` + (sd0 ? ` · hệ số ${sd0.name}` : ''));
        const fx = { str: `+${(pb.dmgPct * 100).toFixed(1)}% sát thương`, agi: `+${(pb.crit * 100).toFixed(1)}% chí mạng, +${(pb.acc * 100).toFixed(1)}% chính xác`, vit: `+${pb.hp} sinh lực`, spi: `+${pb.mp} nội lực, +${(pb.skillPct * 100).toFixed(1)}% sát thương chiêu` };
        for (const k of St.KEYS) {
          const r = el('div', 'row pot', body); el('span', '', r, `${St.NAMES[k]} (×${aff[k].toFixed(1)})`); r.title = St.HINT[k] + (aff[k] > 1 ? ' — hợp võ công phái bạn' : aff[k] < 1 ? ' — ít hiệu quả với phái bạn' : '');
          el('b', '', r, `${St.of(p)[k]}  ${fx[k]}`); const plus = el('button', 'plus', r, '+'); plus.disabled = !(p.potential > 0);
          plus.onclick = ev => { const n = ev.shiftKey ? Math.min(5, p.potential) : 1; if (St.add(p, k, n).ok) { p.hp = Math.min(p.hp, p.maxHp()); P.refresh('character'); } };
        }
        const bt = el('div', 'row', body), sg = el('button', 'gbtn', bt, 'Gợi ý theo phái'); sg.disabled = !(p.potential > 0); sg.title = 'Chia điểm còn lại theo hệ số của môn phái'; sg.onclick = () => { St.suggest(p); P.refresh('character'); };
        const rs = el('button', 'gbtn', bt, `Tẩy điểm (${St.resetCost(p)} lượng)`); rs.disabled = !St.spent(p); rs.onclick = () => { const r = St.reset(p); say(r.ok ? `Đã tẩy ${r.refund} điểm tiềm năng, chia lại tùy ý.` : r.reason === 'money' ? 'Không đủ lượng để tẩy điểm.' : 'Chưa cộng điểm nào.', r.ok ? '#7be07b' : '#ff6a5a'); P.refresh('character'); };
        el('div', 'note', body, 'Mỗi cấp +5 điểm. Giữ Shift khi bấm + để cộng 5 điểm. Cùng một điểm, mỗi phái cho hiệu quả khác nhau (số ×).');
        const rel = el('div', 'note', body, 'Khắc chế: Kim→Mộc→Thổ→Thủy→Hỏa→Kim (đánh khắc ×1.3, bị khắc ×0.7).');
      } else {
        const d = el('div', 'doll', body); el('div', 'sil', d, '🧍');
        for (const k of G.Entities.SLOTS) {
          const s = p.equipment[k], pos = SLOTPOS[k];
          const c = s ? P.itemCell(d, { id: s.id, qty: 1, dur: s.dur, plus: s.plus, gem: s.gem }) : el('button', 'cell', d, SLOTICON[k]);
          if (!s) c.style.opacity = 0.4;
          c.style.left = pos[0] + 'px'; c.style.top = pos[1] + 'px'; c.style.width = c.style.height = '48px'; c.style.lineHeight = '46px';
          c.onclick = () => { if (!s) return; H.hideTip(); if (!G.Inventory.unequip(p, k)) say('Túi đầy', '#ff6a5a'); };
          const lab = el('div', 'lab', d, SLOTLAB[k]); lab.style.left = pos[0] + 'px'; lab.style.top = (pos[1] + 49) + 'px';
        }
        el('div', 'note', body, 'Click vào trang bị đang mặc để tháo. Ngựa: bấm Z để cưỡi.');
      }
    } });

  // ---- skills ----
  const TIERLAB = { 0: 'Sơ Cấp', 10: 'Lv10', 20: 'Lv20', 30: 'Lv30', 40: 'Lv40', 50: 'Lv50', 60: 'Lv60', 70: 'Lv70', 80: 'Lv80' };
  P.define('skills', { title: 'Kỹ Năng', w: 560, pos: (w, h) => [Math.max(10, w / 2 - 280), 60],
    render(body, p, st) {
      st.tab = st.tab || 0; if (st.tab > 1) st.tab = 0; body.style.maxHeight = Math.max(240, innerHeight - 150) + 'px';   // bảng môn phái dài (3–4 hàng lộ tuyến): cuộn bên trong, không tràn khỏi màn hình
      const sectTab = 1, sd = p.sect && G.Data.Sects[p.sect];
      P.tabs(body, ['Võ Công Cơ Bản', sd ? 'Môn Phái: ' + sd.name : 'Môn Phái'], st.tab, i => { st.tab = i; P.refresh('skills'); });
      if (st.tab === sectTab && !sd) { el('div', 'note', body, `Chưa gia nhập môn phái. Gặp Chưởng Môn ở Sơn Hà Đế Đô (từ cấp ${G.Sects.MINLV}) để chọn Thiếu Lâm, Võ Đang, Cái Bang, Nga Mi hoặc Đường Môn.`); el('div', 'skfoot', body, `Điểm kỹ năng còn: ${p.skillPoints}`); return; }
      // tab môn phái: mỗi lộ tuyến một hàng (binh khí cần cầm + 5 chiêu), cuối cùng là hàng Hỗ trợ / Cạm bẫy / Bùa chú (ở Lv30 và Lv60 chọn 1 trong 2)
      const held = G.Skills.heldType(p), WT = G.Data.WeaponTypes, rows = st.tab === sectTab ? sd.routes.map(r => [r, r.skills.map(k => G.Data.Skills[k])]) : [[null, Object.values(G.Data.Skills).filter(s => !s.sect && s.tier === 0)]];
      if (st.tab !== sectTab) el('div', 'note', body, 'Võ công cơ bản: học sẵn, không tốn điểm, dùng được với mọi binh khí. Điểm kỹ năng chỉ cộng vào võ công môn phái.');
      else el('div', 'note', body, `Đang cầm: ${held ? WT[held].name : 'tay không'}. Chiêu của lộ tuyến chỉ thi triển được khi cầm đúng loại binh khí; hàng ${sd.routes[sd.routes.length - 1].name} không cần binh khí.`);
      for (const [r, list] of rows) {
        if (r) { const ok = r.kind !== 'weapon' || held === r.weapon, h = el('div', 'skroute' + (ok ? ' ok' : ''), body); h.innerHTML = r.kind === 'weapon' ? `<b>${r.name}</b> · cần ${WT[r.weapon].name} · tầm ${r.range} ô${ok ? ' ✔' : ''}` : `<b>${r.name}</b> · không cần binh khí · ô viền vàng: chọn 1 trong 2`; }
        const g = el('div', 'skgrid', body);
      for (const s of list) {
        const c = el('div', 'skc' + (s.choice ? ' pick' : ''), g), rank = p.learnedSkills[s.id] || 0;
        const cell = P.art(el('button', 'cell', c, s.icon), s); if (rank) cell.style.borderColor = '#a98433';
        if (st.tab === sectTab) el('div', 'nm', c, s.name);
        const can = G.Skills.canLearn(p, s.id), lv = el('div', 'rk', c, rank ? `Cấp ${rank}/${s.maxRank}` : can.reason === 'choice' ? 'Đã chọn nhánh kia' : (p.level >= Math.max(1, s.tier) ? 'Chưa học' : 'Cần Lv' + s.tier)), plus = el('button', 'plus', c, '+'); plus.disabled = !can.ok; plus.title = 'Học / nâng cấp';
        plus.onclick = () => { if (G.Skills.learn(p, s.id)) say(`Đã học ${s.name}`, '#7be07b'); };
        if (rank) { cell.draggable = true; cell.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', s.id)); cell.onclick = () => { const i = p.skillBar.indexOf(s.id) >= 0 ? -1 : p.skillBar.indexOf(null); if (i >= 0) { G.Skills.assign(p, i, s.id); say(`Gắn ${s.name} vào ô ${i + 1}`, '#7be07b'); } else say('Kéo kỹ năng vào ô trên thanh kỹ năng', '#ffd24a'); }; }
        cell.addEventListener('mouseenter', ev => H.tip(s.name, [`Binh khí: ${G.Data.SkillWeapons[s.weapon]}`, ...(s.sect && s.weapon !== 'chung' ? [`Tầm đánh: ${s.range} ô`] : []), ...(s.choice ? ['Chọn 1 trong 2 chiêu cùng cấp'] : []), `Cấp tối đa: ${s.maxRank}`, `Nội lực: ${s.mpCost}`, `Hồi chiêu: ${s.cooldown.toFixed(1)}s`, `Sát thương: x${s.dmgMult.toFixed(2)}`, ...(s.aoe ? [`Lan tỏa: ${s.aoe} ô`] : []), ...(s.stun ? [`Gây choáng ${s.stun}s`] : []), ...(G.Status ? G.Status.describe(Object.assign({}, s, { stun: 0, poison: null })) : []), ...(s.shield ? [`Khiên hấp thụ ${Math.round(s.shield * 100)}% sinh lực`] : []), ...(s.lifesteal ? [`Hút ${Math.round(s.lifesteal * 100)}% sát thương thành máu`] : []), ...(s.multi ? [`Đánh liên tiếp ${s.multi} đòn`] : []), ...(s.crit ? [`+${Math.round(s.crit * 100)}% chí mạng`] : []), ...(s.execute ? [`Kết liễu: +${Math.round(s.execute * 100)}% sát thương khi địch dưới 35% máu`] : []), ...(s.mpGain ? [`Hồi ${Math.round(s.mpGain * 100)}% nội lực`] : []), ...(s.poison ? [`Trúng độc ${s.poison.t}s`] : []), ...(s.heal ? [`Hồi ${Math.round(s.heal * 100)}% sinh lực`] : []), ...(s.buffFx ? [`Tăng${s.buffFx.atk ? ' công ' + Math.round(s.buffFx.atk * 100) + '%' : ''}${s.buffFx.def ? ' thủ ' + Math.round(s.buffFx.def * 100) + '%' : ''} trong ${s.buffFx.dur}s`] : []), s.element ? 'Thuộc tính Ngũ hành: ' + G.Data.Elements[s.element] : 'Không thuộc tính', s.weapon === 'chung' ? 'Kỹ năng hỗ trợ (buff)' : 'Tầm đánh: ' + s.range, s.name && s.tier > p.level ? 'Yêu cầu cấp: ' + s.tier : ''].filter(Boolean), ev.clientX, ev.clientY));
        cell.addEventListener('mouseleave', H.hideTip);
      }
      }
      el('div', 'skfoot', body, `Điểm kỹ năng còn: ${p.skillPoints}`);
      el('div', 'note', body, 'Bấm + để học. Click kỹ năng đã học để gắn vào thanh, hoặc kéo-thả vào ô 1-9. Chuột phải ô trên thanh để gỡ.');
    } });

  // skill bar drag/drop + right-click clear
  P.initSkillbarDnD = function () {
    const sb = $('skillbar'), slotOf = t => t.closest && t.closest('.slot[data-i]');
    sb.addEventListener('dragover', e => { if (slotOf(e.target)) e.preventDefault(); });
    sb.addEventListener('drop', e => { const s = slotOf(e.target); if (!s) return; e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (id && G.Skills.assign(P.player, +s.dataset.i, id)) say('Đã gắn kỹ năng', '#7be07b'); });
    sb.addEventListener('contextmenu', e => { const s = slotOf(e.target); if (!s) return; e.preventDefault(); G.Skills.assign(P.player, +s.dataset.i, null); });
  };
})();
