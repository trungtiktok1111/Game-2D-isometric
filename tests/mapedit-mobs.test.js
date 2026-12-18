// Kho tài nguyên có quái: đặt quái thường (cả bãi: số con, bán kính), Boss, Boss thế giới lên bản đồ; xóa, dời, sao chép, hoàn tác, xuất file như vật khác.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const ME = G.MapEdit, Map = G.Map;
function mk(id = 'mobmap') {
  const w = 40, h = 40, tiles = Array.from({ length: h }, () => Array(w).fill(0)); tiles[3][3] = 3;
  const m = { id, w, h, tiles, npcs: [], portals: [], spawn: { x: 20, y: 20 }, safeZone: null, scenery: [{ x: 5, y: 5, kind: 'nha', fp: 2, prop: true }] };
  Map.current = m; return m;
}
const fresh = () => ME.reset({ storage: null });

test('mapedit quái: kho tài nguyên có nhóm Quái, mỗi quái có bản thường và Boss, cùng 10 Boss thế giới', () => {
  const c = ME.fullCatalog(null).filter(x => x.group === 'm');
  const nMon = Object.keys(G.Data.Monsters).length;
  assert.equal(c.filter(x => x.tier === 'thuong').length, nMon); assert.equal(c.filter(x => x.tier === 'boss').length, nMon); assert.equal(c.filter(x => x.tier === 'tg').length, 10);
  const b = c.find(x => x.kind === 'mob:soi_xam:boss'); assert.equal(b.level, G.Data.Monsters.soi_xam.level); assert.equal(b.band, '1–10'); assert.equal(b.color, '#4be04b');
  assert.ok(ME.GROUPS.m);
});
test('mapedit quái: đặt bãi quái thường giữ số con và bán kính; quái không chặn đường và không đè vật', () => {
  fresh(); const m = mk(); ME.apply(m);
  const r = ME.place(m, 'mob:soi_xam:thuong', 10, 10, { n: 7, r: 5 }); assert.ok(r.ok);
  assert.equal(m.scenery.some(o => o.mob), false, 'quái không nằm trong danh sách cảnh');
  assert.equal(m.edMobs.length, 1); const e = m.edMobs[0];
  assert.deepEqual([e.mob, e.tier, e.n, e.r, e.x, e.y], ['soi_xam', 'thuong', 7, 5, 10, 10]); assert.ok(e.eid);
  assert.equal(Map.isWalkable(10, 10), true);
});
test('mapedit quái: Boss đặt từng con, Boss thế giới hình tạm cách ly', () => {
  fresh(); const m = mk(); ME.apply(m);
  ME.place(m, 'mob:soi_xam:boss', 12, 12, { n: 9, r: 4 });
  assert.equal(ME.place(m, 'mob:kim_giap_thien_tuong:tg', 15, 15, { n: 3 }).reason, 'quarantined');
  assert.deepEqual(m.edMobs.map(e => [e.tier, e.n, e.r]), [['boss', 1, 0]]);
});
test('mapedit quái: không đặt lên núi, nước hay trong khu an toàn', () => {
  fresh(); const m = mk(); m.safeZone = { x0: 30, y0: 30, x1: 35, y1: 35 }; ME.apply(m);
  assert.equal(ME.place(m, 'mob:soi_xam:boss', 3, 3).ok, false);
  assert.equal(ME.place(m, 'mob:soi_xam:boss', 32, 32).ok, false);
  assert.equal(ME.place(m, 'mob:soi_xam:boss', 5, 5).ok, false, 'chân nhà: quái phải đứng chỗ đi được');
  assert.equal(ME.place(m, 'mob:soi_xam:boss', 8, 8).ok, true);
});
test('mapedit quái: xóa, dời, sao chép, hoàn tác', () => {
  fresh(); const m = mk(); ME.apply(m);
  const id = ME.place(m, 'mob:soi_xam:boss', 12, 12).id;
  assert.ok(ME.move(m, id, 14, 13).ok); assert.deepEqual([m.edMobs[0].x, m.edMobs[0].y], [14, 13]);
  const c = ME.copy(m, id, { shape: 'ngang', n: 3, gap: 2 }); assert.equal(c.placed, 3); assert.equal(m.edMobs.length, 4);
  ME.undo(m); assert.equal(m.edMobs.length, 1);
  ME.del(m, id); assert.equal(m.edMobs.length, 0); ME.undo(m); assert.equal(m.edMobs.length, 1);
});
test('mapedit quái: xuất file rồi đóng vào game cho mọi người giữ nguyên quái', () => {
  fresh(); const m = mk('mobmap2'); ME.apply(m); ME.place(m, 'mob:hoa_xa:thuong', 10, 10, { n: 4, r: 3 });
  const out = JSON.parse(ME.exportJSON()); G.Data.MapEdits.mobmap2 = out.mobmap2; fresh();
  const m2 = mk('mobmap2'); ME.apply(m2); assert.equal(m2.edMobs.length, 1); assert.equal(m2.edMobs[0].n, 4); delete G.Data.MapEdits.mobmap2;
});
test('mapedit quái: đọc quái đã đặt của bản đồ khác mà không cần nạp bản đồ đó', () => {
  fresh(); const m = mk('mobmap3'); ME.apply(m);
  // Baked historical map edits remain readable even when the asset is C.
  G.Data.MapEdits.mobmap3 = [{ t:'add', id:'old_boss', o:{...ME.template('mob:kim_giap_thien_tuong:tg'), x:10, y:10} }];
  assert.deepEqual(ME.mobsOf('mobmap3').map(e => e.mob), ['kim_giap_thien_tuong']);
  ME.apply(m); assert.equal(m.edMobs.length,1);
  assert.equal(ME.copy(m,'old_boss',{shape:'ngang',n:3}).reason,'quarantined');
  delete G.Data.MapEdits.mobmap3;
});
test('mapedit thu phóng: vừa khung cả bản đồ, giữ điểm dưới chuột khi lăn', () => {
  const m = { w: 900, h: 900 }, z = ME.fitZoom(m, 1900, 900);
  assert.ok(z > 0 && z < 0.05); assert.ok(900 * 64 * z <= 1900 && 900 * 32 * z <= 900);
  const v = { z: 1, x: 1000, y: 500 }, before = ME.viewToWorld(v, 300, 200, 1900, 900), v2 = ME.zoomAbout(v, 0.5, 300, 200, 1900, 900, 0.01, 2), after = ME.viewToWorld(v2, 300, 200, 1900, 900);
  assert.equal(v2.z, 0.5); assert.ok(Math.abs(before.x - after.x) < 1e-6 && Math.abs(before.y - after.y) < 1e-6);
  assert.equal(ME.zoomAbout(v, 100, 0, 0, 1900, 900, 0.01, 2).z, 2); assert.equal(ME.zoomAbout(v, 0.0001, 0, 0, 1900, 900, 0.01, 2).z, 0.01);
});
