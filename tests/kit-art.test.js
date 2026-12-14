// Công trình ráp từ mảnh gói assets/buildings/kit-packs (tools/compose_kit_art.py): cổng ngói Thanh Thạch.
// Mỗi hình chỉ dùng mảnh của một họ, đúng vùng của họ đó; cổng đứng ngang đường ở khe lũy tre, đi qua được ô cổng, hai bên chặn.
const fs = require('fs'), path = require('path');
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), P = G.Data.Props, Maps = G.Data.Maps;
const KIT = { kit_tt_cong_x: ['thanh_thach_stone', 'w'], kit_tt_cong_y: ['thanh_thach_stone', 'w'] };
test('kit buildings are registered with their art, family and tag', () => {
  for (const [k, [fam, tag]] of Object.entries(KIT)) { const a = P[k]; assert.ok(a, k); assert.strictEqual(a.kit, fam, k); assert.strictEqual(a.tag, tag, k); assert.ok(a.w > 0 && a.h > 0, k);
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/town', k + '.webp')), k + ' art'); }
  for (const k of ['kit_tt_cong_x', 'kit_tt_cong_y']) { const [u, v] = P[k].anchor || []; assert.ok(u > 0.2 && u < 0.8 && v > 0.85 && v <= 1, k + ' anchor ' + P[k].anchor); }
});
test('a village only uses kit pieces of its own family', () => {
  const own = { lang_hoa_binh: 'thanh_thach_stone' };
  for (const M of Object.values(Maps)) for (const p of M.props || []) { const fam = (P[p.k] || {}).kit; if (fam) assert.strictEqual(fam, own[M.id], M.id + ' uses ' + p.k); }
});
test('Thanh Thạch: a tiled gate stands across every road gap in the bamboo hedge', () => {
  const M = Maps.lang_hoa_binh, z = M.safeZone, gates = M.props.filter(p => p.k.startsWith('kit_tt_cong'));
  assert.strictEqual(gates.length, 4, 'gates ' + gates.map(g => g.k + '@' + g.x + ',' + g.y));
  const side = g => (g.x < z.x0 ? 'W' : g.x > z.x1 ? 'E' : g.y < z.y0 ? 'N' : 'S');
  assert.deepStrictEqual(gates.map(side).sort(), ['E', 'N', 'S', 'W']);
  const reach = V.reachOf(M);
  for (const g of gates) { const alongX = side(g) === 'E' || side(g) === 'W';
    assert.strictEqual(g.k, alongX ? 'kit_tt_cong_x' : 'kit_tt_cong_y', g.k + ' turned to the road');
    assert.notStrictEqual(M.tiles[g.y][g.x], 3, 'gate opening blocked @' + g.x + ',' + g.y); assert.ok(reach(g.x, g.y), 'gate unreachable');
    const d = Math.max(z.x0 - g.x, g.x - z.x1, z.y0 - g.y, g.y - z.y1); assert.ok(d >= 2 && d <= 5, 'gate in the hedge band ' + d);
    // dọc thân cổng: ra khỏi ô cổng 3 ô về hai phía là tường/lũy tre chặn
    for (const s of [-4, -3, 3, 4]) { const x = alongX ? g.x : g.x + s, y = alongX ? g.y + s : g.y; assert.strictEqual(M.tiles[y][x], 3, 'gate wing open @' + x + ',' + y); } }
});
test('anchored props are drawn with the anchor point on the tile centre', () => {
  const cam = { x: 0, y: 0, w: 800, h: 600 }, o = { kind: 'kit_tt_cong_x', x: 40, y: 30, fp: 0 }, b = G.Map.propBox(o, cam), c = G.Map.toScreen(o.x, o.y, cam), [u, v] = P.kit_tt_cong_x.anchor;
  assert.ok(Math.abs(b.x + u * b.w - c.x) < 1 && Math.abs(b.y + v * b.h - c.y) < 1, JSON.stringify(b) + ' vs ' + JSON.stringify(c));
});
