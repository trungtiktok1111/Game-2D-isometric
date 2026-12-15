// Chỉnh sửa bản đồ trong game (chế độ DEV): xóa / di chuyển / sao chép vật thể theo hàng hoặc theo hình, kiểm tra chỗ đặt, hoàn tác, lưu, xuất file.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const ME = G.MapEdit, Map = G.Map;
// bản đồ nhỏ dựng tay: một nhà 2×2 chặn đường, một bụi tre 1 ô (không chặn), một cây rừng kiểu cũ (chặn 1 ô), một NPC, một cổng
function mk(id = 'tmap') {
  const w = 30, h = 30, tiles = Array.from({ length: h }, () => Array(w).fill(0));
  for (let j = 5; j < 7; j++) for (let i = 5; i < 7; i++) tiles[j][i] = 3;   // nhà 2×2 ở (5,5)
  tiles[20][20] = 3;   // cây kiểu cũ
  tiles[0][0] = 3;     // đá viền tự nhiên, không có vật
  const m = { id, w, h, tiles, npcs: [{ id: 'npc1', x: 15, y: 15 }], portals: [{ x: 25, y: 25, to: 'x' }],
    scenery: [{ x: 5, y: 5, kind: 'nha', fp: 2, prop: true }, { x: 10, y: 10, kind: 'tre', fp: 0, prop: true }, { x: 20, y: 20, kind: 'tree' }, { x: 12, y: 3, kind: 'vet', prop: true, ground: true }] };
  Map.current = m; return m;
}
const fresh = () => { ME.reset({ storage: null }); };
const find = (m, kind) => m.scenery.filter(o => o.kind === kind);

