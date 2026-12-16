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
test('mapedit: patterns — outline: the shape lies the chosen number of tiles from the centre, spacing is empty tiles between copies, corners always get one', () => {
  const key = a => a.map(p => p.dx + ',' + p.dy).sort(), uniq = a => new Set(key(a)).size === a.length;
  // vuông cách tâm 2 ô, sát nhau → đúng 16 ô của vành vuông 5×5
  const sq = ME.pattern({ shape: 'vuong', r: 2, gap: 0 }), ring = [];
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.max(Math.abs(x), Math.abs(y)) === 2) ring.push(x + ',' + y);
  assert.deepEqual(key(sq), ring.sort());
  // cách tâm 4 ô, mỗi vật cách nhau 1 ô trống → các ô chẵn trên vành ±4, có đủ 4 góc
  const sq2 = ME.pattern({ shape: 'vuong', r: 4, gap: 1 }); assert.equal(sq2.length, 16);
  assert.ok(sq2.every(p => p.dx % 2 === 0 && p.dy % 2 === 0 && Math.max(Math.abs(p.dx), Math.abs(p.dy)) === 4));
  for (const c of ['4,4', '-4,4', '4,-4', '-4,-4']) assert.ok(key(sq2).includes(c), 'góc ' + c);
  // chữ nhật: cách tâm 6 ô theo chiều dài, 3 ô theo chiều rộng
  const re = ME.pattern({ shape: 'chunhat', r: 6, r2: 3, gap: 0 }); assert.equal(re.length, 2 * 13 + 2 * 5);
  assert.ok(re.every(p => Math.abs(p.dx) === 6 || Math.abs(p.dy) === 3) && re.every(p => Math.abs(p.dx) <= 6 && Math.abs(p.dy) <= 3));
  // tròn: mọi vật nằm trên đường tròn bán kính đã chọn; giãn cách lớn → ít vật hơn, đường tròn vẫn cùng cỡ
  const c0 = ME.pattern({ shape: 'tron', r: 5, gap: 0 }), c2 = ME.pattern({ shape: 'tron', r: 5, gap: 2 });
  for (const c of [c0, c2]) { assert.ok(uniq(c)); assert.ok(c.every(p => Math.abs(Math.hypot(p.dx, p.dy) - 5) < 0.75)); }
  assert.ok(c0.length >= 28 && c0.length <= 34, 'chu vi ~31 ô: ' + c0.length); assert.ok(c2.length * 2 < c0.length);
  // tam giác, đa giác: có đủ các đỉnh, nằm trong bán kính đã chọn
  for (const [shape, extra, k] of [['tamgiac', {}, 3], ['dagiac', { sides: 6 }, 6]]) {
    const t = ME.pattern(Object.assign({ shape, r: 6, gap: 0 }, extra)); assert.ok(uniq(t)); assert.ok(t.every(p => Math.hypot(p.dx, p.dy) <= 6.75));
    for (let j = 0; j < k; j++) { const a = -3 * Math.PI / 4 + 2 * Math.PI * j / k, v = Math.round(6 * Math.cos(a)) + ',' + Math.round(6 * Math.sin(a)); assert.ok(key(t).includes(v), shape + ' đỉnh ' + v); }
  }
  // vật to 2×2 sát nhau: không chồng ô
  const h = ME.pattern({ shape: 'vuong', r: 4, gap: 0, size: 2 }), cells = new Set();
  for (const p of h) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = (p.dx + i) + ',' + (p.dy + j); assert.ok(!cells.has(c), 'chồng ô ' + c); cells.add(c); }
});
test('mapedit: patterns — solid block: the chosen number of copies in every direction from the centre; spacing (empty tiles) spreads them without changing the count', () => {
  const key = a => a.map(p => p.dx + ',' + p.dy).sort();
  const full = n => { const o = []; for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (x || y) o.push(x + ',' + y); return o.sort(); };
  assert.deepEqual(key(ME.pattern({ shape: 'vuong', k: 2, gap: 0, fill: true })), full(2), 'mỗi hướng 2 vật, sát nhau: kín 5×5');
  const sp = ME.pattern({ shape: 'vuong', k: 2, gap: 1, fill: true }); assert.equal(sp.length, 24, 'giãn cách không đổi số vật');
  assert.ok(sp.every(p => p.dx % 2 === 0 && p.dy % 2 === 0 && Math.max(Math.abs(p.dx), Math.abs(p.dy)) <= 4));
  // hình tròn đặc chọn theo bán kính (ô): cỡ khối cố định, khoảng cách quyết định có bao nhiêu vật bên trong
  const d0 = ME.pattern({ shape: 'tron', r: 6, gap: 0, fill: true }), d1 = ME.pattern({ shape: 'tron', r: 6, gap: 1, fill: true }), d2 = ME.pattern({ shape: 'tron', r: 6, gap: 2, fill: true });
  assert.equal(d0.length, 136, 'bán kính 6, sát nhau: kín đĩa tròn');
  for (const d of [d0, d1, d2]) { assert.ok(d.every(p => Math.hypot(p.dx, p.dy) <= 6.5), 'không lấn ra ngoài bán kính'); assert.ok(key(d).includes('6,0') || key(d).includes('5,0') || key(d).includes('4,0'), 'chạm gần mép'); }
  assert.ok(d0.length > d1.length && d1.length > d2.length, 'khoảng cách lớn → ít vật hơn, cùng bán kính');
  assert.ok(key(d1).every(k => k.split(',').every(v => +v % 2 === 0)), 'cách 1 ô: các vật nằm trên ô chẵn');
  const re = ME.pattern({ shape: 'chunhat', k: 3, k2: 1, gap: 0, fill: true }); assert.equal(re.length, 7 * 3 - 1);
  for (const [shape, extra] of [['tamgiac', {}], ['dagiac', { sides: 5 }]]) { const t = ME.pattern(Object.assign({ shape, k: 4, gap: 0, fill: true }, extra)); assert.ok(t.length > 12); assert.equal(new Set(key(t)).size, t.length); }
  const h = ME.pattern({ shape: 'vuong', k: 2, gap: 0, size: 2, fill: true }), cells = new Set(); assert.equal(h.length, 24);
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
  assert.ok(cat.every(c => c.group && c.name && Number.isInteger(c.fp) && c.fp >= 0 && (c.src || c.mob || c.gnd)), 'nhóm, tên, nền, ảnh (quái vẽ bằng hình nhân vật, nền vẽ bằng ô mẫu: không có file ảnh)');
  const house = cat.find(c => c.kind === 'm20_nha_tho_gom'); assert.equal(house.group, 'b'); assert.equal(house.fp, G.Places.fpOf('m20_nha_tho_gom'));
  // tài nguyên đang dùng ở bản đồ này được đánh dấu (giữ khí hậu từng vùng)
  const m = mk('tcat'); m.scenery.push({ x: 2, y: 2, kind: 'dq_bui_tre', fp: 1, prop: true });
  const mine = ME.catalog(m); assert.ok(mine.find(c => c.kind === 'dq_bui_tre').here); assert.ok(!mine.find(c => c.kind === 'tl_thong_tuyet').here);
});
test('mapedit: placing a new asset from the catalogue — blocks its tiles, refuses taken spots, undoes, and a drag-stroke is one step', () => {
  fresh(); const m = mk(); ME.apply(m);
  const fp = G.Places.fpOf('m20_nha_tho_gom');
  const r = ME.place(m, 'm20_nha_tho_gom', 14, 20); assert.ok(r.ok, r.reason);
  const o = m.scenery.find(s => s.eid === r.id); assert.equal(o.kind, 'm20_nha_tho_gom'); assert.equal(o.prop, true); assert.equal(o.fp, fp);
  for (const [x, y] of ME.cells(o)) assert.equal(Map.isWalkable(x, y), false, 'nhà mới chặn đúng mặt đế');
  const bush = ME.cells(Object.assign(ME.template('dq_bui_tre'), { x: 0, y: 0 }))[0], hc = ME.cells(o)[0];
  assert.equal(ME.place(m, 'dq_bui_tre', hc[0] - bush[0], hc[1] - bush[1]).ok, false, 'không đè lên mặt đế nhà');
  assert.equal(ME.place(m, 'khong_co', 3, 3).ok, false, 'loại không có');
  ME.undo(m); assert.ok(!m.scenery.some(s => s.kind === 'm20_nha_tho_gom')); assert.equal(Map.isWalkable(14, 20), true);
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
test('mapedit: patterns — a circle outline is symmetric (8-fold when touching), unbroken and thin', () => {
  for (const r of [2, 3, 4, 5, 7, 10, 15]) {
    const P = ME.pattern({ shape: 'tron', r, gap: 0 }), S = new Set(P.map(p => p.dx + ',' + p.dy)), has = (x, y) => S.has(x + ',' + y);
    for (const p of P) for (const [x, y] of [[-p.dx, p.dy], [p.dx, -p.dy], [p.dy, p.dx]]) assert.ok(has(x, y), `r${r}: thiếu ${x},${y} đối xứng với ${p.dx},${p.dy}`);
    for (const p of P) { let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && has(p.dx + a, p.dy + b)) n++; assert.ok(n >= 2 && n <= 3, `r${r}: ${p.dx},${p.dy} có ${n} hàng xóm (đứt hoặc dày)`); }
    assert.ok(P.every(p => Math.abs(Math.hypot(p.dx, p.dy) - r) < 0.75), 'r' + r + ' nằm trên đường tròn');
    for (const g of [1, 2]) { const Q = ME.pattern({ shape: 'tron', r, gap: g }), T = new Set(Q.map(p => p.dx + ',' + p.dy)); assert.ok(Q.length >= 4);
      for (const p of Q) for (const [x, y] of [[-p.dx, p.dy], [p.dx, -p.dy]]) assert.ok(T.has(x + ',' + y), `r${r} g${g}: lệch, thiếu ${x},${y}`); }
  }
});
