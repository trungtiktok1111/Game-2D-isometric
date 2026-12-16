// Tường thành: hình mảnh tường nằm đúng trên khối 2×2 ô chặn của nó (không vẽ lùi ra sau để lại dải cát trống mà người không bước vào được);
// trong chỉnh sửa bản đồ, tường là vật chiếm ô thật: to lên thì chiếm thêm ô, ô chặn đi theo hình.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), ME = G.MapEdit, Map = G.Map, D = G.Data, HH = 16;
const WALL = /^ht_(tuong_[uv]|thap_tuong)$/;
const city = () => { const m = D.Maps.phuong_tuong; if (!m.scenery) m.scenery = m.props.map(Map.propScenery); Map.current = m; return m; };

test('mảnh tường và tháp có mặt đế 2×2 trùng khối ô chặn (#) của tường', () => {
  const m = city(), ws = m.props.filter(p => WALL.test(p.k)); assert.ok(ws.length > 150);
  for (const w of ws) { assert.equal(w.fp, 2, w.k + '@' + w.x + ',' + w.y);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) assert.equal(m.tiles[w.y + j][w.x + i], 3, 'ô dưới tường phải chặn ' + w.k + '@' + w.x + ',' + w.y); }
});
test('đáy hình tường nằm trong khối 2×2 (giữa tâm khối và đỉnh trước), không lùi ra sau', () => {
  const Z = { x: 0, y: 0, w: 0, h: 0 };
  for (const k of ['ht_tuong_u', 'ht_tuong_v', 'ht_thap_tuong']) { const b = Map.propBox({ kind: k, x: 0, y: 0, fp: 2, s: 2, prop: true }, Z);
    assert.ok(b.by >= 2 * HH && b.by <= 4 * HH + 8, k + ' đáy ở ' + b.by + ' (khối: tâm ' + 2 * HH + ', đỉnh trước ' + 4 * HH + ')'); }
});
test('chỉnh sửa bản đồ: tường chiếm đúng 2×2 ô; phóng to gấp đôi thì chiếm 4×4 ô và chặn đường ở đó', () => {
  ME.reset({ storage: null }); const m = city(); ME.apply(m);
  const w = m.scenery.find(o => o.kind === 'ht_tuong_u'), c = ME.cells(w); assert.equal(c.length, 4, JSON.stringify(c));
  const r = ME.scaleMany(m, [w.eid], 4, { overlap: true }); assert.equal(r.scaled, 1);
  const n = m.scenery.find(o => o.eid === w.eid), c2 = ME.cells(n); assert.equal(c2.length, 16);
  for (const [x, y] of c2) assert.equal(m.edWalk[y * m.w + x], 0, 'ô ' + x + ',' + y + ' phải chặn');
  ME.reset({ storage: null });
});
test('áp lớp chỉnh sửa không mở lỗ nào trên tường thành', () => {
  ME.reset({ storage: null }); const m = city(); ME.apply(m); let open = 0;
  for (const p of m.props) if (WALL.test(p.k)) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const v = m.edWalk[(p.y + j) * m.w + p.x + i]; if (v === 1) open++; }
  assert.equal(open, 0);
});
