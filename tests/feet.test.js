// Mặt đế theo hình: vật chặn đường đúng mặt đế của nó — viền đáy phía trước của hình, đối xứng tâm ra phía sau — thay cho ô vuông fp×fp,
// để người và quái không đi xuyên qua vật mà cũng không mất đất trống quanh vật. Hình vẽ chia dải dọc, mỗi dải xếp lớp theo đáy riêng,
// nên người đứng sát mép trước vật được vẽ đè lên vật, đứng sau thì bị vật che. Đường đáy đo sẵn ở js/data/prop-feet.js (tools/prop_feet.py).
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
// dựng m.scenery từ m.props như trong trình duyệt (environment.js), nhưng chỉ trong tệp này: trả M.load về như cũ và dọn cảnh sau khi xong
const plainLoad = G.Map.load; require('../js/environment.js'); const sceneLoad = G.Map.load; G.Map.load = plainLoad;
const clean = m => { delete m.scenery; delete m.edWalk; delete m._edBase; delete m._edOcc; };
const ME = G.MapEdit, M = G.Map, PL = G.Places, Z = { x: 0, y: 0, w: 0, h: 0 }, HH = 16;
const prop = (kind, x = 20, y = 20, o = {}) => Object.assign({ kind, x, y, fp: Math.max(0, PL.fpOf(kind)), prop: true }, o);
const key = cs => cs.map(c => c.join(',')).sort();
const square = o => { const n = Math.max(1, o.fp), out = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.push([o.x + i, o.y + j]); return out; };
const BIG = ['m20_sap_bat_dia', 'dq_cay_da', 'ht_tuong_u', 'm22_chinh_dien', 'm22_tang_kinh_cac', 'm21_khach_diem', 'm22_trai_duong'];

