// Chặn theo vi ô: mỗi ô 64×32 chia 4×4 vi ô 16×8 px. Vật chặn đúng các vi ô có tâm nằm trên mặt đáy của nó,
// người đi sát được tới mép đáy (lệch không quá nửa vi ô), đường đi không bao giờ cắt qua vi ô bị chặn.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const ME = G.MapEdit, M = G.Map, Q = 4;
function mk(sc) {
  const w = 40, h = 40, tiles = Array.from({ length: h }, () => Array(w).fill(0));
  const m = { id: 'micro_t', w, h, tiles, npcs: [], portals: [], spawn: { x: 2, y: 2 }, scenery: sc };
  ME.reset({ storage: null }); M.current = m; ME.apply(m); return m;
}
const lion = (s = 2) => ({ x: 20, y: 20, kind: 'm22_su_tu_da', fp: 0, prop: true, s });
const house = () => ({ x: 20, y: 20, kind: 'pc_02', fp: 5, prop: true });
const microOf = p => [Math.floor((p.x + 0.5) * Q), Math.floor((p.y + 0.5) * Q)];
// mọi điểm trên đường (lấy mẫu dày) phải nằm trong vi ô trống
function clear(from, path) { let a = from; for (const b of path) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 0.05)); for (let i = 0; i <= n; i++) { const p = { x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }, [u, v] = microOf(p); if (!M.microFree(u, v)) return false; } a = b; } return true; }

test('micro: a stone lion blocks the micro cells under its pedestal, more of them when it is bigger', () => {
  const a = M.baseMicro(lion(1)), b = M.baseMicro(lion(2));
  assert.ok(a.length >= 4, 'cỡ gốc: ' + a.length + ' vi ô'); assert.ok(b.length >= a.length * 3, 'gấp đôi: ' + b.length + ' so với ' + a.length);
  mk([lion(2)]); for (const [i, j] of b) assert.equal(M.microFree(20 * Q + i, 20 * Q + j), false);
});
test('micro: a micro cell is blocked exactly when its centre lies on the base (edge error at most half a micro cell)', () => {
  const o = house(), sh = M.baseShape(o), set = new Set(M.baseMicro(o).map(c => c.join(',')));
  let inside = 0; for (let i = -30; i < 50; i++) for (let j = -30; j < 50; j++) {
    const u = (i + 0.5) / Q - 0.5, v = (j + 0.5) / Q - 0.5, X = (u - v) * 32, Y = (u + v + 1) * 16;
    const on = X >= sh.xL && X < sh.xR && Y <= sh.front(X) && Y >= sh.back(X); if (on) inside++;
    assert.equal(set.has(i + ',' + j), on, 'vi ô ' + i + ',' + j);
  }
  assert.ok(inside > 50);
});
test('micro: walking to a point right beside the lion stops at the pedestal edge, never inside it', () => {
  const m = mk([lion(2)]), p = new G.Entities.Entity({ x: 26, y: 20 });
  const cells = M.baseMicro(lion(2)), maxI = Math.max(...cells.map(c => c[0])), j = cells.filter(c => c[0] === maxI)[0][1];
  const goal = { x: (20 * Q + maxI + 1.5) / Q - 0.5, y: (20 * Q + j + 0.5) / Q - 0.5 };   // vi ô ngay sát mép phải của bệ
  p.setPath(M.findPath(p.tile, { x: Math.round(goal.x), y: Math.round(goal.y) }), goal);
  const from = { x: p.pos.x, y: p.pos.y }, path = p.path.slice(); assert.ok(path.length > 0);
  assert.ok(clear(from, path), 'đường đi cắt qua bệ tượng');
  for (let k = 0; k < 400 && p.path.length; k++) p.step(0.05);
  assert.ok(Math.hypot(p.pos.x - goal.x, p.pos.y - goal.y) < 0.13, 'đứng cách điểm bấm ' + Math.hypot(p.pos.x - goal.x, p.pos.y - goal.y).toFixed(2) + ' ô');
  assert.ok(Number.isInteger(p.tile.x) && Number.isInteger(p.tile.y), 'ô đứng vẫn là số nguyên'); assert.ok(m);
});
test('micro: clicking on the pedestal itself walks to the nearest free micro cell next to it', () => {
  mk([lion(2)]); const p = new G.Entities.Entity({ x: 26, y: 20 }), [ci, cj] = M.baseMicro(lion(2))[0], goal = { x: (20 * Q + ci + 0.5) / Q - 0.5, y: (20 * Q + cj + 0.5) / Q - 0.5 };
  p.setPath(M.findPath(p.tile, { x: Math.round(goal.x), y: Math.round(goal.y) }), goal); const from = { x: p.pos.x, y: p.pos.y };
  assert.ok(p.path.length > 0 && clear(from, p.path)); const end = p.path[p.path.length - 1];
  assert.ok(Math.hypot(end.x - goal.x, end.y - goal.y) < 1, 'dừng xa bệ ' + Math.hypot(end.x - goal.x, end.y - goal.y).toFixed(2));
});
test('micro: a path around a house never cuts through its base', () => {
  mk([house()]); const p = new G.Entities.Entity({ x: 14, y: 30 }), to = { x: 32, y: 14 };
  p.setPath(M.findPath(p.tile, to)); assert.ok(p.path.length > 0);   // đường dài tính vi ô từng đoạn: đi hết, mọi vị trí đều trên vi ô trống
  for (let k = 0; k < 3000 && p.path.length; k++) { p.step(0.02); const [u, v] = microOf(p.pos); assert.ok(M.microFree(u, v), 'đứng trong mặt đáy nhà tại ' + p.pos.x.toFixed(2) + ',' + p.pos.y.toFixed(2)); }
  assert.ok(Math.hypot(p.pos.x - to.x, p.pos.y - to.y) < 0.6, 'không tới nơi: ' + p.pos.x.toFixed(2) + ',' + p.pos.y.toFixed(2));
});
test('micro: open ground with no objects keeps the plain tile path (no extra work for monsters in the fields)', () => {
  mk([]); const path = M.findPath({ x: 3, y: 3 }, { x: 12, y: 9 }); assert.deepEqual(M.refinePath({ x: 3, y: 3 }, path), path);
});
test('micro: walking with the keys toward the lion slides up to its pedestal and stops there', () => {
  mk([lion(2)]); let pos = { x: 26, y: 20.3 }; const pts = [pos];
  for (let k = 0; k < 40; k++) { let t = M.microStep(pos, -1, 0); if (t === null) t = { x: pos.x - 1, y: pos.y }; if (!t) break; pts.push(t); pos = t; }
  assert.ok(clear(pts[0], pts.slice(1)), 'bước phím đi xuyên bệ');
  const cells = M.baseMicro(lion(2)), maxI = Math.max(...cells.map(c => c[0])) + 20 * Q; assert.ok(pos.x < (maxI + 2.5) / Q - 0.5, 'dừng xa bệ: x=' + pos.x.toFixed(2));
});
test('micro: the editor shows exactly the micro cells an object blocks (what you see is what stops the player)', () => {
  const m = mk([lion(2), house()]); for (const o of m.scenery) { const mc = ME.micro(o); assert.ok(mc.length > 4, o.kind); for (const [i, j] of mc) assert.equal(M.microFree(i, j), false, o.kind + ' ' + i + ',' + j); }
  assert.deepEqual(ME.micro({ x: 5, y: 5, kind: 'tre', fp: 0, prop: true }), []);
});
