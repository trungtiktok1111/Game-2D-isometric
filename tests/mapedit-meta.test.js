// Chỉnh sửa bản đồ: thống kê tài nguyên, xóa hàng loạt (một / nhiều / cả loại / tất cả), đổi cỡ bản đồ, đổi tên bản đồ — game tự đồng bộ.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const ME = G.MapEdit, Map = G.Map, D = G.Data;
const fresh = () => ME.reset({ storage: null });
// bản đồ dựng tay, đưa vào G.Data.Maps để cổng của bản đồ khác trỏ tới được
function mk(id = 'mt', w = 60, h = 50) {
  const tiles = Array.from({ length: h }, () => Array(w).fill(0)), ground = Array.from({ length: h }, () => Array(w).fill(1));
  const m = { id, name: 'Thử ' + id, w, h, tiles, ground, outer: 1, theme: 'grass', spawn: { x: 30, y: 25 }, bossSpawn: { x: 40, y: 40 },
    npcs: [{ id: 'npc1', x: 10, y: 10 }], portals: [{ x: 55, y: 45, to: 'mt_khac', toX: 5, toY: 5 }],
    monsterSpawns: [{ monster: 'soi_xam', x: 20, y: 20, count: 4 }, { monster: 'soi_xam', x: 45, y: 30, count: 4 }, { monster: 'heo_trang', x: 12, y: 40, count: 3 }],
    labels: [{ text: 'Bãi', x: 20, y: 20, kind: 'hunt' }], zones: [{ name: 'Z', lv: [1, 5], x0: 5, y0: 5, x1: 25, y1: 25 }],
    props: [{ k: 'cay', x: 3, y: 3, fp: 1 }, { k: 'cay', x: 8, y: 30, fp: 1 }, { k: 'cay', x: 50, y: 40, fp: 1 }, { k: 'da', x: 15, y: 15, fp: 1 }, { k: 'nha', x: 35, y: 10, fp: 2 }] };
  m.scenery = m.props.map(Map.propScenery);
  D.Maps[id] = m; return m;
}
function other() { const m = mk('mt_khac', 20, 20); m.portals = [{ x: 3, y: 3, to: 'mt', toX: 54, toY: 44 }]; m.monsterSpawns = []; return m; }
const load = id => { const m = D.Maps[id]; m.scenery = m.props.map(Map.propScenery); m._edBase = null; Map.current = m; ME.apply(m); return m; };
const cleanup = () => { delete D.Maps.mt; delete D.Maps.mt_khac; };