test('base: every packed sprite has a measured bottom line', () => {
  for (const k of Object.keys(G.Data.Props)) { const f = G.Data.PropFeet[k]; assert.ok(Array.isArray(f) && f.length === 32 && f.some(v => v >= 0), k); }
});
test('base: blocked tiles lie on the ground under the picture — never in front of its bottom edge, never outside it left or right', () => {
  for (const k of BIG) {
    const o = prop(k), b = M.propBox(o, Z), cells = M.baseCells(o); assert.ok(cells.length > 0, k);
    for (const [x, y] of cells) { const c = M.toScreen(x, y, Z); assert.ok(c.x >= b.x - 16 && c.x <= b.x + b.w + 16, k + ': ô ' + x + ',' + y + ' ra ngoài hình'); assert.ok(c.y <= M.bottomAt(o, c.x) + 8, k + ': ô ' + x + ',' + y + ' lấn ra trước đáy'); }   // ô phần lớn trong đáy: tâm ô lệch ra ngoài đáy nhiều nhất nửa ô
  }
});
test('base: big buildings give back the empty ground of their old square, yet still block a solid body', () => {
  for (const k of ['m22_chinh_dien', 'm22_tang_kinh_cac', 'm21_khach_diem', 'm22_trai_duong']) {
    const o = prop(k), n = M.baseCells(o).length, s = square(o).length;
    assert.ok(k === 'm21_khach_diem' ? n <= s * 1.1 : n < s * 0.8, k + ': ' + n + ' ô, ô vuông cũ ' + s);   // khách điếm nền gần vuông, các điện lớn trả lại nhiều đất assert.ok(n >= Math.min(4, s / 2), k + ': vẫn chặn thân nhà (' + n + ')');
  }
  assert.ok(M.baseCells(prop('dq_cay_da')).length >= 2, 'cây đa rễ xòe chặn hơn một ô');
  assert.ok(M.baseCells(prop('ht_tuong_u')).length >= 2, 'tường dài chặn theo chiều dài');
});
test('base: a flipped sprite covers the mirrored tiles', () => {
  const o = prop('m20_sap_bat_dia', 0, 0), f = prop('m20_sap_bat_dia', 0, 0, { flip: true });
  assert.deepEqual(key(M.baseCells(f)), key(M.baseCells(o).map(([x, y]) => [y, x])), 'lật ngang = đổi trục x, y');
});
test('base: the editor footprint is the base when the picture has one, else the old square', () => {
  const o = prop('m22_tang_kinh_cac'); assert.deepEqual(key(ME.cells(o)), key(M.baseCells(o)));
  assert.deepEqual(key(ME.cells({ x: 5, y: 5, fp: 2, prop: true, kind: 'khong_co_hinh' })), key([[5, 5], [6, 5], [5, 6], [6, 6]]), 'không có hình: như cũ');
  const thin = Object.keys(G.Data.Props).map(k => prop(k)).find(o => o.fp > 0 && !M.baseCells(o).length);
  if (thin) assert.deepEqual(key(ME.cells(thin)), key(square(thin)), 'thân mảnh không phủ tâm ô nào: giữ ô vuông ' + thin.kind);
});
test('base: drawing is cut into vertical slices, each sorted by its own bottom: a person in front of the bottom is drawn over it, behind it is covered', () => {
  const o = prop('m22_tang_kinh_cac'), sl = M.propSlices(o), b = M.propBox(o, Z);
  assert.ok(sl.length >= 8, 'nhà lớn chia nhiều dải'); assert.ok(Math.abs(sl[0].x0 - b.x) < 1 && Math.abs(sl[sl.length - 1].x1 - (b.x + b.w)) < 1, 'phủ hết bề rộng');
  for (let i = 1; i < sl.length; i++) assert.ok(Math.abs(sl[i].x0 - sl[i - 1].x1) < 1e-6, 'dải liền nhau');
  const blocked = new Set(key(M.baseCells(o)));
  // người đứng ở ô trống ngay trước mép đáy: vẽ sau dải che chỗ đó; ô ngay sau lưng nhà: vẽ trước
  let front = 0, back = 0;
  for (let j = 10; j < 40; j++) for (let i = 10; i < 40; i++) {
    if (blocked.has(i + ',' + j)) continue; const c = M.toScreen(i, j, Z), s = sl.find(s => c.x >= s.x0 && c.x < s.x1); if (!s) continue;
    const yb = M.bottomAt(o, c.x); if (c.y > yb && c.y - yb < 2 * HH) { front++; assert.ok(i + j > s.depth, 'trước đáy thì vẽ đè lên vật'); }
    if (c.y < yb - 6 * HH && c.y > b.y) { back++; assert.ok(i + j < s.depth, 'sau nhà thì bị nhà che'); }
  }
  assert.ok(front > 3 && back > 3, front + ' / ' + back);
});
test('base: on every map the bases block walking, the old empty squares open, and NPCs, portals, monster camps stay reachable', () => {
  ME.reset({ storage: null }); let opened = 0, blockedN = 0;
  for (const id of Object.keys(G.Data.Maps)) {
    const m = sceneLoad(id); if (!m || !m.scenery) continue; ME.apply(m); M.current = m;
    const on = new Set(), keep = new Set([...(m.npcs || []), ...(m.portals || []), ...(m.monsterSpawns || []), ...(m.spawn ? [m.spawn] : [])].map(p => p.x + ',' + p.y));
    for (const o of m.scenery) if (o.prop && ME.blocks(o)) for (const c of ME.cells(o)) on.add(c.join(','));
    for (const o of m.scenery) if (o.prop && ME.blocks(o)) for (const [x, y] of square(o)) if (x < m.w && y < m.h && !on.has(x + ',' + y) && m.tiles[y][x] === 3 && M.isWalkable(x, y)) opened++;
    let open = 0, n = 0; for (const k of on) { const [x, y] = k.split(',').map(Number); if (x < 0 || y < 0 || x >= m.w || y >= m.h || keep.has(k)) continue; n++; if (M.isWalkable(x, y)) open++; }
    blockedN += n - open; assert.ok(open <= Math.max(3, n * 0.02), id + ': mặt đế phải chặn (mở lại ' + open + '/' + n + ')');
    if (!m.spawn) continue;
    const seen = new Uint8Array(m.w * m.h), q = [[m.spawn.x, m.spawn.y]]; seen[m.spawn.y * m.w + m.spawn.x] = 1;
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= m.w || b >= m.h || seen[b * m.w + a] || !M.isWalkable(a, b)) continue; seen[b * m.w + a] = 1; q.push([a, b]); } }
    const near = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen[(y + dy) * m.w + x + dx]);
    for (const n of m.npcs || []) assert.ok(near(n.x, n.y), id + ': NPC ' + (n.name || n.id) + ' bị vây kín');
    for (const p of m.portals || []) assert.ok(near(p.x, p.y), id + ': cổng sang ' + p.to + ' bị vây kín');
    for (const s of m.monsterSpawns || []) assert.ok(near(s.x, s.y) || m.tiles[s.y][s.x] === 3, id + ': bãi quái ' + s.monster + ' bị vây kín');
  }
  for (const id of Object.keys(G.Data.Maps)) clean(G.Data.Maps[id]);
  assert.ok(opened > 5000, 'đất trống trong ô vuông cũ được mở lại (' + opened + ')'); assert.ok(blockedN > 5000, 'mặt đế vẫn chặn (' + blockedN + ')');
});
test('base: the server judges walking by the same bases, so a player on reopened ground is not pulled back', () => {
  const { load, walkable } = require('../server/gamedata'), SG = load();
  const m = SG.Data.Maps.thanh_do, o = m.props.find(p => p.k === 'm22_tang_kinh_cac'); assert.ok(o, 'có Tàng Kinh Các');
  const base = new Set(key(M.baseCells({ kind: o.k, x: o.x, y: o.y, fp: o.fp, flip: o.flip, s: o.s, prop: true })));
  const freed = square({ x: o.x, y: o.y, fp: o.fp }).find(([x, y]) => !base.has(x + ',' + y)); assert.ok(freed, 'có ô vuông cũ được mở');
  assert.equal(m.tiles[freed[1]][freed[0]], 3, 'bản đồ gốc từng chặn ô này'); assert.equal(walkable(SG, 'thanh_do', freed[0], freed[1]), true, 'máy chủ cho đi');
  const [bx, by] = [...base][0].split(',').map(Number); assert.equal(walkable(SG, 'thanh_do', bx, by), false, 'mặt đế vẫn chặn trên máy chủ');
});
test('base: tall two-storey houses block only their ground diamond, not the ground behind them under the roof', () => {
  for (const k of ['pc_01', 'pc_02', 'm21_khach_diem', 'm22_nha_khach']) {
    const o = prop(k), n = M.baseCells(o).length, s = square(o).length;
    assert.ok(n <= Math.round(s * 1.15) && n >= s * 0.5, k + ': ' + n + ' ô, mặt đáy ~' + s);
  }
});
// phần đáy phải chặn hết: ô nào phần lớn nằm trong đáy thì chặn, ô nào phần lớn nằm ngoài đáy thì không
const inFrac = (o, x, y) => { const sh = M.baseShape(o); if (!sh) return 0; let n = 0, t = 0; const X0 = (x - o.x - (y - o.y)) * 32, Y0 = (x - o.x + y - o.y + 1) * HH;
  for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const u = (a + 0.5) / 6 - 0.5, v = (b + 0.5) / 6 - 0.5, X = X0 + (u - v) * 32, Y = Y0 + (u + v) * HH; t++; const F = sh.front(X), B = sh.back(X); if (X >= sh.xL && X < sh.xR && Y <= F && Y >= B) n++; } return n / t; };