test('mapedit: every object gets a stable id from its kind and original tile', () => {
  fresh(); const m = mk(); ME.apply(m);
  assert.deepEqual(m.scenery.map(o => o.eid), ['nha@5,5', 'tre@10,10', 'tree@20,20', 'vet@12,3']);
});
test('mapedit: footprint — a house covers fp×fp tiles and blocks them, a bush covers one tile and does not block', () => {
  assert.deepEqual(ME.cells({ x: 5, y: 5, fp: 2, prop: true }), [[5, 5], [6, 5], [5, 6], [6, 6]]);
  assert.equal(ME.blocks({ fp: 2, prop: true }), true); assert.equal(ME.blocks({ fp: 0, prop: true }), false);
  assert.equal(ME.blocks({ kind: 'tree' }), true); assert.equal(ME.blocks({ kind: 'bamboo', decorative: true }), false);
  assert.equal(ME.cells({ x: 9, y: 9, kind: 'pavilion' }).length, 9);
});
test('mapedit: delete removes the object and frees the tiles it blocked; undo brings it back', () => {
  fresh(); const m = mk(); ME.apply(m); assert.equal(Map.isWalkable(5, 5), false);
  assert.equal(ME.del(m, 'nha@5,5').ok, true);
  assert.equal(find(m, 'nha').length, 0); assert.equal(Map.isWalkable(5, 5), true); assert.equal(Map.isWalkable(6, 6), true);
  assert.equal(Map.isWalkable(0, 0), false, 'đá viền tự nhiên vẫn chặn');
  assert.equal(ME.undo(m), true); assert.equal(find(m, 'nha').length, 1); assert.equal(Map.isWalkable(5, 5), false);
});
test('mapedit: move puts the object on the new tile, frees the old tiles and blocks the new ones', () => {
  fresh(); const m = mk(); ME.apply(m);
  assert.equal(ME.move(m, 'nha@5,5', 8, 2).ok, true);
  const h = find(m, 'nha')[0]; assert.deepEqual([h.x, h.y], [8, 2]); assert.equal(h.eid, 'nha@5,5');
  assert.equal(Map.isWalkable(5, 5), true); assert.equal(Map.isWalkable(8, 2), false); assert.equal(Map.isWalkable(9, 3), false);
  assert.equal(ME.move(m, 'nha@5,5', 9, 2).ok, true, 'dời tiếp được, kể cả chồng lên chỗ cũ của chính nó');
});
test('mapedit: placing is allowed on any free tile including roads, never on another object, an NPC, a portal, outside the map or on natural rock', () => {
  fresh(); const m = mk(); ME.apply(m);
  m.tiles[3][3] = 0; assert.equal(ME.canPlace(m, { kind: 'nha', fp: 2, prop: true }, 2, 2).ok, true, 'ô trống / đường');
  const bad = (x, y, why) => assert.equal(ME.canPlace(m, { kind: 'nha', fp: 2, prop: true }, x, y).ok, false, why);
  bad(4, 4, 'đè nhà khác'); bad(9, 9, 'đè bụi tre'); bad(14, 14, 'đè NPC'); bad(24, 24, 'đè cổng'); bad(29, 29, 'ra ngoài bản đồ'); bad(-1, 3, 'ra ngoài bản đồ'); bad(0, 0, 'đá tự nhiên'); bad(19, 19, 'đè cây');
  assert.equal(ME.canPlace(m, { kind: 'tre', fp: 0, prop: true }, 12, 3).ok, true, 'vết nền (ground) không tính là vật');
  assert.equal(ME.move(m, 'tre@10,10', 6, 6).ok, false); assert.equal(find(m, 'tre')[0].x, 10, 'chỗ đặt không hợp lệ thì không dời');
});
test('mapedit: patterns — spacing is the number of empty tiles between copies (0 = touching), rows go one or both ways', () => {
  const k = a => a.map(p => p.dx + ',' + p.dy).join(' ');
  assert.equal(k(ME.pattern({ shape: 'ngang', n: 3, gap: 1 })), '2,-2 4,-4 6,-6');   // ngang trên màn hình = (+1,−1) theo ô
  assert.equal(k(ME.pattern({ shape: 'ngang', n: 3, gap: 0 })), '1,-1 2,-2 3,-3', 'khoảng cách 0: sát nhau');
  assert.equal(k(ME.pattern({ shape: 'doc', n: 2, gap: 2 })), '3,3 6,6');
  assert.equal(k(ME.pattern({ shape: 'cheo_phai', n: 2, gap: 0 })), '1,0 2,0');
  assert.equal(k(ME.pattern({ shape: 'cheo_trai', n: 2, gap: 0 })), '0,1 0,2');
  assert.equal(k(ME.pattern({ shape: 'ngang', n: 4, gap: 1, both: true })), '2,-2 -2,2 4,-4 -4,4');
  assert.equal(k(ME.pattern({ shape: 'cheo_phai', n: 2, gap: 0, size: 2 })), '2,0 4,0', 'vật 2×2 sát nhau: bước 2 ô');
  assert.equal(k(ME.pattern({ shape: 'cheo_phai', n: 2, gap: 1, size: 3 })), '4,0 8,0');
});
test('mapedit: patterns — outline shapes are centred on the object, have the asked count and keep neighbours about `gap` apart', () => {
  for (const [shape, extra] of [['tron'], ['vuong'], ['tamgiac'], ['chunhat', { ratio: 2 }], ['dagiac', { sides: 6 }]]) {
    const pts = ME.pattern(Object.assign({ shape, n: 12, gap: 2 }, extra));
    assert.equal(pts.length, 12, shape);
    assert.ok(pts.every(p => Number.isInteger(p.dx) && Number.isInteger(p.dy) && (p.dx || p.dy)), shape + ' ô nguyên, không trùng tâm');
    assert.equal(new Set(pts.map(p => p.dx + ',' + p.dy)).size, 12, shape + ' không trùng nhau');
    const cx = pts.reduce((a, p) => a + p.dx, 0) / 12, cy = pts.reduce((a, p) => a + p.dy, 0) / 12;
    assert.ok(Math.hypot(cx, cy) < 1.6, shape + ' tâm ở vật gốc');
  }
  const r = ME.pattern({ shape: 'tron', n: 8, gap: 3 }).map(p => Math.hypot(p.dx, p.dy)); assert.ok(Math.max(...r) - Math.min(...r) < 1.5, 'tròn: cách tâm đều');
  const big = ME.pattern({ shape: 'tron', n: 8, gap: 7 }).map(p => Math.hypot(p.dx, p.dy)); assert.ok(Math.min(...big) > Math.max(...r), 'giãn cách lớn → hình to hơn');
});
test('mapedit: patterns — a solid block has a fixed size; spacing decides how many fit, 0 packs it tight with no holes', () => {
  const key = a => a.map(p => p.dx + ',' + p.dy).sort();
  // hình vuông bán kính 2, khoảng cách 0 → kín 5×5 quanh vật gốc (24 bản sao)
  const tight = ME.pattern({ shape: 'vuong', r: 2, gap: 0, fill: true }), all = [];
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x || y) all.push(x + ',' + y);
  assert.deepEqual(key(tight), all.sort());
  // cùng cỡ 4, khoảng cách 1 → cách nhau 1 ô trống: toàn ô chẵn trong ±4, viền trùng chế độ Viền 16 vật
  const sp = ME.pattern({ shape: 'vuong', r: 4, gap: 1, fill: true });
  assert.equal(sp.length, 24); assert.ok(sp.every(p => p.dx % 2 === 0 && p.dy % 2 === 0 && Math.max(Math.abs(p.dx), Math.abs(p.dy)) <= 4));
  assert.ok(key(ME.pattern({ shape: 'vuong', n: 16, gap: 1 })).every(k => key(sp).includes(k)), 'giữ viền');
  for (const [shape, extra, R] of [['tron', {}, 6], ['tamgiac', {}, 6], ['chunhat', { ratio: 2 }, Math.hypot(12, 6)], ['dagiac', { sides: 6 }, 6]]) {
    const f = ME.pattern(Object.assign({ shape, r: 6, gap: 0, fill: true }, extra)), sparse = ME.pattern(Object.assign({ shape, r: 6, gap: 2, fill: true }, extra));
    assert.equal(new Set(key(f)).size, f.length, shape + ' không trùng');
    assert.ok(f.concat(sparse).every(p => Math.hypot(p.dx, p.dy) <= R + 0.75), shape + ' không lấn ra ngoài');
    assert.ok(sparse.length * 3 < f.length, shape + ' giãn cách lớn → ít vật hơn, cùng cỡ khối');
  }
  const disc = new Set(key(ME.pattern({ shape: 'tron', r: 6, gap: 0, fill: true })));
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if ((x || y) && Math.hypot(x, y) <= 5) assert.ok(disc.has(x + ',' + y), 'tròn đặc thủng ở ' + x + ',' + y);
  // vật to 2×2: khối đặc sát nhau không chồng ô
  const h = ME.pattern({ shape: 'vuong', r: 4, gap: 0, size: 2, fill: true }), cells = new Set(); assert.ok(h.length >= 15);
  for (const p of h.concat([{ dx: 0, dy: 0 }])) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = (p.dx + i) + ',' + (p.dy + j); assert.ok(!cells.has(c), 'chồng ô ' + c); cells.add(c); }
});
test('mapedit: copy places valid copies as one undoable step and skips spots that are taken', () => {
  fresh(); const m = mk(); ME.apply(m);
  const r = ME.copy(m, 'tre@10,10', { shape: 'cheo_phai', n: 3, gap: 1 });
  assert.equal(r.placed, 3); assert.equal(find(m, 'tre').length, 4);
  assert.deepEqual(find(m, 'tre').slice(1).map(o => o.x), [12, 14, 16]);
  const r2 = ME.copy(m, 'tre@10,10', { shape: 'doc', n: 6, gap: 0 });   // (15,15) là NPC: bỏ qua
  assert.equal(r2.placed, 5); assert.equal(r2.skipped, 1);
  assert.equal(ME.undo(m), true); assert.equal(find(m, 'tre').length, 4, 'hoàn tác cả lượt sao chép một lần');
  const h = ME.copy(m, 'nha@5,5', { shape: 'ngang', n: 1, gap: 2 }); assert.equal(h.placed, 1); assert.equal(Map.isWalkable(9, 1), false, 'nhà sao chép cũng chặn đường');
  const ids = m.scenery.map(o => o.eid); assert.equal(new Set(ids).size, ids.length, 'mỗi bản sao một id riêng');
});
test('mapedit: edits are saved per map, survive a reload of the map, and can be exported and reset', () => {
  const mem = {}, storage = { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
  ME.reset({ storage }); let m = mk('tmap2'); ME.apply(m);
  ME.del(m, 'tree@20,20'); ME.move(m, 'tre@10,10', 11, 11);
  ME.reset({ storage }); m = mk('tmap2'); ME.apply(m);   // tải lại trang: dựng lại bản đồ gốc rồi áp lớp chỉnh sửa đã lưu
  assert.equal(find(m, 'tree').length, 0); assert.deepEqual([find(m, 'tre')[0].x, find(m, 'tre')[0].y], [11, 11]);
  const out = JSON.parse(ME.exportJSON()); assert.equal(out.tmap2.length, 2);
  ME.resetMap(m); assert.equal(find(m, 'tree').length, 1); assert.equal(ME.ops('tmap2').length, 0);
});
test('mapedit: edits baked into the game file apply for everyone; local edits continue from them', () => {
  ME.reset({ storage: null }); G.Data.MapEdits.tmap3 = [{ t: 'del', id: 'tree@20,20' }];
  let m = mk('tmap3'); ME.apply(m); assert.equal(find(m, 'tree').length, 0);
  ME.move(m, 'tre@10,10', 11, 11); assert.equal(ME.ops('tmap3').length, 2);
  delete G.Data.MapEdits.tmap3;
});
test('mapedit: edits that point at an object that no longer exists are ignored', () => {
  ME.reset({ storage: null }); G.Data.MapEdits.tmap4 = [{ t: 'del', id: 'gone@1,1' }, { t: 'mov', id: 'tre@10,10', x: 11, y: 11 }];
  const m = mk('tmap4'); ME.apply(m); assert.equal(m.scenery.length, 4); assert.equal(find(m, 'tre')[0].x, 11);
  delete G.Data.MapEdits.tmap4;
});
test('mapedit: every kind of object can be edited — ground patches too; they may lie under other objects but not on rock or water', () => {
  fresh(); const m = mk(); ME.apply(m);
  assert.equal(ME.move(m, 'vet@12,3', 10, 10).ok, true, 'vết nền nằm dưới bụi tre được');
  assert.equal(ME.move(m, 'vet@12,3', 0, 0).ok, false, 'không đè lên đá tự nhiên');
  assert.equal(ME.copy(m, 'vet@12,3', { shape: 'ngang', n: 2, gap: 0 }).placed, 2);
  assert.equal(ME.del(m, 'vet@12,3').ok, true);
  for (const id of ['nha@5,5', 'tree@20,20']) assert.equal(ME.copy(m, id, { shape: 'cheo_phai', n: 1, gap: 1 }).placed, 1, id);
});
test('mapedit: the asset catalogue lists every packed sprite and the old scenery kinds, grouped, with a footprint', () => {
  const cat = ME.catalog(), kinds = new Set(cat.map(c => c.kind));
  for (const k of Object.keys(G.Data.Props)) assert.ok(kinds.has(k), 'thiếu ' + k);
  for (const k of ['tree', 'rock', 'pine', 'bamboo', 'pavilion', 'shop']) assert.ok(kinds.has(k), 'thiếu cảnh cũ ' + k);
  assert.ok(cat.every(c => c.group && c.name && Number.isInteger(c.fp) && c.fp >= 0 && c.src), 'nhóm, tên, nền, ảnh');
  const house = cat.find(c => c.kind === 'dq_nha_tranh'); assert.equal(house.group, 'b'); assert.equal(house.fp, G.Places.fpOf('dq_nha_tranh'));
  // tài nguyên đang dùng ở bản đồ này được đánh dấu (giữ khí hậu từng vùng)
  const m = mk('tcat'); m.scenery.push({ x: 2, y: 2, kind: 'dq_bui_tre', fp: 1, prop: true });
  const mine = ME.catalog(m); assert.ok(mine.find(c => c.kind === 'dq_bui_tre').here); assert.ok(!mine.find(c => c.kind === 'tl_thong_tuyet').here);
});
test('mapedit: placing a new asset from the catalogue — blocks its tiles, refuses taken spots, undoes, and a drag-stroke is one step', () => {
  fresh(); const m = mk(); ME.apply(m);
  const fp = G.Places.fpOf('dq_nha_tranh');
  const r = ME.place(m, 'dq_nha_tranh', 14, 20); assert.ok(r.ok, r.reason);
  const o = m.scenery.find(s => s.eid === r.id); assert.equal(o.kind, 'dq_nha_tranh'); assert.equal(o.prop, true); assert.equal(o.fp, fp);
  assert.equal(Map.isWalkable(14 + fp - 1, 20 + fp - 1), false, 'nhà mới chặn đường');
  assert.equal(ME.place(m, 'dq_bui_tre', 14, 20).ok, false, 'không đè lên nhà');
  assert.equal(ME.place(m, 'khong_co', 3, 3).ok, false, 'loại không có');
  ME.undo(m); assert.ok(!m.scenery.some(s => s.kind === 'dq_nha_tranh')); assert.equal(Map.isWalkable(14, 20), true);
  const n0 = ME.ops(m.id).length;
  ME.place(m, 'dq_bui_ma_non', 2, 25); ME.place(m, 'dq_bui_ma_non', 3, 25, { join: true }); ME.place(m, 'dq_bui_ma_non', 4, 25, { join: true });
  assert.equal(ME.ops(m.id).length, n0 + 1, 'một nét kéo = một bước'); assert.equal(m.scenery.filter(s => s.kind === 'dq_bui_ma_non').length, 3);
  ME.undo(m); assert.equal(m.scenery.filter(s => s.kind === 'dq_bui_ma_non').length, 0);
  const t = ME.place(m, 'tree', 8, 25); assert.ok(t.ok); assert.equal(Map.isWalkable(8, 25), false, 'cây kiểu cũ chặn 1 ô');
});
test('mapedit: flip turns an object to face the other way and can be undone', () => {
  fresh(); const m = mk(); ME.apply(m);
  ME.flip(m, 'nha@5,5'); assert.equal(m.scenery.find(s => s.eid === 'nha@5,5').flip, true);
  ME.flip(m, 'nha@5,5'); assert.equal(m.scenery.find(s => s.eid === 'nha@5,5').flip, false);
  ME.undo(m); assert.equal(m.scenery.find(s => s.eid === 'nha@5,5').flip, true);
  const r = ME.place(m, 'dq_bui_tre', 3, 3, { flip: true }); assert.equal(m.scenery.find(s => s.eid === r.id).flip, true);
});
test('mapedit: patterns — a row can be repeated as several rows in another direction with its own spacing (grids of rows)', () => {
  const key = a => a.map(p => p.dx + ',' + p.dy).sort().join(' ');
  // 2 bản sao trên hàng ngang (sát nhau) + 3 hàng xếp xuống dưới, mỗi hàng cách 1 ô trống
  assert.equal(key(ME.pattern({ shape: 'ngang', n: 2, gap: 0, rows: 3, rowDir: '+doc', rowGap: 1 })), ['1,-1', '2,-2', '2,2', '3,1', '4,0', '4,4', '5,3', '6,2'].sort().join(' '));
  // xếp các hàng lên trên (hướng ngược)
  assert.equal(key(ME.pattern({ shape: 'ngang', n: 1, gap: 0, rows: 2, rowDir: '-doc', rowGap: 0 })), ['1,-1', '-1,-1', '0,-2'].sort().join(' '));
  // hàng chéo + các hàng theo chéo kia; vật 2×2 dùng bước 2 ô
  assert.equal(key(ME.pattern({ shape: 'cheo_phai', n: 1, gap: 0, size: 2, rows: 2, rowDir: '+cheo_trai', rowGap: 0 })), ['2,0', '0,2', '2,2'].sort().join(' '));
  // hai phía: hàng giữ vật gốc ở giữa, các hàng sau lặp lại cả hàng
  assert.equal(ME.pattern({ shape: 'ngang', n: 4, gap: 1, both: true, rows: 3, rowDir: '+doc', rowGap: 1 }).length, 4 + 2 * 5);
  // 1 hàng = như cũ; không trùng ô
  assert.equal(key(ME.pattern({ shape: 'ngang', n: 3, gap: 1, rows: 1, rowDir: '+doc', rowGap: 5 })), key(ME.pattern({ shape: 'ngang', n: 3, gap: 1 })));
  const big = ME.pattern({ shape: 'doc', n: 9, gap: 0, rows: 10, rowDir: '+ngang', rowGap: 0 }); assert.equal(new Set(big.map(p => p.dx + ',' + p.dy)).size, big.length); assert.equal(big.length, 9 + 9 * 10);
});
test('mapedit: rotation — any whole degree 0–359, repeated turns of one object merge into one undo step, copies keep it', () => {
  fresh(); const m = mk(); ME.apply(m); const n0 = ME.ops(m.id).length, o = () => m.scenery.find(s => s.eid === 'nha@5,5');
  ME.rotate(m, 'nha@5,5', 30); assert.equal(o().rot, 30);
  ME.rotate(m, 'nha@5,5', 31); ME.rotate(m, 'nha@5,5', 395); assert.equal(o().rot, 35, '395° = 35°');
  ME.rotate(m, 'nha@5,5', -1); assert.equal(o().rot, 359);
  assert.equal(ME.ops(m.id).length, n0 + 1, 'xoay liên tục một vật = một bước hoàn tác');
  ME.undo(m); assert.ok(!o().rot);
  ME.rotate(m, 'tre@10,10', 12.6); assert.equal(m.scenery.find(s => s.eid === 'tre@10,10').rot, 13, 'làm tròn từng độ');
  const c = ME.copy(m, 'tre@10,10', { shape: 'cheo_phai', n: 1, gap: 0 }); assert.equal(c.placed, 1); assert.equal(m.scenery.find(s => s.x === 11 && s.y === 10).rot, 13, 'bản sao giữ góc xoay');
  const r = ME.place(m, 'dq_bui_tre', 3, 3, { rot: 90 }); assert.equal(m.scenery.find(s => s.eid === r.id).rot, 90);
  assert.equal(Map.isWalkable(5, 5), false, 'xoay không đổi ô nền chiếm');
});