test('thống kê: đếm từng loại vật, quái đặt từ kho và bãi quái có sẵn', () => {
  fresh(); mk(); other(); ME.applyMeta(); const m = load('mt');
  ME.place(m, 'mob:soi_xam:boss', 28, 22);
  const st = ME.stats(m), by = k => st.find(s => s.kind === k);
  assert.equal(by('cay').count, 3); assert.equal(by('da').count, 1); assert.equal(by('nha').count, 1);
  assert.equal(by('mob:soi_xam:boss').count, 1);
  assert.equal(by('spawn:soi_xam').count, 2, 'hai bãi sói'); assert.equal(by('spawn:soi_xam').group, 'spawn'); assert.equal(by('spawn:heo_trang').count, 1);
  assert.deepEqual(st.map(s => s.count), st.map(s => s.count).slice().sort((a, b) => b - a), 'nhiều nhất lên đầu');
  cleanup();
});
test('xóa nhiều vật một lần, một bước hoàn tác', () => {
  fresh(); mk(); other(); ME.applyMeta(); const m = load('mt');
  const ids = m.scenery.filter(o => o.kind === 'cay').slice(0, 2).map(o => o.eid), n0 = ME.ops('mt').length;
  assert.equal(ME.delMany(m, ids).removed, 2); assert.equal(m.scenery.filter(o => o.kind === 'cay').length, 1); assert.equal(ME.ops('mt').length, n0 + 1);
  ME.undo(m); assert.equal(m.scenery.filter(o => o.kind === 'cay').length, 3);
  cleanup();
});
test('xóa hết một loại, nhiều loại, xóa cả bãi quái có sẵn', () => {
  fresh(); mk(); other(); ME.applyMeta(); const m = load('mt');
  ME.delKinds(m, ['cay']); assert.equal(m.scenery.some(o => o.kind === 'cay'), false); assert.equal(m.scenery.length, 2);
  ME.delKinds(m, ['da', 'spawn:soi_xam']); assert.deepEqual(m.scenery.map(o => o.kind), ['nha']);
  assert.deepEqual(D.Maps.mt.monsterSpawns.map(s => s.monster), ['heo_trang'], 'bãi sói có sẵn đã xóa khỏi dữ liệu bản đồ');
  ME.undo(m); assert.equal(D.Maps.mt.monsterSpawns.length, 3); assert.equal(m.scenery.filter(o => o.kind === 'da').length, 1);
  cleanup();
});
test('xóa tất cả tài nguyên của bản đồ (vật, quái đặt, bãi quái) trong một bước', () => {
  fresh(); mk(); other(); ME.applyMeta(); const m = load('mt'); ME.place(m, 'mob:soi_xam:thuong', 28, 22, { n: 3, r: 2 });
  ME.delAll(m); assert.equal(m.scenery.length, 0); assert.equal(m.edMobs.length, 0); assert.equal(D.Maps.mt.monsterSpawns.length, 0);
  ME.undo(m); assert.equal(m.scenery.length, 5); assert.equal(m.edMobs.length, 1); assert.equal(D.Maps.mt.monsterSpawns.length, 3);
  cleanup();
});
test('đổi tên bản đồ: tên mới ở dữ liệu bản đồ; hoàn tác trả tên cũ', () => {
  fresh(); mk(); other(); ME.applyMeta(); const m = load('mt');
  ME.rename(m, 'Hắc Phong Lĩnh'); assert.equal(D.Maps.mt.name, 'Hắc Phong Lĩnh'); assert.equal(D.Maps.mt.id, 'mt', 'mã bản đồ không đổi');
  assert.equal(ME.rename(m, '   ').ok, false, 'tên trống không nhận');
  ME.undo(m); assert.equal(D.Maps.mt.name, 'Thử mt');
  cleanup();
});
test('đổi cỡ giữ phía trên: phần thêm ở cạnh xa, nền theo khí hậu, đồ vật giữ nguyên chỗ', () => {
  fresh(); mk(); other(); ME.applyMeta(); let m = load('mt');
  assert.ok(ME.resize(m, 80, 70, 'tren').ok); m = load('mt');
  assert.equal(m.w, 80); assert.equal(m.h, 70); assert.equal(m.tiles.length, 70); assert.equal(m.tiles[0].length, 80); assert.equal(m.ground[69][79], 1, 'nền phần thêm theo nền chính của vùng');
  assert.deepEqual([m.spawn.x, m.spawn.y], [30, 25]); assert.ok(m.scenery.some(o => o.kind === 'nha' && o.x === 35 && o.y === 10));
  cleanup();
});
test('đổi cỡ giữ tâm: mọi thứ dời theo, cổng của bản đồ khác trỏ tới cũng dời theo', () => {
  fresh(); mk(); other(); ME.applyMeta(); let m = load('mt');
  ME.resize(m, 80, 70, 'tam'); m = load('mt');
  assert.deepEqual([m.spawn.x, m.spawn.y], [40, 35]); assert.deepEqual([m.npcs[0].x, m.npcs[0].y], [20, 20]); assert.deepEqual([m.monsterSpawns[0].x, m.monsterSpawns[0].y], [30, 30]);
  assert.deepEqual([m.zones[0].x0, m.zones[0].y1], [15, 35]); assert.deepEqual([m.labels[0].x, m.labels[0].y], [30, 30]);
  assert.ok(m.scenery.some(o => o.kind === 'nha' && o.x === 45 && o.y === 20), 'vật dời theo');
  const p = D.Maps.mt_khac.portals[0]; assert.deepEqual([p.toX, p.toY], [64, 54]);
  cleanup();
});
test('thu nhỏ: vật ngoài phần cắt bị bỏ; NPC, cổng, điểm xuất hiện, bãi quái bị đẩy vào trong và đứng chỗ đi được', () => {
  fresh(); mk(); other(); ME.applyMeta(); let m = load('mt');
  ME.resize(m, 40, 40, 'tren'); m = load('mt');
  assert.equal(m.w, 40); assert.ok(!m.scenery.some(o => o.x >= 40 || o.y >= 40)); assert.ok(m.scenery.some(o => o.kind === 'da'));
  for (const q of [m.spawn, m.bossSpawn, ...m.npcs, ...m.portals, ...m.monsterSpawns]) { assert.ok(q.x >= 0 && q.y >= 0 && q.x < 40 && q.y < 40, JSON.stringify(q)); assert.notEqual(m.tiles[q.y][q.x], 3); }
  const p = D.Maps.mt_khac.portals[0]; assert.ok(p.toX < 40 && p.toY < 40, 'cổng nơi khác trỏ vào vẫn nằm trong bản đồ');
  cleanup();
});
test('đổi cỡ: chặn ngoài giới hạn 40–900; hoàn tác trả cỡ cũ', () => {
  fresh(); mk(); other(); ME.applyMeta(); let m = load('mt');
  assert.equal(ME.resize(m, 39, 50, 'tren').ok, false); assert.equal(ME.resize(m, 60, 901, 'tren').ok, false);
  ME.resize(m, 100, 100, 'tam'); m = load('mt'); assert.equal(m.w, 100);
  ME.undo(m); m = load('mt'); assert.equal(m.w, 60); assert.deepEqual([m.spawn.x, m.spawn.y], [30, 25]);
  cleanup();
});
test('đổi cỡ rồi đặt / dời vật: vị trí lưu đúng, xuất file rồi nạp lại vẫn đúng chỗ', () => {
  fresh(); mk(); other(); ME.applyMeta(); let m = load('mt');
  ME.resize(m, 80, 70, 'tam'); m = load('mt');
  const id = ME.place(m, 'dq_bui_tre', 70, 60).id; assert.ok(id); ME.move(m, m.scenery.find(o => o.kind === 'da').eid, 33, 33);
  const out = JSON.parse(ME.exportJSON()); fresh(); G.Data.MapEdits.mt = out.mt; mk(); other(); ME.applyMeta(); m = load('mt');
  assert.equal(m.w, 80); assert.ok(m.scenery.some(o => o.kind === 'dq_bui_tre' && o.x === 70 && o.y === 60)); assert.ok(m.scenery.some(o => o.kind === 'da' && o.x === 33 && o.y === 33));
  delete G.Data.MapEdits.mt; cleanup();
});
test('máy chủ dùng cùng dữ liệu: bản đồ đã đổi cỡ trong file chỉnh sửa có ô đi lại đúng cỡ mới', () => {
  const gd = require('../server/gamedata'); const SG = gd.load(); const ids = Object.keys(SG.Data.Maps);
  assert.ok(ids.length > 10); for (const id of ids.slice(0, 3)) { const m = SG.Data.Maps[id]; assert.equal(m.tiles.length, m.h); }
});
test('đổi cỡ Sơn Hà Đế Đô (cảnh dựng theo vị trí cố định): lầu gác, cửa hiệu dời theo, không mất', () => {
  // environment.js (dựng cảnh lúc nạp bản đồ) chạy trên một bản sao của G.Map để không đổi cách nạp bản đồ của các bài kiểm thử khác
  const EM = Object.create(Map), src = require('fs').readFileSync(require('path').join(__dirname, '../js/environment.js'), 'utf8');
  new Function('globalThis', src)({ Game: Object.assign(Object.create(G), { Map: EM }) });
  const ld = id => { const m = EM.load(id); m._edBase = null; ME.apply(m); return m; };
  fresh(); const m0 = ld('duongchau'), n0 = m0.scenery.length; assert.ok(n0 > 10);
  ME.resize(m0, 120, 120, 'tam'); const m = ld('duongchau');
  assert.equal(m.scenery.length, n0); const sh = ME.shiftOf(m); assert.ok(m.scenery.some(o => o.kind === 'pavilion' && o.x >= sh.dx && o.y >= sh.dy));
  ME.undo(m); assert.equal(ld('duongchau').w, 50); assert.equal(Map.current.scenery.length, n0);
});