test('base: every tile mostly under the bottom of a house is blocked, none mostly outside it', () => {
  for (const k of ['pc_01', 'pc_02', 'm21_khach_diem', 'm18_den_da', 'm22_chinh_dien']) for (const s of [1, 1.5]) {
    const fp = Math.max(1, Math.round(PL.fpOf(k) * s)), o = prop(k, 0, 0, { fp, s }), got = new Set(M.baseCells(o).map(c => c.join(',')));
    for (let y = -6; y < fp + 8; y++) for (let x = -6; x < fp + 8; x++) { const f = inFrac(o, x, y);
      if (f >= 0.75) assert.ok(got.has(x + ',' + y), k + ' ×' + s + ': ô ' + x + ',' + y + ' nằm ' + Math.round(f * 100) + '% trong đáy mà không chặn');
      if (f < 0.25) assert.ok(!got.has(x + ',' + y), k + ' ×' + s + ': ô ' + x + ',' + y + ' chỉ ' + Math.round(f * 100) + '% trong đáy mà vẫn chặn'); }
  }
});
test('base: a stone lion or stone lantern blocks the tiles under its pedestal (not one tile, not walk-through)', () => {
  for (const k of ['m22_su_tu_da', 'm22_den_da']) { const o = prop(k, 10, 10, { fp: 0 });
    assert.ok(ME.blocks(o), k + ' phải chặn'); const c = ME.cells(o); assert.ok(c.length >= 1, k);
    for (const [x, y] of c) assert.ok(inFrac(o, x, y) >= 0.25 || c.length === 1, k + ': ô ' + x + ',' + y + ' ngoài đế'); }
});
