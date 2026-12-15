(function () {
  // Ngũ hành trang bị: mỗi món mang một hệ. 10 ô nối nhau bằng 20 mũi tên; mũi tên A→B "kích hoạt" một thuộc tính ẩn của B
  // khi hệ của A tương sinh ra hệ của B (Kim sinh Thủy, Thủy sinh Mộc, Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim).
  // Mỗi ô nhận đúng 2 mũi tên → mỗi món có 2 dòng ẩn; cả bộ có tối đa 20 dòng.
  const G = globalThis.Game, NH = G.NguHanh = {};
  NH.ELEMENTS = ['kim', 'thuy', 'moc', 'hoa', 'tho'];
  NH.GEN = { kim: 'thuy', thuy: 'moc', moc: 'hoa', hoa: 'tho', tho: 'kim' };
  NH.COLOR = { kim: '#f2d25a', thuy: '#4aa8ff', moc: '#5ac85a', hoa: '#ff5a3a', tho: '#c08a4a' };
  NH.MOTHER = Object.fromEntries(Object.entries(NH.GEN).map(([a, b]) => [b, a]));
  NH.SLOTS = ['weapon', 'helmet', 'armor', 'belt', 'boots', 'bracer', 'necklace', 'pendant', 'ring1', 'ring2'];
  NH.LABEL = { weapon: 'Vũ khí', helmet: 'Mũ', armor: 'Trang phục', belt: 'Thắt lưng', boots: 'Giày', bracer: 'Hộ uyển', necklace: 'Dây chuyền', pendant: 'Ngọc bội', ring1: 'Nhẫn trên', ring2: 'Nhẫn dưới' };
  // vòng ngoài: trang sức + vũ khí; vòng trong: y phục; các mũi tên chéo nối hai vòng
  NH.LINKS = [
    ['ring2', 'necklace'], ['necklace', 'weapon'], ['weapon', 'ring1'], ['ring1', 'bracer'], ['bracer', 'ring2'],
    ['belt', 'armor'], ['armor', 'helmet'], ['helmet', 'boots'], ['boots', 'pendant'], ['pendant', 'belt'],
    ['ring2', 'armor'], ['belt', 'necklace'], ['necklace', 'helmet'], ['armor', 'weapon'], ['weapon', 'boots'],
    ['helmet', 'ring1'], ['ring1', 'pendant'], ['boots', 'bracer'], ['bracer', 'belt'], ['pendant', 'ring2'],
  ];
  NH.TOTAL = NH.LINKS.length;
  NH.feeders = slot => NH.LINKS.filter(l => l[1] === slot).map(l => l[0]);
  // thuộc tính ẩn theo ô (dòng 1 do mũi tên thứ nhất kích hoạt, dòng 2 do mũi tên thứ hai), giá trị theo cấp món
  NH.HIDDEN = { weapon: ['dmg', 'acc'], helmet: ['hp', 'def'], armor: ['def', 'hp'], belt: ['hp', 'mp'], boots: ['def', 'acc'],
    bracer: ['dmg', 'acc'], necklace: ['mp', 'dmg'], pendant: ['mp', 'def'], ring1: ['dmg', 'hp'], ring2: ['acc', 'mp'] };
  const VAL = { dmg: lv => 2 + Math.round(lv * 0.5), def: lv => 4 + Math.round(lv * 1.2), hp: lv => 20 + lv * 6, mp: lv => 10 + lv * 3, acc: lv => Math.round((0.01 + lv / 2500) * 1000) / 1000 };
  NH.STATNAME = { dmg: 'Sát thương', def: 'Phòng thủ', hp: 'Sinh lực tối đa', mp: 'Nội lực tối đa', acc: 'Chính xác' };
  NH.hiddenValue = (stat, lv) => VAL[stat](lv || 1);
  NH.fmt = (stat, v) => stat === 'acc' ? `+${(v * 100).toFixed(1)}%` : `+${v}`;
  const items = () => G.Data.Items;
  NH.isGear = it => !!it && (G.Data.GearTypes || []).includes(it.type);
  // hệ của một món: binh khí rèn sẵn hệ thì theo binh khí, còn lại theo hệ đã định khi món ra đời
  NH.elementOf = e => { if (!e) return null; const it = items()[e.id]; return (it && it.element) || (NH.ELEMENTS.includes(e.el) ? e.el : null); };
  NH.roll = (rnd) => NH.ELEMENTS[Math.floor((rnd || Math.random)() * 5) % 5];
  // gắn hệ cho món chưa có (món mới, save cũ); món có hệ cố định thì không cần
  NH.stamp = function (e, rnd) { if (!e) return e; const it = items()[e.id]; if (NH.isGear(it) && !it.element && !NH.ELEMENTS.includes(e.el)) e.el = NH.roll(rnd); return e; };
  const live = e => !!e && !(e.dur <= 0);
  NH.active = function (p) {
    const eq = (p && p.equipment) || {}, out = {};
    for (const s of NH.SLOTS) {
      const e = eq[s], el = live(e) && NH.elementOf(e);
      out[s] = NH.feeders(s).map(f => !!el && live(eq[f]) && NH.GEN[NH.elementOf(eq[f])] === el);
    }
    return out;
  };
  NH.count = p => Object.values(NH.active(p)).reduce((n, a) => n + a.filter(Boolean).length, 0);
  NH.bonus = function (p) {
    const b = { dmg: 0, def: 0, hp: 0, mp: 0, acc: 0 }, act = NH.active(p);
    for (const s of NH.SLOTS) { const e = p.equipment[s], it = e && items()[e.id]; if (!it) continue; act[s].forEach((on, i) => { if (on) { const st = NH.HIDDEN[s][i]; b[st] += NH.hiddenValue(st, it.reqLevel); } }); }
    return b;
  };
  // sơ đồ ngũ giác cho bảng "Ngũ Hành": vòng ngoài (trang sức + binh khí), vòng trong (y phục), nút trong thứ i nằm giữa hai nút ngoài nó nối (nhận từ ngoài i, cấp cho ngoài i+2)
  const OUTER = ['necklace', 'weapon', 'ring1', 'bracer', 'ring2'], INNER = ['helmet', 'boots', 'pendant', 'belt', 'armor'];
  NH.diagram = function (p, size) {
    const S = size || 220, c = S / 2, act = NH.active(p), eq = (p && p.equipment) || {}, nodes = [];
    const put = (list, r, k) => list.forEach((slot, i) => { const a = -Math.PI / 2 + (i + k) * 2 * Math.PI / 5; nodes.push({ slot, x: c + r * Math.cos(a), y: c + r * Math.sin(a), el: (live(eq[slot]) && NH.elementOf(eq[slot])) || null }); });
    put(OUTER, S * 0.38, 0); put(INNER, S * 0.2, 1);
    const arrows = NH.LINKS.map(([from, to]) => ({ from, to, on: act[to][NH.feeders(to).indexOf(from)] }));
    return { nodes, arrows, count: arrows.filter(a => a.on).length };
  };
  // các dòng ẩn của một món để hiện trong bảng thông tin; slot = ô đang mặc (hoặc ô sẽ mặc)
  // worn = món này đang mặc ở ô slot (bảng nhân vật đưa bản sao nên không so được theo đối tượng)
  NH.lines = function (p, e, slot, worn) {
    const it = e && items()[e.id], el = NH.elementOf(e); if (!it || !NH.HIDDEN[slot]) return [];
    const act = p && p.equipment && (worn || p.equipment[slot] === e) ? NH.active(p)[slot] : [false, false], need = el && G.Data.Elements[NH.MOTHER[el]];
    return NH.feeders(slot).map((f, i) => { const st = NH.HIDDEN[slot][i], v = NH.hiddenValue(st, it.reqLevel);
      return `${act[i] ? '✓' : '·'} ${NH.STATNAME[st]} ${NH.fmt(st, v)}` + (act[i] ? '' : ` (cần ${NH.LABEL[f]} hệ ${need || '?'})`); });
  };
})();
