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

  const sel = (parent, label, options, get, set) => {
    const r = el('label', 'rowc', parent); el('span', '', r, label); const i = el('select', '', r);
    for (const [v, t] of options) { const o = el('option', '', i, t); o.value = v; }
    i.value = get(); i.onchange = () => { set(i.value); P.refresh('assist'); }; return i;
  };
  // Tab "Hành Trình": bật/tắt người chơi tự động, chọn mục tiêu và các việc phụ
  function autopilotTab(box, p, st) {
    const A = G.Auto, c = A.cfg, D = G.Data;
    const big = el('button', 'gbtn apbig' + (c.on ? ' on' : ''), box, c.on ? '■ Dừng Tự Động Hành Trình (U)' : '▶ Bật Tự Động Hành Trình (U)');
    big.onclick = () => { A.setOn(!c.on, G.Main.state); P.refresh('assist'); };
    st.statusEl = el('div', 'apstat', box, c.on ? (A.st.status || '…') : 'Đang tắt');
    el('h4', '', box, 'Mục tiêu');
    sel(box, 'Làm gì', A.GOALS.map(g => [g.id, g.name]), () => c.goal, v => { c.goal = v; A.st.think = 0; });
    el('div', 'note', box, (A.GOALS.find(g => g.id === c.goal) || A.GOALS[0]).desc);
    if (c.goal === 'farm') sel(box, 'Bản đồ', Object.values(D.Maps).filter(m => !m.safe && !m.dungeon && !m.battleground).map(m => [m.id, m.name]), () => c.farmMap, v => { c.farmMap = v; });
    if (c.goal === 'boss') sel(box, 'Boss', A.bossMaps().map(m => [m.boss, `${D.Bosses[m.boss].name} (Lv${D.Bosses[m.boss].level})`]), () => c.bossId, v => { c.bossId = v; });
    num(box, 'Dừng khi đạt cấp (0 = không)', () => c.stopLevel, v => { c.stopLevel = v; }, 0, 99, 1);
    el('div', 'note', box, 'Môn phái: tự vào đúng phái đã chọn lúc tạo nhân vật (' + (D.Sects[A.ownSect(p)] || {}).name + ').');
    el('h4', '', box, 'Việc tự làm kèm theo');
    for (const [id, name, hint] of A.JOBS) { const row = check(box, name, () => c.jobs[id], v => { c.jobs[id] = v; A.st.think = 0; }); row.parentNode.title = hint; el('em', '', row.parentNode, hint); }
    el('h4', '', box, 'Thiết lập');
    num(box, 'Uống thuốc HP khi dưới (%)', () => c.hpPct, v => { c.hpPct = v; }, 5, 90, 5);
    num(box, 'Uống thuốc MP khi dưới (%, 0 = tắt)', () => c.mpPct, v => { c.mpPct = v; }, 0, 90, 5);
    num(box, 'Mua thuốc HP đến (cái)', () => c.hpStock, v => { c.hpStock = v; }, 10, 200, 10);
    num(box, 'Mua thuốc MP đến (cái)', () => c.mpStock, v => { c.mpStock = v; }, 0, 100, 5);
    num(box, 'Giữ lại Ngân Lượng', () => c.reserve, v => { c.reserve = v; }, 0, 1e7, 1000);
    num(box, 'Cường hóa đến +', () => c.enhanceTo, v => { c.enhanceTo = v; }, 0, G.Forge.MAXPLUS, 1);
    el('div', 'note', box, `Cường hóa quá +${G.Forge.SAFE} chỉ làm khi có Mảnh Sách Rèn bảo hộ. Tự điều khiển (click, WASD) sẽ tạm dừng Hành Trình vài giây; phím H dừng hẳn.`);
    if (A.st.log.length) { const lg = el('div', 'aplog', box); for (const l of A.st.log.slice(-8)) el('div', '', lg, l); lg.scrollTop = 1e6; }
  }

  // ---- Trợ Thủ Kiếm Hiệp ----
  P.define('assist', { title: 'Trợ Thủ Kiếm Hiệp', w: 360, pos: (w, h) => [Math.max(10, w / 2 - 180), 90],
    render(body, p, st) {
      const s = G.Combat.state; st.tab = st.tab || 0;
      P.tabs(body, ['Hành Trình', 'Cơ bản', 'Kỹ Năng', 'Treo máy', 'Khác'], st.tab, i => { st.tab = i; P.refresh('assist'); });
      const box = el('div', 'assbox', body);
      if (st.tab === 0) autopilotTab(box, p, st);
      else if (st.tab === 1) {
        check(box, 'Tự động đánh', () => s.auto, v => { s.auto = v; if (!v) { s.target = null; } }, 'H');
        check(box, 'Chọn mục tiêu ngẫu nhiên', () => s.randomTarget, v => { s.randomTarget = v; });
        check(box, 'Tự về thành khi chết', () => s.returnToTownOnDeath, v => { s.returnToTownOnDeath = v; });
        check(box, 'Tự động nhặt vật phẩm', () => s.autoLoot, v => { s.autoLoot = v; }, 'Alt+Space');
        num(box, 'Khoảng cách (px)', () => s.range, v => { s.range = v; }, 100, 1200, 50);
        num(box, 'Đổi mục tiêu (giây)', () => s.retargetSec, v => { s.retargetSec = v; }, 1, 30, 1);
        num(box, 'Uống Kim Sang Dược khi HP dưới (%)', () => Math.round((s.hpPct == null ? 0.35 : s.hpPct) * 100), v => { s.hpPct = v / 100; G.Auto.cfg.hpPct = v; }, 5, 90, 5);
        num(box, 'Uống Hồi Khí Tán khi MP dưới (%, 0 = tắt)', () => Math.round((s.mpPct || 0) * 100), v => { s.mpPct = v / 100; G.Auto.cfg.mpPct = v; }, 0, 90, 5);
      } else if (st.tab === 2) {
        check(box, 'Tự dùng kỹ năng trên thanh kỹ năng', () => s.useSkills !== false, v => { s.useSkills = v; });
        check(box, 'Tự động buff', () => s.autoBuff, v => { s.autoBuff = v; });
        const bar = el('div', 'grid', box); bar.style.gridTemplateColumns = 'repeat(9,34px)'; bar.style.marginTop = '6px';
        for (let i = 0; i < 9; i++) {
          const id = p.skillBar[i], sk = id && G.Data.Skills[id]; const c = el('div', 'cell sm', bar); c.style.width = c.style.height = '34px'; c.style.lineHeight = '32px';
          if (sk) { P.art(el('span', '', c, sk.icon), sk); c.title = `${i + 1}: ${sk.name}`; } else c.title = `${i + 1}: trống`;
        }
        el('div', 'note', box, 'Kéo kỹ năng từ bảng Kỹ Năng (K) vào thanh kỹ năng. Trợ Thủ dùng kỹ năng theo thứ tự ô khi đủ nội lực.');
      } else if (st.tab === 3) {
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
        check(box, 'Tự rã trang bị không dùng được', () => s.autoDismantle, v => { s.autoDismantle = v; }, 'giữ đồ mạnh hơn & đồ bộ');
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
        const it = G.Data.Items[e.item], c = el('div', 'card', g); const ic = P.art(el('div', 'cic', c, it.icon), it); tipOn(ic, it, { id: it.id, qty: 1, dur: it.durability });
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
        const it = G.Data.Items[l.item], r = el('div', 'mrow', parent); const ic = P.art(el('span', 'mic', r, it.icon), it); tipOn(ic, it, { id: l.item, qty: l.qty, dur: l.dur });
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
          const c = el('div', 'appr', body); P.art(el('div', 'cic', c, it.icon), it); el('div', 'cnm', c, it.name); el('div', 'cpr luong', c, `Giá thị trường: ${ap} lượng`);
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
  const NPCNAME = { quan_su: 'Quan Sư', tho_ren: 'Thợ Rèn', quan_phoban: 'Quản Phó Bản', chuong_mon: 'Chưởng Môn', chuong_quay: 'Chưởng Quầy', thuong_nhan: 'Thương Nhân', su_gia: 'Sứ Giả Chiến Trường', le_quan: 'Lễ Quan' };
  const dlgPick = (idx) => {
    const st = P.state.dialogue, p = P.player; if (!st || !st.node) return;
    const o = st.node.options[idx]; if (!o) return;
    const nx = G.Dialogue.choose(st.npc, st.node.id, idx, p);
    if (nx) { if (nx.id === '_result') say(nx.text, /^(Chúc mừng|Hoàn thành|Ngươi đã nhận|Từ nay)/.test(nx.text) ? '#7be07b' : '#ff6a5a'); st.node = nx; st.sel = 0; P.refresh('dialogue'); } else P.close('dialogue');
  };
  P.dialoguePick = dlgPick;
  // ---- lò rèn: cường hóa / khảm ngọc / ghép ngọc ----
  const FSLOT = { weapon: 'Vũ khí', helmet: 'Mũ', armor: 'Áo giáp', boots: 'Giày', necklace: 'Dây chuyền', ring1: 'Nhẫn 1', ring2: 'Nhẫn 2' };
  const FREASON = { stone: 'Thiếu Huyền Tinh', funds: 'Không đủ Ngân Lượng', max: 'Đã đạt cấp cường hóa tối đa', empty: 'Ô trang bị đang trống', type: 'Không thể rèn món này', scroll: 'Thiếu Mảnh Sách Rèn để bảo hộ', gem: 'Không có viên ngọc đó', count: 'Cần 3 viên cùng cấp', top: 'Ngọc đã ở cấp cao nhất', bagFull: 'Túi đầy' };
  P.define('forge', { title: 'Lò Rèn', w: 400, pos: (w, h) => [Math.max(10, w / 2 - 200), 80],
    render(body, p, st) {
      const F = G.Forge; st.tab = st.tab || 0;
      P.tabs(body, ['Cường Hóa', 'Khảm Ngọc', 'Ghép Ngọc'], st.tab, i => { st.tab = i; P.refresh('forge'); });
      const fail = r => say(FREASON[r.reason] || 'Không thể thực hiện', '#ff6a5a');
      if (st.tab === 2) {
        const g = el('div', 'shopgrid', body); let any = false;
        for (const k of ['do', 'lam', 'luc', 'tim', 'vang']) for (let t = 1; t <= 2; t++) {
          const id = `ngoc_${k}_${t}`, n = G.Inventory.count(p, id); if (!n) continue; any = true;
          const it = G.Data.Items[id], c = el('div', 'card', g); tipOn(P.art(el('div', 'cic', c, it.icon), it), it, { id, qty: n });
          el('div', 'cnm', c, `${it.name} ×${n}`);
          const b = el('button', 'gbtn', c, 'Ghép 3 → 1'); b.disabled = n < 3; b.onclick = () => { const r = F.combine(p, id); if (!r.ok) fail(r); };
        }
        if (!any) el('div', 'note', g, 'Chưa có ngọc nào để ghép. Quái cấp 5 trở lên rơi ngọc; Kim Bính mua ngọc sơ cấp ở Chưởng Quầy.');
        el('div', 'note', body, 'Ghép 3 viên ngọc cùng loại, cùng cấp thành 1 viên cấp cao hơn (tối đa Cao Cấp).');
        P.money(body, p); return;
      }
      const owned = F.SLOTS.filter(k => p.equipment[k]);
      if (!owned.length) { el('div', 'note', body, 'Bạn chưa mặc trang bị nào. Hãy mặc trang bị rồi quay lại.'); P.money(body, p); return; }
      if (!owned.includes(st.slot)) st.slot = owned[0];
      const row = el('div', 'grid', body); row.style.gridTemplateColumns = 'repeat(7,44px)';
      for (const k of F.SLOTS) {
        const e = p.equipment[k], c = e ? P.itemCell(row, { id: e.id, qty: 1, dur: e.dur, plus: e.plus, gem: e.gem }) : el('button', 'cell', row, '·');
        c.style.opacity = e ? 1 : 0.3; if (k === st.slot) c.classList.add('sel');
        c.onclick = () => { if (e) { st.slot = k; P.refresh('forge'); } };
      }
      const e = p.equipment[st.slot], it = G.Data.Items[e.id], plus = e.plus || 0;
      el('div', 'row', body).append(Object.assign(document.createElement('span'), { textContent: FSLOT[st.slot] }), Object.assign(document.createElement('b'), { textContent: (plus ? '+' + plus + ' ' : '') + it.name }));
      if (st.tab === 0) {
        if (plus >= F.MAXPLUS) el('div', 'note', body, 'Món này đã đạt cấp cường hóa tối đa (+' + F.MAXPLUS + ').');
        else {
          const c = F.cost(plus, it), rate = Math.round(F.rate(plus) * 100), have = G.Inventory.count(p, 'huyen_tinh'), sc = G.Inventory.count(p, 'manh_sach_ren');
          const r1 = el('div', 'row', body); el('span', '', r1, `+${plus} → +${plus + 1}`); el('b', '', r1, `Tỉ lệ ${rate}%`);
          const r2 = el('div', 'row', body); el('span', '', r2, 'Huyền Tinh'); el('b', '', r2, `${have}/${c.stone}`); r2.style.color = have >= c.stone ? '' : '#ff6a5a';
          const r3 = el('div', 'row', body); el('span', '', r3, 'Ngân Lượng'); el('b', '', r3, P.fmtLuong(c.luong));
          const risky = plus > F.SAFE;
          const lab = el('label', 'note', body); const cb = el('input', '', lab); cb.type = 'checkbox'; cb.checked = !!st.protect && risky; cb.disabled = !risky; cb.onchange = () => { st.protect = cb.checked; };
          lab.append(` Bảo hộ khỏi tụt cấp khi thất bại (tốn ${F.PROTECT} Mảnh Sách Rèn, hiện có ${sc})`);
          const b = el('div', 'btnrow', body);
          el('button', 'gbtn', b, 'Cường Hóa').onclick = () => { const r = F.enhance(p, st.slot, { protect: risky && cb.checked }); if (!r.ok) fail(r); };
          el('div', 'note', body, risky ? `Từ +${F.SAFE + 1} trở lên, thất bại sẽ tụt 1 cấp và mất nguyên liệu (trừ khi bảo hộ).` : `Đến +${F.SAFE} thất bại chỉ mất nguyên liệu, không tụt cấp.`);
        }
      } else {
        const gem = e.gem && G.Data.Items[e.gem];
        const r1 = el('div', 'row', body); el('span', '', r1, 'Ngọc đang khảm'); el('b', '', r1, gem ? `${gem.name} (${G.Inventory.gemLine(gem.gem)})` : 'Chưa có');
        const g = el('div', 'shopgrid', body); let any = false;
        for (const k of ['do', 'lam', 'luc', 'tim', 'vang']) for (let t = 1; t <= 3; t++) {
          const id = `ngoc_${k}_${t}`, n = G.Inventory.count(p, id); if (!n) continue; any = true;
          const gi = G.Data.Items[id], c = el('div', 'card', g); tipOn(P.art(el('div', 'cic', c, gi.icon), gi), gi, { id, qty: n });
          el('div', 'cnm', c, `${gi.name} ×${n}`); el('div', 'cpr luong', c, `${F.sockCost(gi)} lượng`);
          el('button', 'gbtn', c, 'Khảm').onclick = () => { const r = F.socket(p, st.slot, id); if (!r.ok) fail(r); };
        }
        if (!any) el('div', 'note', g, 'Chưa có ngọc. Quái cấp 5 trở lên rơi ngọc; Chưởng Quầy bán ngọc sơ cấp bằng Kim Bính.');
        el('div', 'note', body, 'Mỗi trang bị khảm 1 viên; khảm viên mới sẽ phá viên cũ.');
      }
      P.money(body, p);
    } });

  // ---- thú cưng ----
  P.define('pet', { title: 'Thú Cưng', w: 340, pos: (w, h) => [Math.max(10, w / 2 - 170), 100],
    render(body, p) {
      const Pt = G.Pets, pet = p.pet, d = pet && G.Data.Pets[pet.id], eggs = G.Inventory.count(p, 'trung_thu_cung');
      if (!d) {
        el('div', 'note', body, 'Bạn chưa có thú cưng. Ấp Trứng Thú Cưng (mua bằng Kim Bính ở Chưởng Quầy, hoặc rơi từ boss) để có một người bạn đồng hành: thú đi theo, tự tấn công mục tiêu của bạn và tăng sát thương/sinh lực cho bạn.');
        const r = el('div', 'row', body); el('span', '', r, 'Trứng Thú Cưng'); el('b', '', r, String(eggs));
        const b = el('div', 'btnrow', body), hb = el('button', 'gbtn', b, 'Ấp trứng'); hb.disabled = !eggs; hb.onclick = () => { const r2 = G.Inventory.useItem(p, G.Inventory.findItem(p, 'trung_thu_cung')); if (r2.ok === false) say('Không thể ấp trứng', '#ff6a5a'); };
        el('div', 'note', body, 'Tỉ lệ: Heo Con 40%, Gấu Con 30%, Sói Con 20%, Xà Tử 7%, Bạch Hổ Con 3%.'); return;
      }
      const top = el('div', 'row', body); el('span', '', top, `${d.icon} ${d.name}`); el('b', '', top, `Cấp ${pet.level}/${Math.min(Pt.MAXLV, p.level)}`);
      const need = Pt.expToNext(pet.level), cap = pet.level >= Math.min(Pt.MAXLV, p.level);
      const bar = el('div', 'du', body); bar.style.cssText = 'position:static;height:8px;margin:4px 0;background:#3a2d17'; const fill = el('i', '', bar); fill.style.width = (cap ? 100 : 100 * pet.exp / need) + '%'; fill.style.background = '#5ab4ff';
      el('div', 'note', body, cap ? 'Cấp thú đã bằng cấp của bạn — hãy luyện cấp để thú mạnh hơn.' : `Kinh nghiệm: ${pet.exp}/${need} (thú nhận một nửa EXP quái bạn hạ)`);
      const bn = Pt.bonus(p), rows = [['Ngũ hành', G.Data.Elements[d.element]], ['Sát thương cho chủ', '+' + (bn.dmgPct * 100).toFixed(1) + '%'], ['Sinh lực cho chủ', '+' + (bn.hpPct * 100).toFixed(1) + '%'], ['Đòn phối hợp', `${6 + pet.level * 3} sát thương / ${Pt.COOLDOWN}s`]];
      for (const [k, v] of rows) { const r = el('div', 'row', body); el('span', '', r, k); el('b', '', r, v); }
      el('div', 'note', body, d.desc);
      const b = el('div', 'btnrow', body);
      el('button', 'gbtn', b, 'Thả thú cưng').onclick = () => { if (Pt.release(p)) say(`Đã thả ${d.name}.`, '#ffd24a'); };
    } });

  // ---- thành tựu & xếp hạng ----
  P.define('achieve', { title: 'Thành Tựu & Xếp Hạng', w: 420, pos: (w, h) => [Math.max(10, w / 2 - 210), 70],
    render(body, p, st) {
      const A = G.Achievements; st.tab = st.tab || 0; st.key = st.key || 'level';
      P.tabs(body, [`Thành Tựu ${A.unlockedCount(p)}/${A.LIST.length}`, 'Xếp Hạng'], st.tab, i => { st.tab = i; P.refresh('achieve'); });
      if (st.tab === 0) {
        const list = el('div', 'achlist', body);
        const sorted = A.LIST.slice().sort((a, b) => (p.ach[b.id] ? 1 : 0) - (p.ach[a.id] ? 1 : 0) || A.progress(p, b).cur / b.need - A.progress(p, a).cur / a.need);
        for (const d of sorted) {
          const pr = A.progress(p, d), row = el('div', 'ach' + (pr.done ? ' done' : ''), list);
          el('div', 'ai', row, pr.done ? '🏆' : '🔒');
          const mid = el('div', 'am', row); el('div', 'an', mid, d.name); el('div', 'ad', mid, d.desc);
          const bar = el('div', 'ab', mid), f = el('i', '', bar); f.style.width = (100 * pr.cur / pr.need) + '%';
          el('div', 'ap', row, pr.done ? 'Đã nhận' : (d.stat === 'luong' ? P.fmtLuong(Math.min(pr.cur, pr.need)).replace(/ lượng$/, '') + ' / 100 vạn' : `${pr.cur}/${pr.need}`));
        }
        return;
      }
      const sub = el('div', 'btnrow', body);
      for (const k of Object.keys(G.Rank.KEYS)) { const b = el('button', 'gbtn', sub, G.Rank.KEYS[k]); if (k === st.key) b.style.borderColor = '#ffd24a'; b.onclick = () => { st.key = k; P.refresh('achieve'); }; }
      const bd = G.Rank.board(p, st.key); el('div', 'note', body, `Hạng của bạn: ${bd.rank}/${bd.total} (${G.Rank.KEYS[st.key]})`);
      const t = el('div', 'ranklist', body);
      bd.rows.slice(0, 20).concat(bd.rank > 20 ? [bd.rows[bd.rank - 1]] : []).forEach(r => {
        const i = bd.rows.indexOf(r), row = el('div', 'rk2' + (r.isPlayer ? ' me' : ''), t);
        el('span', 'n', row, i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1)); el('span', 'nm', row, r.name); el('span', 'gl', row, r.guild); el('b', '', row, String(r.value));
      });
      const me = t.querySelector('.me'); if (me && me.scrollIntoView) me.scrollIntoView({ block: 'nearest' });
    } });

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

  // ---- Thông tin hiệp khách: nhấp tên trong chat / đồng đội / người trong bản đồ ----
  P.define('charinfo', { title: 'Thông tin hiệp khách', w: 340, pos: (w, h) => [Math.max(10, w / 2 - 170), 110],
    render(body, p, st) {
      const S = P.ctx, CI = G.CharInfo, pr = CI.profile(st.arg, S); st.live = null;
      if (!pr) { el('div', 'note', body, 'Không có thông tin.'); return; }
      const col = G.Guild.colorFor(pr) !== '#cfcfcf' ? G.Guild.colorFor(pr) : (pr.faction === 'Kim' ? '#b3382c' : '#3b6fd4');
      const top = el('div', 'ciHead', body), av = el('div', 'ciAv', top, pr.name[0]); av.style.background = col;
      const nm = el('div', 'ciName', top); el('b', '', nm, pr.name); el('span', '', nm, ` Lv${pr.level}`);
      const tag = { player: 'Chính là bạn', party: 'Đồng đội', bot: 'Hiệp khách cùng bản đồ', unknown: 'Chưa gặp ở bản đồ này' }[pr.kind]; el('div', 'ciTag ' + pr.kind, nm, tag);
      const info = el('div', 'ciInfo', body);
      for (const [k, v] of [['Phe', CI.factionName(pr.faction)], ['Bang hội', pr.guild ? `${pr.guild} · ${pr.rank || 'Bang Chúng'}` : 'Chưa có'], ['Môn phái', pr.sectName || 'Chưa có'], ['Chiến lực', String(pr.power)]]) { const r = el('div', 'row', info); el('span', '', r, k); el('b', '', r, v); }
      if (pr.maxHp) { const hb = el('div', 'ciHp', body), i = el('i', '', hb); i.style.width = (100 * G.Util.clamp(pr.hp / pr.maxHp, 0, 1)) + '%'; el('span', '', hb, `${Math.ceil(pr.hp)}/${pr.maxHp}`); }
      // vị trí (cập nhật sống mỗi nửa giây)
      el('div', 'ciSec', body, '📍 Vị trí');
      const loc = el('div', 'ciLoc', body);
      const fill = () => {
        const q = CI.profile(st.arg, S); loc.textContent = ''; if (!q) return;
        const w = q.where; if (!w) { el('div', 'note', loc, 'Không rõ người này đang ở đâu (không có trong bản đồ này).'); return; }
        for (const [k, v] of [['Bản đồ', w.mapName], ['Tọa độ', w.tile ? `${w.tile.x}, ${w.tile.y}` : '—'], ['Cách bạn', w.dist == null ? '—' : w.here && w.dist === 0 ? 'ngay cạnh' : w.dist + ' ô'], ['Trạng thái', w.status]]) { const r = el('div', 'row', loc); el('span', '', r, k); el('b', '', r, v); }
      };
      fill(); st.live = fill;
      if (pr.kind !== 'player') {
        const acts = el('div', 'ciActs', body), btn = (t, fn, dis) => { const b = el('button', 'gbtn sm', acts, t); if (dis) b.disabled = true; else b.onclick = fn; return b; };
        const w = pr.where;
        btn('🧭 Đi tới', () => {
          if (!w) return; const find = () => { const e = (S.bots || []).find(b => b.name === pr.name); return e ? e.tile : w.tile; };
          const r = G.Nav.goTo(S, { mapId: w.mapId, tile: w.here ? find : w.tile, reach: 2, label: pr.name }); if (!r.ok) say({ dead: 'Bạn đang trọng thương, chưa thể đi.', dungeon: 'Đang ở phó bản, hãy ra khỏi phó bản trước.' }[r.reason] || 'Không đi được tới đó.', '#ffd24a');
        }, !w || (w.here && w.dist != null && w.dist <= 2));
        btn('💬 Nhắn riêng', () => { H.whisperTo(pr.name); }, pr.kind === 'unknown');
        if (pr.kind === 'party') btn('➖ Mời ra khỏi đội', () => { G.Party.kick(p, pr.name, S); P.refresh('charinfo'); });
        else btn('➕ Mời vào tổ đội', () => { const r = G.Party.invite(p, pr.name, S); if (!r.ok) say(G.Party.WHY[r.reason] || 'Không mời được.', '#ffd24a'); P.refresh('charinfo'); }, pr.kind === 'unknown');
      }
      el('div', 'ciSec', body, '🎽 Trang bị');
      const eq = el('div', 'ciEq', body);
      for (const r of CI.rows(pr)) {
        const row = el('div', 'ciRow', eq); el('span', 'ciSl', row, r.label);
        if (r.item) { const c = P.itemCell(row, { id: r.item.id, qty: 1, dur: r.item.dur, plus: r.item.plus, gem: r.item.gem }); c.style.width = c.style.height = '34px'; const it = G.Data.Items[r.item.id]; const n = el('span', 'ciIt', row, r.name + (r.item.plus > 0 ? ` +${r.item.plus}` : '')); n.style.color = it.set ? '#7be07b' : '#e8dcb8'; }
        else el('span', 'ciNone', row, 'Chưa có');
      }
      if (pr.kind !== 'player') el('div', 'note', body, 'Trang bị của người khác được suy ra từ cấp độ của họ.');
    } });

  // ---- Sơn Hà Xã Tắc: ảnh quy hoạch + các đường cổng thật ----
  P.define('guide', { title: 'Sơn Hà Xã Tắc', w: 950, pos: (w, h) => [Math.max(5, (w - Math.min(w - 10, 950)) / 2), 36],
    render(body, p, st) {
      st.tab = st.tab || 0;
      P.tabs(body, ['Địa đồ thế giới', 'Gợi ý luyện cấp'], st.tab, i => { st.tab = i; P.refresh('guide'); });
      if (st.tab === 1) {
        const cur = G.Dialogue.guideFor(p.level);
        el('div', 'note', body, `Cấp hiện tại: Lv${p.level}. Gợi ý nơi luyện cấp theo mốc 10 cấp:`);
        const t = el('div', 'gtable', body);
        for (const g of G.Data.LevelGuide) {
          const r = el('div', 'grow' + (g === cur ? ' on' : ''), t); el('span', 'glv', r, `Lv${g.from}-${g.to - 1}`);
          const m = el('span', 'gmaps', r); for (const n of g.maps) el('span', 'gmap', m, n);
        }
        return;
      }
      const A = G.Data.Atlas, current = G.Map.current && G.Map.current.id;
      el('div', 'note atlas-note', body, 'Đường sáng: cổng đi lại hai chiều đã mở. Đường đứt: địa danh quy hoạch, chưa vào được. Chạm dấu tròn để xem tên và trạng thái.');
      const scroll = el('div', 'atlas-scroll', body), sheet = el('div', 'atlas-sheet', scroll);
      const img = el('img', 'atlas-art', sheet); img.src = 'assets/world/son-ha-xa-tac.webp'; img.alt = 'Địa đồ Sơn Hà Xã Tắc với 11 đường từ Sơn Hà Đế Đô';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'atlas-lines'); svg.setAttribute('viewBox', `0 0 ${A.width} ${A.height}`); svg.setAttribute('aria-hidden', 'true');
      for (const edge of A.edges) {
        const from = A.node[edge.a], to = A.node[edge.b], line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        for (const [k, v] of Object.entries({ x1: from.x, y1: from.y, x2: to.x, y2: to.y })) line.setAttribute(k, v);
        line.setAttribute('class', 'atlas-line ' + edge.type + (A.linked(edge.a, edge.b) ? ' open' : ' planned'));
        svg.appendChild(line);
      }
      sheet.appendChild(svg);
      for (const n of A.nodes) {
        const live = A.active(n), b = el('button', 'atlas-pin' + (live ? ' live' : ' planned') + (n.id === current ? ' current' : ''), sheet, live ? '●' : '○');
        b.style.left = (n.x / A.width * 100) + '%'; b.style.top = (n.y / A.height * 100) + '%';
        b.title = (n.road ? n.road + ' · ' : '') + A.name(n) + (live ? ' · Đã mở' : ' · Quy hoạch');
        b.setAttribute('aria-label', b.title);
        b.onclick = () => { st.selected = n.id; P.refresh('guide'); };
      }
      const selected = A.node[st.selected] || A.node[current] || A.node.duongchau;
      const detail = el('div', 'atlas-detail', body);
      el('b', '', detail, (selected.road ? selected.road + ' · ' : '') + A.name(selected));
      el('span', '', detail, A.active(selected) ? (selected.id === current ? 'Đang ở đây' : 'Đã mở · có thể đi qua cổng trong game') : 'Quy hoạch · chưa có map chơi hoặc cổng');
      if (A.active(selected) && selected.id !== current) el('button', 'gbtn sm', detail, 'Tìm đường').onclick = () => G.Events.emit('navMap', { id: selected.id });
      el('div', 'note', body, 'Ảnh địa đồ có 52 bãi quái dự kiến. Hiện game có 6 vùng quái riêng và vành săn quanh khu dân cư; các điểm chưa có cảnh chơi chỉ hiển thị quy hoạch.');
    } });

  // ---- Bang hội ----
  P.define('guild', { title: 'Bang hội', w: 400, pos: (w, h) => [Math.max(10, w / 2 - 200), 90],
    render(body, p, st) {
      const Gd = G.Guild, bots = (P.ctx && P.ctx.bots) || [];
      const h = el('div', 'ghead', body); h.style.borderColor = Gd.colorFor(p);
      el('div', 'gname', h, p.guild || 'Chưa gia nhập bang'); el('div', 'grank', h, p.guild ? `Chức danh: ${p.rank || 'Bang Chúng'}  ·  Cống hiến: ${p.guildContrib || 0}` : 'Hãy gia nhập một bang hội bên dưới');
      if (p.guild) {
        const nx = Gd.nextStep(p), cur = Gd.RANK_STEPS.find(x => x.rank === p.rank) || Gd.RANK_STEPS[0];
        if (nx) { const bar = el('div', 'gbar', body); const fill = el('div', 'gfill', bar); fill.style.width = Math.min(100, Math.round(((p.guildContrib || 0) - cur.need) / (nx.need - cur.need) * 100)) + '%'; el('div', 'note', body, `Còn ${nx.need - (p.guildContrib || 0)} điểm cống hiến để thăng ${nx.rank}.`); }
        else el('div', 'note', body, 'Bạn đã đạt chức cao nhất mà hiệp khách có thể giữ: Phó Bang.');
        el('div', 'note', body, `Lợi ích: +${Math.round(cur.exp * 100)}% EXP, bổng lộc ngày ${cur.stipend} Ngân Lượng. Cống hiến nhận từ: đánh quái, hạ boss, phó bản, chiến trường, nhiệm vụ ngày.`);
        const row = el('div', 'btnrow', body), ready = Gd.stipendReady(p);
        const pay = el('button', 'gbtn', row, ready ? `Nhận bổng lộc (+${cur.stipend})` : 'Đã nhận bổng lộc hôm nay'); pay.disabled = !ready; pay.onclick = () => { Gd.claimStipend(p); P.refresh('guild'); };
        const lv = el('button', 'gbtn', row, st.leaveArmed ? 'Bấm lần nữa để rời bang' : 'Rời bang'); if (st.leaveArmed) lv.style.color = '#ff8a7a';
        lv.onclick = () => { if (!st.leaveArmed) { st.leaveArmed = true; setTimeout(() => { st.leaveArmed = false; P.refresh('guild'); }, 4000); P.refresh('guild'); return; } st.leaveArmed = false; Gd.leave(p); P.refresh('guild'); };
      }
      el('div', 'mapname', body, 'Các bang hội');
      for (const g of Gd.GUILDS) {
        const r = el('div', 'mrow', body); const dot = el('span', 'gdot', r); dot.style.background = g.color; el('span', 'mnm', r, g.name); el('span', 'msl', r, g.faction === 'Tong' ? 'Tống' : 'Kim');
        const b = el('button', 'gbtn sm', r, p.guild === g.name ? 'Đã vào' : (p.guild ? 'Chuyển' : 'Gia nhập')); b.disabled = p.guild === g.name;
        b.onclick = () => { Gd.join(p, g.name); P.refresh('guild'); };
      }
      if (p.guild) el('div', 'note', body, 'Chuyển sang bang khác sẽ mất điểm cống hiến.');
      el('div', 'mapname', body, 'Thành viên đang hoạt động');
      const mem = p.guild ? bots.filter(b => b.guild === p.guild) : [];
      if (!mem.length) el('div', 'note', body, p.guild ? 'Chưa có thành viên nào trực tuyến ở bản đồ này.' : 'Gia nhập bang để thấy thành viên.');
      for (const b of mem.slice(0, 12)) { const r = el('div', 'mrow', body); el('span', 'mnm', r, b.name); el('span', 'msl', r, b.rank || 'Bang Chúng'); el('span', 'mpr', r, 'Lv' + b.level); }
      el('div', 'note', body, 'Chức danh: ' + Gd.RANKS.join(' › '));
    } });

  // ---- Cài đặt ----
  P.define('settings', { title: 'Hệ thống', w: 340, pos: (w, h) => [Math.max(10, w / 2 - 170), 100],
    render(body, p) {
      const b = el('div', 'btnrow', body);
      const online = !!(G.Main && G.Main.online);   // online: lưu trên máy chủ, đăng xuất thay cho xóa dữ liệu, không sao lưu thủ công
      el('button', 'gbtn', b, 'Lưu ngay').onclick = () => { if (online) { G.Main.saveNow(); say('Đã gửi bản lưu lên máy chủ', '#7be07b'); } else say(G.Save.save(p) ? 'Đã lưu tiến trình' : 'Không thể lưu (trình duyệt chặn lưu trữ)', G.Save.save(p) ? '#7be07b' : '#ff6a5a'); };
      if (online) el('button', 'gbtn', b, 'Đăng xuất').onclick = () => { G.Main.saveNow(); G.Net.request('logout', {}, () => {}); G.Net.setToken(null); G.Main.suppressSave = true; setTimeout(() => location.reload(), 400); };
      const rs = el('button', 'gbtn', online ? document.createElement('div') : b, 'Xóa dữ liệu & chơi lại'); let armed = null; // xác nhận hai bước (confirm() bị chặn trong khung artifact)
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
      const fixed = [['Click / chạm', 'Di chuyển / chọn quái / nói chuyện NPC'], ['W A S D / ←↑↓→', 'Đi bộ (cần ảo trên điện thoại)'], ['1-9', 'Kỹ năng'], ['Alt+Space', 'Tự nhặt đồ'], ['Enter', 'Mở khung chat'], ['Esc', 'Đóng bảng / hủy']];
      const t = el('div', 'keys', body); for (const [k, d] of fixed) { const r = el('div', 'krow', t); el('kbd', '', r, k); el('span', '', r, d); }
      const In = G.Input, nice = c => c.replace(/^Key/, '');
      el('div', 'clab', body, 'Bấm vào phím để đổi (WASD, mũi tên, số 1-9 không đổi được):');
      const kt = el('div', 'keys kgrid', body);
      for (const a of Object.keys(In.bindings())) {
        const r = el('div', 'krow', kt); el('span', '', r, In.LABELS[a]); const b = el('button', 'kb', r, nice(In.bindings()[a]));
        b.onclick = () => {
          b.textContent = 'Nhấn phím…'; b.classList.add('wait');
          const h = ev => {
            ev.preventDefault(); ev.stopPropagation(); window.removeEventListener('keydown', h, true);
            if (ev.code === 'Escape') { P.refresh('settings'); return; }
            const res = In.rebind(a, ev.code);
            if (!res.ok) say('Không dùng được phím này', '#ff6a5a'); else { In.save(); say(res.swapped ? `Đã đổi, hoán đổi với "${In.LABELS[res.swapped]}"` : 'Đã đổi phím', '#7be07b'); }
            P.refresh('settings');
          };
          window.addEventListener('keydown', h, true);
        };
      }
      el('button', 'gbtn', el('div', 'btnrow', body), 'Khôi phục phím mặc định').onclick = () => { In.reset(); In.save(); P.refresh('settings'); };
      if (online) return;
      el('div', 'mapname', body, 'Sao lưu dữ liệu');
      const ta = el('textarea', 'dataio', body); ta.placeholder = 'Mã sao lưu hiện ở đây — hoặc dán mã để nhập'; ta.addEventListener('keydown', e => e.stopPropagation());
      const bb = el('div', 'btnrow', body);
      el('button', 'gbtn', bb, 'Xuất').onclick = () => { ta.value = G.Save.exportString(p); ta.select(); try { navigator.clipboard.writeText(ta.value); say('Đã tạo mã sao lưu (và sao chép nếu được)', '#7be07b'); } catch (e) { say('Đã tạo mã sao lưu, hãy sao chép thủ công', '#7be07b'); } };
      el('button', 'gbtn', bb, 'Nhập').onclick = () => {
        if (!G.Save.importString(ta.value)) { say('Mã sao lưu không hợp lệ', '#ff6a5a'); return; }
        if (G.Main) G.Main.suppressSave = true;
        if (G.Save.applyImport(ta.value)) location.reload(); else { if (G.Main) G.Main.suppressSave = false; say('Không thể lưu (trình duyệt chặn lưu trữ)', '#ff6a5a'); }
      };
    } });
})();
