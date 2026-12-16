// Chỉnh sửa bản đồ: đổi cỡ hàng loạt tài nguyên có sẵn — tất cả, một loại, một cụm (nhiều vật đã chọn), một vật; một bước hoàn tác.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const ME = G.MapEdit, Map = G.Map, D = G.Data;
const fresh = () => ME.reset({ storage: null });
function mk() {
  const w = 60, h = 60, m = { id: 'ms', name: 'Cỡ', w, h, tiles: Array.from({ length: h }, () => Array(w).fill(0)), ground: Array.from({ length: h }, () => Array(w).fill(0)), outer: 0, theme: 'grass',
    spawn: { x: 30, y: 30 }, npcs: [{ id: 'n1', x: 43, y: 45 }], portals: [], monsterSpawns: [],
    props: [{ k: 'dq_bui_tre', x: 10, y: 10, fp: 1 }, { k: 'dq_bui_tre', x: 20, y: 10, fp: 1 }, { k: 'dq_bui_tre', x: 11, y: 10, fp: 1 }, { k: 'dq_cay_da', x: 30, y: 20, fp: 2 }, { k: 'dq_cay_da', x: 40, y: 40, fp: 2 }] };
  m.scenery = m.props.map(Map.propScenery); D.Maps.ms = m; Map.current = m; ME.apply(m); return m;
}
const sOf = (m, k) => m.scenery.filter(o => o.kind === k).map(o => o.s || 1);

test('đổi cỡ một loại: mọi vật loại đó, loại khác giữ nguyên, một bước hoàn tác', () => {
  fresh(); const m = mk(), n0 = ME.ops('ms').length;
  const r = ME.scaleKinds(m, ['dq_cay_da'], 1.5, { overlap: true }); assert.equal(r.scaled, 2);
  assert.deepEqual(sOf(m, 'dq_cay_da'), [1.5, 1.5]); assert.deepEqual(sOf(m, 'dq_bui_tre'), [1, 1, 1]); assert.equal(ME.ops('ms').length, n0 + 1);
  ME.undo(m); assert.deepEqual(sOf(m, 'dq_cay_da'), [1, 1]);
});
test('đổi cỡ tất cả; vật sát nhau: mặc định bỏ qua chỗ bị chồng, cho phép chồng thì đổi hết; không bao giờ đè NPC', () => {
  fresh(); let m = mk();
  let r = ME.scaleAll(m, 3); assert.ok(r.skipped >= 2, 'hai bụi tre sát nhau và cây cạnh NPC bị bỏ qua: ' + JSON.stringify(r)); assert.equal(r.scaled + r.skipped, 5);
  fresh(); m = mk(); r = ME.scaleAll(m, 3, { overlap: true }); assert.equal(r.skipped, 1, 'cây cạnh NPC vẫn bỏ qua'); assert.equal(r.scaled, 4);
  assert.equal(m.scenery.find(o => o.x === 40 && o.y === 40).s || 1, 1);
});
test('đổi cỡ một cụm (các vật đã chọn) và một vật chỉ định; cỡ ngoài giới hạn bị kẹp', () => {
  fresh(); const m = mk(), ids = m.scenery.filter(o => o.kind === 'dq_bui_tre' && o.x <= 11).map(o => o.eid);
  assert.equal(ME.scaleMany(m, ids, 9, { overlap: true }).scaled, 2); assert.deepEqual(sOf(m, 'dq_bui_tre').sort(), [1, ME.SMAX, ME.SMAX]);
  const one = m.scenery.find(o => o.x === 20); assert.equal(ME.scaleMany(m, [one.eid], 0.5).scaled, 1); assert.equal(m.scenery.find(o => o.x === 20).s, 0.5);
  assert.equal(ME.scaleMany(m, [one.eid], 0.5).scaled, 0, 'đã đúng cỡ: không thêm bước'); assert.equal(ME.scaleMany(m, ['khong_co'], 2).scaled, 0);
});
test('đổi cỡ hàng loạt lưu gọn, nạp lại vẫn đúng; file nhập có lệnh cỡ hàng loạt hỏng bị từ chối', () => {
  fresh(); const m = mk(); ME.scaleAll(m, 2, { overlap: true });
  const last = ME.ops('ms').slice(-1)[0]; assert.equal(last.t, 'scales'); assert.equal(last.s, 2);
  m._edBase = null; m.scenery = m.props.map(Map.propScenery); ME.apply(m); assert.equal(sOf(m, 'dq_cay_da')[0], 2);
  assert.equal(ME.importJSON(JSON.stringify({ ms: [{ t: 'scales', ids: 'x', s: 2 }] })).ok, false);
  assert.equal(ME.importJSON(JSON.stringify({ ms: [{ t: 'scales', ids: ['a'], s: 'to' }] })).ok, false);
  delete D.Maps.ms;
});
