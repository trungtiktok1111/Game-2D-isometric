// Chỉnh sửa bản đồ: tài nguyên nền (cỏ, đất, đá lát, nước, ván, bỏ trống) trong kho, cọ nền, chép / dán vùng nền đè lên nền cũ; tâm bản đồ.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const ME = G.MapEdit, Map = G.Map, D = G.Data;
const fresh = () => ME.reset({ storage: null });
function mk(id = 'mg', w = 40, h = 40, opt = {}) {
  const tiles = Array.from({ length: h }, () => Array(w).fill(0)), ground = opt.noGround ? undefined : Array.from({ length: h }, () => Array(w).fill(0));
  const m = Object.assign({ id, name: 'Nền ' + id, w, h, tiles, theme: 'grass', spawn: { x: 20, y: 20 }, npcs: [], portals: [], monsterSpawns: [],
    props: [{ k: 'dq_bui_tre', x: 5, y: 5, fp: 1 }] }, ground ? { ground, outer: 0 } : {});
  m.scenery = m.props.map(Map.propScenery); D.Maps[id] = m; return m;
}
const load = id => { const m = D.Maps[id]; m.scenery = m.props.map(Map.propScenery); m._edBase = null; Map.current = m; ME.apply(m); return m; };
const cleanup = () => { delete D.Maps.mg; delete D.Maps.mg2; };

