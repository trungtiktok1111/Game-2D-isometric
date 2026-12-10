(function () {
  const G = globalThis.Game, P = G.Panels, el = P.el, H = G.HUD;
  const say = (t, c) => H.toast(t, c);
  // ---- Rương Chứa Đồ: bấm món trong rương để lấy ra (chỉ tại điểm rương); bấm món trong túi (khi rương mở) để gửi vào ----
  P.define('chest', { title: 'Rương Chứa Đồ', w: 372, pos: (w, h) => [Math.max(10, w / 2 - 420), 120],
    render(body, p) {
      const g = el('div', 'grid', body); g.style.gridTemplateColumns = 'repeat(8,40px)';
      const near = G.Chest.nearChest(p);
      p.chest.forEach((s, i) => {
        const c = P.itemCell(g, s); if (!s) return;
        c.onclick = () => { H.hideTip(); const r = G.Chest.withdraw(p, i, s.qty); if (!r.ok) say(G.Chest.REASON[r.reason] || 'Không lấy ra được', '#ff6a5a'); };
        c.oncontextmenu = e => { e.preventDefault(); H.hideTip(); const r = G.Chest.withdraw(p, i, 1); if (!r.ok) say(G.Chest.REASON[r.reason] || 'Không lấy ra được', '#ff6a5a'); };
      });
      el('div', 'note', body, `Đã dùng ${p.chest.filter(Boolean).length}/${p.chest.length} ô. ` + (near ? 'Bấm món trong rương để lấy ra; mở Vật phẩm rồi bấm món trong túi để gửi vào.' : 'Bạn đang xa điểm Rương Chứa Đồ: chỉ xem được, không lấy ra được.'));
      const b = el('div', 'btnrow', body); el('button', 'gbtn', b, 'Mở túi').onclick = () => P.open('inventory');
    } });
  // ---- Thông Thiên Lệnh: danh sách nơi đến ----
  const KIND = { town: 'Thành trì', field: 'Vùng luyện cấp', dungeon: 'Phó bản' };
  P.define('tele', { title: 'Thông Thiên Lệnh', w: 400, pos: (w, h) => [Math.max(10, w / 2 - 200), 90],
    render(body, p) {
      const has = G.Inventory.count(p, 'thong_thien_lenh') > 0, here = G.Map.current && G.Map.current.id;
      if (!has) el('div', 'note', body, G.Travel.REASON.noToken);
      for (const d of G.Travel.destinations(p)) {
        const r = el('div', 'row trow' + (d.id === here ? ' here' : ''), body);
        const nm = el('span', '', r, `${d.name}`); nm.title = KIND[d.kind];
        el('span', 'note', r, d.kind === 'dungeon' ? `Phó bản (từ cấp ${d.lv[0]})` : d.kind === 'town' ? 'Thành trì' : `Cấp ${d.lv[0]}–${d.lv[1]}`);
        const why = d.ok ? '' : d.reason === 'level' ? `Cần cấp ${d.need}` : d.reason === 'sect' ? `Cần môn phái ${(G.Data.Sects[d.need] || {}).name || d.need}` : (G.Travel.REASON[d.reason] || 'Chưa vào được');
        const b = el('button', 'gbtn sm', r, d.id === here ? 'Đang ở đây' : 'Đến'); b.disabled = !has || !d.ok || d.id === here; if (!d.ok) b.title = why;
        if (!d.ok) el('span', 'note red', r, why);
        b.onclick = () => G.Events.emit('ui', { action: 'tele:' + d.id });
      }
      el('div', 'note', body, 'Dùng vô hạn số lần. Nơi có điều kiện vào thì vẫn phải đủ điều kiện. Không dùng được trong phó bản/chiến trường.');
    } });
  G.Events.on('chestChanged', () => P.refresh('chest'));
})();
