(function () {
  // Panels gắn với thế giới: Trợ Thủ, Cửa hàng, Chợ, Hộp thoại NPC, Bản đồ đề xuất, Bang hội, Cài đặt.
  const G = globalThis.Game;
  const H = G.HUD, P = G.Panels, el = P.el;
  const say = (t, c) => H.toast(t, c);
  const CUR = () => G.Economy.CURNAME || { luong: 'Ng.lượng', xu: 'Xu', kimBinh: 'Kim Bính' };
  const curName = c => CUR()[c] || c;
  const tipOn = (c, it, slot) => {
    c.addEventListener('mouseenter', ev => { const t = G.Inventory.tooltip(it, slot); H.tip(t.title, t.lines, ev.clientX, ev.clientY); });
    c.addEventListener('mousemove', ev => { const t = document.getElementById('tooltip'); t.style.left = Math.min(ev.clientX + 14, innerWidth - t.offsetWidth - 6) + 'px'; t.style.top = Math.min(ev.clientY + 14, innerHeight - t.offsetHeight - 6) + 'px'; });
    c.addEventListener('mouseleave', H.hideTip);
  };
  const check = (parent, label, get, set, hint) => {
    const r = el('label', 'rowc', parent); const i = el('input', '', r); i.type = 'checkbox'; i.checked = !!get();
    i.onchange = () => { set(i.checked); }; el('span', '', r, label); if (hint) el('em', '', r, hint); return i;
  };
  const num = (parent, label, get, set, min, max, step) => {
    const r = el('label', 'rowc', parent); el('span', '', r, label); const i = el('input', 'num', r); i.type = 'number'; i.min = min; i.max = max; i.step = step || 1; i.value = get();
    i.onchange = () => { const v = Number(i.value); if (isFinite(v)) { set(Math.max(min, Math.min(max, v))); i.value = get(); } else i.value = get(); }; return i;
  };

  // ---- Trợ Thủ Kiếm Hiệp ----
  P.define('assist', { title: 'Trợ Thủ Kiếm Hiệp', w: 360, pos: (w, h) => [Math.max(10, w / 2 - 180), 90],
    render(body, p, st) {
      const s = G.Combat.state; st.tab = st.tab || 0;
      P.tabs(body, ['Cơ bản', 'Kỹ Năng', 'Treo máy', 'Khác'], st.tab, i => { st.tab = i; P.refresh('assist'); });
      const box = el('div', 'assbox', body);
      if (st.tab === 0) {
        check(box, 'Tự động đánh', () => s.auto, v => { s.auto = v; if (!v) { s.target = null; } }, 'H');
        check(box, 'Chọn mục tiêu ngẫu nhiên', () => s.randomTarget, v => { s.randomTarget = v; });
        check(box, 'Tự về thành khi chết', () => s.returnToTownOnDeath, v => { s.returnToTownOnDeath = v; });
        check(box, 'Tự động nhặt vật phẩm', () => s.autoLoot, v => { s.autoLoot = v; }, 'Alt+Space');
        num(box, 'Khoảng cách (px)', () => s.range, v => { s.range = v; }, 100, 1200, 50);
        num(box, 'Đổi mục tiêu (giây)', () => s.retargetSec, v => { s.retargetSec = v; }, 1, 30, 1);
        el('div', 'note', box, 'Tự uống Kim Sang Dược khi sinh lực dưới 35%.');
      } else if (st.tab === 1) {
        check(box, 'Tự dùng kỹ năng trên thanh kỹ năng', () => s.useSkills !== false, v => { s.useSkills = v; });
        check(box, 'Tự động buff', () => s.autoBuff, v => { s.autoBuff = v; });
        const bar = el('div', 'grid', box); bar.style.gridTemplateColumns = 'repeat(9,34px)'; bar.style.marginTop = '6px';
        for (let i = 0; i < 9; i++) {
          const id = p.skillBar[i], sk = id && G.Data.Skills[id]; const c = el('div', 'cell sm', bar); c.style.width = c.style.height = '34px'; c.style.lineHeight = '32px';
          if (sk) { el('span', '', c, sk.icon); c.title = `${i + 1}: ${sk.name}`; } else c.title = `${i + 1}: trống`;
        }
        el('div', 'note', box, 'Kéo kỹ năng từ bảng Kỹ Năng (K) vào thanh kỹ năng. Trợ Thủ dùng kỹ năng theo thứ tự ô khi đủ nội lực.');
      } else if (st.tab === 2) {
        el('div', 'mapname', box, 'Bản đồ: ' + (G.Map.current ? G.Map.current.name : '—'));
        const t = el('div', 'wptable', box);
        const hd = el('div', 'wprow hd', t); for (const x of ['#', 'X', 'Y', '', '']) el('span', '', hd, x);
        for (let i = 0; i < 5; i++) {
          const w = s.waypoints[i], r = el('div', 'wprow', t); el('span', '', r, String(i + 1));
          const xi = el('input', 'num', r), yi = el('input', 'num', r); xi.type = yi.type = 'number'; xi.value = w ? w.x : ''; yi.value = w ? w.y : '';
          const put = (x, y) => { if (!isFinite(x) || !isFinite(y)) return; const j = Math.min(i, s.waypoints.length); s.waypoints[j] = { x: Math.round(x), y: Math.round(y) }; s.wpIndex = 0; P.refresh('assist'); };
          xi.onchange = yi.onchange = () => { if (xi.value !== '' && yi.value !== '') put(Number(xi.value), Number(yi.value)); };
          el('button', 'gbtn sm', r, 'Lấy').onclick = () => put(p.tile.x, p.tile.y);
          const del = el('button', 'gbtn sm', r, '✕'); del.disabled = !w; del.onclick = () => { s.waypoints.splice(i, 1); s.wpIndex = 0; p.path = []; P.refresh('assist'); };
        }
        const b = el('div', 'btnrow', box); el('button', 'gbtn', b, 'Xóa tất cả').onclick = () => { s.waypoints.length = 0; s.wpIndex = 0; P.refresh('assist'); };
        el('div', 'note', box, 'Khi bật Tự động đánh và không còn quái trong tầm, nhân vật đi lần lượt qua các tọa độ trên và quay vòng.');
        const sp = (G.Map.current && G.Data.Maps[G.Map.current.id] && G.Data.Maps[G.Map.current.id].monsterSpawns) || [], mons = Object.values(G.Data.Monsters).filter(m => sp.some(x => x.monster === m.id));
        if (mons.length) {
          el('div', 'mapname', box, 'Bỏ qua quái:'); s.ignore = s.ignore || {};
          for (const m of mons) check(box, `${m.name} (Lv${m.level})`, () => s.ignore[m.id], v => { s.ignore[m.id] = v; });
        }
      } else {
        check(box, 'Bỏ qua vật phẩm rẻ', () => s.skipJunk, v => { s.skipJunk = v; }, '< 40 lượng');
        check(box, 'Tự rã trang bị nhặt được', () => s.autoDismantle, v => { s.autoDismantle = v; }, 'đổi thành lượng');
        check(box, 'Tự ghép 10 Mảnh Sách Rèn', () => s.autoMerge, v => { s.autoMerge = v; }, '→ Rương');
      }
    } });

  // ---- Cửa hàng ----
  const PAGE = 6;
  P.define('shop', { title: 'Cửa hàng', w: 420, pos: (w, h) => [Math.max(10, w / 2 - 330), 80],
    render(body, p, st) {
      const shop = G.Data.Shops.tapHoa; st.tab = st.tab || 0; st.page = st.page || 0;
      P.tabs(body, shop.tabs, st.tab, i => { st.tab = i; st.page = 0; P.refresh('shop'); });
      const stock = shop.stock.filter(e => e.tab === st.tab), pages = Math.max(1, Math.ceil(stock.length / PAGE)); st.page = Math.min(st.page, pages - 1);
      const g = el('div', 'shopgrid', body);
      if (!stock.length) el('div', 'note', g, 'Hiện chưa có hàng.');
      for (const e of stock.slice(st.page * PAGE, st.page * PAGE + PAGE)) {
        const it = G.Data.Items[e.item], c = el('div', 'card', g); const ic = el('div', 'cic', c, it.icon); tipOn(ic, it, { id: it.id, qty: 1, dur: it.durability });
        el('div', 'cnm', c, it.name);
        const pr = G.Economy.priceOf(e); el('div', 'cpr ' + e.cur, c, `${pr} ${curName(e.cur)}`);
        el('button', 'gbtn', c, 'Mua').onclick = () => {
          const r = G.Economy.buy(p, 'tapHoa', e.item, 1);
          if (r.ok) say(`Đã mua ${it.name} (-${r.paid} ${curName(r.cur)})`, '#ffd24a');
          else say({ funds: `Không đủ ${curName(e.cur)}`, bagFull: 'Túi đầy, không thể mua', unknown: 'Vật phẩm không tồn tại' }[r.reason] || 'Không thể mua', '#ff6a5a');
        };
      }
      const nav = el('div', 'pager', body);
      const prev = el('button', 'gbtn sm', nav, '‹'); prev.disabled = st.page <= 0; prev.onclick = () => { st.page--; P.refresh('shop'); };
      el('span', '', nav, `${st.page + 1}/${pages}`);
      const next = el('button', 'gbtn sm', nav, '›'); next.disabled = st.page >= pages - 1; next.onclick = () => { st.page++; P.refresh('shop'); };
      P.money(body, p);
      el('div', 'note', body, 'Mở Vật phẩm rồi click vào món đồ để bán cho cửa hàng (25% giá trị).');
    } });

  // ---- Chợ giao dịch ----
  P.define('market', { title: 'Chợ giao dịch', w: 440, pos: (w, h) => [Math.max(10, w / 2 - 220), 70],
    render(body, p, st) {
      const M = G.Economy.Market; st.tab = st.tab || 0;
      P.tabs(body, ['Chợ', 'Rao Bán', 'Đánh Giá', 'Giao Dịch'], st.tab, i => { st.tab = i; P.refresh('market'); });
      const row = (l, parent, btn) => {
        const it = G.Data.Items[l.item], r = el('div', 'mrow', parent); const ic = el('span', 'mic', r, it.icon); tipOn(ic, it, { id: l.item, qty: l.qty, dur: l.dur });
        el('span', 'mnm', r, `${it.name}${l.qty > 1 ? ' ×' + l.qty : ''}`); el('span', 'msl', r, l.seller);
        el('span', 'mpr ' + l.cur, r, `${l.price} ${curName(l.cur)}`); btn(r);
      };
      if (st.tab === 0) {
        const list = el('div', 'mlist', body); const L = M.listings;
        if (!L.length) el('div', 'note', list, 'Chợ đang trống, chờ thương nhân đến rao bán…');
        for (const l of L) row(l, list, r => {
          if (l.sellerRef === p) { el('button', 'gbtn sm', r, 'Hủy').onclick = () => { const x = M.cancel(p, l.id); say(x.ok ? 'Đã gỡ khỏi chợ' : 'Túi đầy, không thể nhận lại', x.ok ? '#ffd24a' : '#ff6a5a'); }; return; }
          el('button', 'gbtn sm', r, 'Mua').onclick = () => {
            const x = M.buy(p, l.id);
            if (x.ok) say(`Đã mua ${G.Data.Items[l.item].name}`, '#ffd24a');
            else say({ funds: `Không đủ ${curName(l.cur)}`, bagFull: 'Túi đầy, không thể mua', gone: 'Món hàng đã được bán', own: 'Đây là hàng của bạn' }[x.reason] || 'Không thể mua', '#ff6a5a');
          };
        });
      } else if (st.tab === 1 || st.tab === 2) {
        const items = p.inventory.map((s, i) => s && { s, i }).filter(Boolean);
        if (!items.length) { el('div', 'note', body, 'Túi trống, không có gì để ' + (st.tab === 1 ? 'rao bán.' : 'đánh giá.')); return; }
        if (st.sel == null || !p.inventory[st.sel]) st.sel = items[0].i;
        const sel = el('select', 'sel', body); for (const x of items) { const o = el('option', '', sel, `${G.Data.Items[x.s.id].name} ×${x.s.qty}`); o.value = x.i; if (x.i === st.sel) o.selected = true; }
        sel.onchange = () => { st.sel = +sel.value; P.refresh('market'); };
        const slot = p.inventory[st.sel], it = G.Data.Items[slot.id], ap = M.appraise(it, slot);
        if (st.tab === 2) {
          const c = el('div', 'appr', body); el('div', 'cic', c, it.icon); el('div', 'cnm', c, it.name); el('div', 'cpr luong', c, `Giá thị trường: ${ap} lượng`);
          const t = G.Inventory.tooltip(it, slot); for (const ln of t.lines) el('div', 'note', c, typeof ln === 'string' ? ln : (ln.text || ''));
        } else {
          const qty = num(body, 'Số lượng', () => Math.min(st.qty || 1, slot.qty), v => { st.qty = v; }, 1, slot.qty, 1);
          const price = num(body, 'Giá', () => st.price || ap, v => { st.price = v; }, 1, 99999999, 1);
          const cs = el('select', 'sel', body); for (const c of ['luong', 'xu', 'kimBinh']) { const o = el('option', '', cs, curName(c)); o.value = c; if (c === (st.cur || 'luong')) o.selected = true; } cs.onchange = () => { st.cur = cs.value; };
          el('button', 'gbtn', el('div', 'btnrow', body), 'Đăng bán').onclick = () => {
            const r = M.list(p, st.sel, Number(price.value), cs.value, Math.min(Number(qty.value) || 1, slot.qty));
            if (r.ok) { say('Đã rao bán ' + it.name, '#ffd24a'); st.sel = null; st.qty = st.price = null; } else say(r.reason === 'full' ? 'Chợ đã đầy' : 'Thông tin rao bán không hợp lệ', '#ff6a5a');
          };
          el('div', 'note', body, 'Phí giao dịch 5% khi bán thành công.');
        }
      } else {
        const mine = M.listings.filter(l => l.sellerRef === p), list = el('div', 'mlist', body);
        el('div', 'mapname', list, `Hàng của bạn đang bán (${mine.length})`);
        if (!mine.length) el('div', 'note', list, 'Bạn chưa rao bán món nào.');
        for (const l of mine) row(l, list, r => { el('button', 'gbtn sm', r, 'Hủy').onclick = () => { const x = M.cancel(p, l.id); say(x.ok ? 'Đã gỡ khỏi chợ' : 'Túi đầy, không thể nhận lại', x.ok ? '#ffd24a' : '#ff6a5a'); }; });
      }
      P.money(body, p);
    } });

  // ---- Hộp thoại NPC ----
  const NPCNAME = { quan_su: 'Quan Sư', chuong_mon: 'Chưởng Môn', chuong_quay: 'Chưởng Quầy', thuong_nhan: 'Thương Nhân', su_gia: 'Sứ Giả Chiến Trường', le_quan: 'Lễ Quan' };
  const dlgPick = (idx) => {
    const st = P.state.dialogue, p = P.player; if (!st || !st.node) return;
    const o = st.node.options[idx]; if (!o) return;
    const nx = G.Dialogue.choose(st.npc, st.node.id, idx, p);
    if (nx) { if (nx.id === '_result') say(nx.text, /^(Chúc mừng|Hoàn thành|Ngươi đã nhận|Từ nay)/.test(nx.text) ? '#7be07b' : '#ff6a5a'); st.node = nx; st.sel = 0; P.refresh('dialogue'); } else P.close('dialogue');
  };
  P.dialoguePick = dlgPick;
  P.define('dialogue', { title: 'Đối thoại', w: 460, pos: (w, h) => [Math.max(10, w / 2 - 230), Math.max(60, h - 330)],
    title2: st => NPCNAME[st.npc] || 'Đối thoại',
    render(body, p, st) {
      if (st.arg && st.arg !== st.npc) { st.npc = st.arg; st.node = G.Dialogue.open(st.npc, p); st.sel = 0; }
      if (!st.node) { el('div', 'note', body, '…'); return; }
      const av = el('div', 'dlgtop', body); el('div', 'dlgav', av, '🧙'); el('div', 'dlgtx', av, st.node.text);
      const opts = el('div', 'dlgopts', body); st.sel = st.sel || 0;
      st.node.options.forEach((o, i) => {
        const b = el('button', 'opt' + (i === st.sel ? ' on' : ''), opts, `${i + 1}. ${o.label}`);
        b.onmouseenter = () => { if (st.sel !== i) { opts.querySelector('.opt.on') && opts.querySelector('.opt.on').classList.remove('on'); st.sel = i; b.classList.add('on'); } };
        b.onclick = () => dlgPick(i);
      });
    } });
  const origClose = P.close;
  P.close = function (name) { if (name === 'dialogue' && P.state.dialogue) { P.state.dialogue.npc = null; P.state.dialogue.arg = null; } origClose(name); };
  window.addEventListener('keydown', e => {
    if (!P.isOpen('dialogue') || (H.chatFocused && H.chatFocused())) return;
    const st = P.state.dialogue; if (!st || !st.node) return; const n = st.node.options.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { st.sel = ((st.sel || 0) + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; P.refresh('dialogue'); e.preventDefault(); }
    else if (e.key === 'Enter') { dlgPick(st.sel || 0); e.preventDefault(); }
  });

  // ---- Bản đồ đề xuất ----
  P.define('guide', { title: 'Bản đồ đề xuất', w: 400, pos: (w, h) => [Math.max(10, w / 2 - 200), 100],
    render(body, p) {
      const cur = G.Dialogue.guideFor(p.level);
      el('div', 'note', body, `Cấp hiện tại: Lv${p.level}. Gợi ý nơi luyện cấp theo mốc 10 cấp:`);
      const t = el('div', 'gtable', body);
      for (const g of G.Data.LevelGuide) {
        const r = el('div', 'grow' + (g === cur ? ' on' : ''), t); el('span', 'glv', r, `Lv${g.from}-${g.to - 1}`);
        const m = el('span', 'gmaps', r); for (const n of g.maps) el('span', 'gmap', m, n);
      }
    } });

  // ---- Bang hội ----
  P.define('guild', { title: 'Bang hội', w: 380, pos: (w, h) => [Math.max(10, w / 2 - 190), 90],
    render(body, p) {
      const Gd = G.Guild, bots = (P.ctx && P.ctx.bots) || [];
      const h = el('div', 'ghead', body); h.style.borderColor = Gd.colorFor(p);
      el('div', 'gname', h, p.guild || 'Chưa gia nhập bang'); el('div', 'grank', h, p.guild ? `Chức danh: ${p.rank || 'Bang Chúng'}` : 'Hãy gia nhập một bang hội bên dưới');
      el('div', 'mapname', body, 'Các bang hội');
      for (const g of Gd.GUILDS) {
        const r = el('div', 'mrow', body); const dot = el('span', 'gdot', r); dot.style.background = g.color; el('span', 'mnm', r, g.name); el('span', 'msl', r, g.faction === 'Tong' ? 'Tống' : 'Kim');
        const b = el('button', 'gbtn sm', r, p.guild === g.name ? 'Đã vào' : 'Gia nhập'); b.disabled = p.guild === g.name;
        b.onclick = () => { p.guild = g.name; p.rank = 'Bang Chúng'; p.faction = g.faction; say('Bạn đã gia nhập ' + g.name, '#ffd24a'); P.refresh('guild'); };
      }
      el('div', 'mapname', body, 'Thành viên đang hoạt động');
      const mem = p.guild ? bots.filter(b => b.guild === p.guild) : [];
      if (!mem.length) el('div', 'note', body, p.guild ? 'Chưa có thành viên nào trực tuyến.' : 'Gia nhập bang để thấy thành viên.');
      for (const b of mem.slice(0, 12)) { const r = el('div', 'mrow', body); el('span', 'mnm', r, b.name); el('span', 'msl', r, b.rank || 'Bang Chúng'); el('span', 'mpr', r, 'Lv' + b.level); }
      el('div', 'note', body, 'Chức danh: ' + Gd.RANKS.join(' › '));
    } });

  // ---- Cài đặt ----
  P.define('settings', { title: 'Hệ thống', w: 340, pos: (w, h) => [Math.max(10, w / 2 - 170), 100],
    render(body, p) {
      const b = el('div', 'btnrow', body);
      el('button', 'gbtn', b, 'Lưu ngay').onclick = () => say(G.Save.save(p) ? 'Đã lưu tiến trình' : 'Không thể lưu (trình duyệt chặn lưu trữ)', G.Save.save(p) ? '#7be07b' : '#ff6a5a');
      const rs = el('button', 'gbtn', b, 'Xóa dữ liệu & chơi lại'); let armed = null; // xác nhận hai bước (confirm() bị chặn trong khung artifact)
      rs.onclick = () => {
        if (!armed) { rs.textContent = 'Bấm lần nữa để xác nhận xóa'; rs.style.color = '#ff8a7a'; armed = setTimeout(() => { armed = null; rs.textContent = 'Xóa dữ liệu & chơi lại'; rs.style.color = ''; }, 3000); return; }
        clearTimeout(armed); G.Debug ? G.Debug.reset() : (G.Save.clear(), location.reload());
      };
      el('div', 'mapname', body, 'Âm thanh');
      const A = G.Audio, cfg = A.settings(), sl = (label, key) => {
        const r = el('div', 'krow', body); el('span', '', r, label); const i = el('input', '', r); i.type = 'range'; i.min = 0; i.max = 100; i.value = Math.round(cfg[key] * 100); i.style.width = '150px';
        i.oninput = () => { A.setSettings({ [key]: i.value / 100 }); A.saveSettings(); }; i.onchange = () => { if (key === 'sfx') A.play('hit'); };
      };
      sl('Tổng', 'master'); sl('Hiệu ứng', 'sfx'); sl('Nhạc nền', 'music');
      const mu = el('button', 'gbtn', el('div', 'btnrow', body), cfg.muted ? '🔇 Đang tắt tiếng — bấm để bật' : '🔊 Tắt toàn bộ âm thanh');
      mu.onclick = () => { A.setSettings({ muted: !A.settings().muted }); A.saveSettings(); mu.textContent = A.settings().muted ? '🔇 Đang tắt tiếng — bấm để bật' : '🔊 Tắt toàn bộ âm thanh'; if (G.HUD.syncSound) G.HUD.syncSound(); };
      el('div', 'mapname', body, 'Phím tắt');
      const keys = [['Click', 'Di chuyển / chọn quái / nói chuyện NPC'], ['1-9', 'Kỹ năng'], ['H', 'Tự động đánh'], ['Alt+Space', 'Tự nhặt đồ'], ['I / C / K', 'Vật phẩm / Nhân vật / Kỹ năng'], ['A', 'Trợ thủ'], ['M', 'Bản đồ đề xuất'], ['Z', 'Cưỡi ngựa'], ['F1 / F2', 'Uống HP / MP'], ['Enter', 'Chat'], ['Esc', 'Đóng bảng']];
      const t = el('div', 'keys', body); for (const [k, d] of keys) { const r = el('div', 'krow', t); el('kbd', '', r, k); el('span', '', r, d); }
    } });
})();