test('kho tài nguyên có nhóm Nền: đủ loại nền, tên theo khí hậu vùng', () => {
  fresh(); const m = mk(); load('mg');
  assert.ok(ME.GROUPS.n, 'có nhóm Nền'); const g = ME.catalog(m).filter(c => c.group === 'n');
  assert.deepEqual(g.map(c => c.mat).sort(), [0, 1, 2, 3, 4, 5]); assert.ok(g.every(c => /^gnd:\d$/.test(c.kind) && c.name));
  assert.equal(g.find(c => c.mat === 0).name, 'Cỏ');
  m.theme = 'snow'; assert.equal(ME.catalog(m).find(c => c.kind === 'gnd:0').name, 'Tuyết', 'vùng tuyết: nền chính là tuyết, không lẫn cỏ');
  m.theme = 'lava'; assert.equal(ME.catalog(m).find(c => c.kind === 'gnd:3').name, 'Dung nham');
  assert.ok(ME.template('gnd:2').gnd, 'cầm được nền như một vật'); assert.equal(ME.template('gnd:9'), null);
  cleanup();
});
test('cọ nền: tô đè nền cũ, nước chặn đường, tô lại thì đi được; cả nét là một bước hoàn tác', () => {
  fresh(); const m = load(mk().id), n0 = ME.ops('mg').length;
  let r = ME.paintGround(m, [[10, 10], [11, 10]], 3); assert.equal(r.changed, 2);
  assert.equal(m.ground[10][10], 3); assert.equal(m.tiles[10][10], 3, 'nước chặn đường'); assert.equal(Map.isWalkable(11, 10), false);
  r = ME.paintGround(m, [[12, 10]], 3, { join: true }); assert.equal(ME.ops('mg').length, n0 + 1, 'nét kéo liền gộp một bước');
  assert.equal(ME.paintGround(m, [[12, 10]], 3, { join: true }).changed, 0, 'tô trùng nền cũ: không đổi');
  ME.paintGround(m, [[10, 10]], 2); assert.equal(m.ground[10][10], 2); assert.equal(m.tiles[10][10], 0, 'đá lát đè nước: đi được');
  ME.paintGround(m, [[13, 10]], 4); assert.equal(m.tiles[10][13], 4, 'ván gỗ');
  ME.paintGround(m, [[14, 10]], 5); assert.equal(m.tiles[10][14], 3, 'bỏ trống: không đi được');
  ME.undo(m); ME.undo(m); ME.undo(m); assert.equal(m.ground[10][10], 3); assert.equal(m.ground[10][13], 0);
  ME.undo(m); assert.equal(m.ground[10][10], 0); assert.equal(m.ground[10][12], 0); assert.equal(m.tiles[10][11], 0, 'hoàn tác cả nét');
  assert.equal(ME.paintGround(m, [[-1, 3], [40, 3]], 1).changed, 0, 'ngoài bản đồ: bỏ qua');
  cleanup();
});
test('nền đã tô được lưu, nạp lại vẫn còn và theo đúng chỗ khi đổi cỡ bản đồ', () => {
  fresh(); const m = load(mk().id);
  ME.paintGround(m, [[10, 10], [11, 11]], 2);
  const saved = ME.exportJSON(); fresh(); assert.ok(ME.importJSON(saved).ok);
  ME.applyMeta('mg'); load('mg'); assert.equal(m.ground[10][10], 2); assert.equal(m.ground[11][11], 2); assert.equal(m.ground[12][12], 0);
  ME.resize(m, 50, 50, 'duoi'); assert.equal(m.ground[20][20], 2, 'dời theo bản đồ (thêm 10 ô phía trên)'); assert.equal(m.ground[21][21], 2);
  ME.paintGround(m, [[2, 2]], 1); assert.equal(m.ground[2][2], 1, 'tô vào phần mới nới');
  ME.applyMeta('mg'); assert.equal(m.ground[2][2], 1); assert.equal(m.ground[20][20], 2);
  cleanup();
});
test('bản đồ chưa có lớp nền (nền sinh theo ô): tô vẫn được', () => {
  fresh(); const m = load(mk('mg2', 30, 30, { noGround: true }).id); m.tiles[3][3] = 3;
  assert.equal(m.ground, undefined); ME.paintGround(m, [[8, 8]], 3);
  assert.ok(m.ground, 'dựng lớp nền'); assert.equal(m.ground[8][8], 3); assert.equal(m.ground[9][9], 0); assert.equal(m.ground[3][3], 0, 'núi đá giữ nền cỏ, vẫn chặn');
  assert.equal(m.tiles[3][3], 3);
  ME.undo(m); assert.equal(m.tiles[8][8], 0);
  cleanup();
});
test('chép vùng nền rồi dán: nền mới đè thay nền cũ, một bước hoàn tác', () => {
  fresh(); const m = load(mk().id);
  ME.paintGround(m, [[10, 10], [11, 10], [10, 11]], 1); ME.paintGround(m, [[11, 11]], 3);
  const clip = ME.copyGround(m, 11, 11, 10, 10);   // kéo ngược chiều vẫn được
  assert.deepEqual([clip.w, clip.h], [2, 2]); assert.deepEqual(clip.mats, [1, 1, 1, 3]);
  ME.paintGround(m, [[20, 20], [21, 21]], 2); const n0 = ME.ops('mg').length;
  const r = ME.pasteGround(m, clip, 20, 20); assert.equal(r.changed, 4);
  assert.deepEqual([m.ground[20][20], m.ground[20][21], m.ground[21][20], m.ground[21][21]], [1, 1, 1, 3], 'đè lên đá lát cũ');
  assert.equal(m.tiles[21][21], 3); assert.equal(ME.ops('mg').length, n0 + 1);
  ME.pasteGround(m, clip, 39, 39); assert.equal(m.ground[39][39], 1, 'dán sát mép: phần lọt ra ngoài bỏ qua');
  ME.undo(m); ME.undo(m); assert.equal(m.ground[20][20], 2); assert.equal(m.ground[21][21], 2);
  assert.equal(ME.copyGround(m, 0, 0, 500, 500).w, 40, 'trong bản đồ'); const big = mk('mg2', 150, 150); assert.equal(ME.copyGround(big, 0, 0, 149, 149).w, ME.CLIP_MAX, 'vùng chép có giới hạn');
  cleanup();
});
test('chép vùng nền theo khung trên màn hình (ô bất kỳ): dán chỉ đè đúng các ô đã chép, chỗ khác giữ nền cũ', () => {
  fresh(); const m = load(mk().id); ME.paintGround(m, [[10, 10]], 3); ME.paintGround(m, [[11, 9]], 2);
  const clip = ME.copyGroundCells(m, [[10, 10], [11, 9], [-3, 4]]); assert.deepEqual([clip.w, clip.h], [2, 2]); assert.deepEqual(clip.mats, [-1, 2, 3, -1]);
  ME.paintGround(m, [[30, 30], [31, 30], [30, 31], [31, 31]], 1); ME.pasteGround(m, clip, 30, 30);
  assert.deepEqual([m.ground[30][30], m.ground[30][31], m.ground[31][30], m.ground[31][31]], [1, 2, 3, 1]);
  assert.equal(ME.copyGroundCells(m, [[-1, -1]]), null);
  cleanup();
});
test('nhập file có lệnh nền hỏng: từ chối', () => {
  fresh(); mk();
  assert.equal(ME.importJSON(JSON.stringify({ mg: [{ t: 'gnd', c: [1, 2, 9] }] })).ok, false, 'loại nền không có');
  assert.equal(ME.importJSON(JSON.stringify({ mg: [{ t: 'gnd', c: [1, 2] }] })).ok, false, 'thiếu số');
  assert.equal(ME.importJSON(JSON.stringify({ mg: [{ t: 'gnd', c: [1, 2, 3] }] })).ok, true);
  cleanup();
});
test('tâm bản đồ: hình thoi lấy tâm hình học; không phải hình thoi thì tự tìm tâm vùng đi được', () => {
  const sq = mk('mg', 41, 41), c = ME.center(sq); assert.deepEqual([c.x, c.y, c.kind], [20, 20, 'thoi']);
  const ev = mk('mg2', 40, 40); assert.deepEqual([ME.center(ev).x, ME.center(ev).y], [19.5, 19.5], 'cạnh chẵn: tâm nằm giữa bốn ô');
  const r = mk('mg', 60, 20); let k = ME.center(r); assert.equal(k.kind, 'tudong'); assert.deepEqual([k.x, k.y], [30, 10]);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 30; x++) r.ground[y][x] = 5;   // nửa trái bỏ trống: tâm dời về nửa còn lại
  k = ME.center(r); assert.ok(k.x >= 42 && k.x <= 47, 'tâm vùng còn lại ' + k.x); assert.equal(k.y, 10);
  for (let y = 8; y <= 12; y++) for (let x = 43; x <= 47; x++) { r.ground[y][x] = 3; r.tiles[y][x] = 3; }   // giữa là hồ: tâm ra bờ gần nhất
  k = ME.center(r); assert.notEqual(r.tiles[k.y][k.x], 3); assert.ok(Math.abs(k.x - 45) <= 3 && Math.abs(k.y - 10) <= 3, 'sát hồ ' + k.x + ',' + k.y);
  cleanup();
});
