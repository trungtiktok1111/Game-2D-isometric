const { test, assert } = require('./harness');
const G = require('./load').loadGame();
const A = G.Data.Atlas, M = G.Data.Maps;
const roads = A.nodes.filter(n => n.road);
const reachable = (m, sx, sy) => {
  const seen = new Set([sy * m.w + sx]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy, key = yy * m.w + xx;
      if (xx < 0 || yy < 0 || xx >= m.w || yy >= m.h || m.tiles[yy][xx] === 3 || seen.has(key)) continue;
      seen.add(key); q.push([xx, yy]);
    }
  }
  return seen;
};
test('atlas: D01–D11 match the approved geographic labels; two absent places remain planned', () => {
  assert.deepEqual(roads.map(n => [n.road, A.name(n)]), [
    ['D01', 'Thanh Thạch Thôn'], ['D02', 'Lạc Nhật Thôn'], ['D03', 'Cửu Long Trấn'],
    ['D04', 'Thanh Khê Trấn'], ['D05', 'Thanh Vân Huyện'], ['D06', 'Lâm Giang Huyện'],
    ['D07', 'Bạch Hổ Thành'], ['D08', 'Huyền Vũ Thành'], ['D09', 'Thanh Long Thành'],
    ['D10', 'Chu Tước Thành'], ['D11', 'Phượng Hoàng Thành'],
  ]);
  assert.deepEqual(roads.filter(n => !A.active(n)).map(n => n.road), ['D03', 'D09']);
  assert.equal(A.node.bien_kinh.y < A.node.duongchau.y, true, 'Huyền Vũ north of capital');
  assert.equal(A.node.lam_an.y > A.node.duongchau.y, true, 'Chu Tước south of capital');
  assert.equal(A.node.phuong_tuong.x < A.node.duongchau.x, true, 'Bạch Hổ west of capital');
});
test('atlas: each open road has two portals and a walkable route to the gate; planned roads have none', () => {
  assert.equal(roads.length, 11);
  const capital = M.duongchau, fromPlaza = reachable(capital, capital.spawn.x, capital.spawn.y);
  for (const n of roads) {
    const here = capital.portals.filter(q => q.to === n.id);
    if (!A.active(n)) { assert.equal(here.length, 0, n.road); assert.equal(A.linked('duongchau', n.id), false); continue; }
    assert.equal(here.length, 1, n.road + ' capital gate');
    assert.equal(A.linked('duongchau', n.id), true, n.road + ' back gate');
    assert.ok(fromPlaza.has(here[0].y * capital.w + here[0].x), n.road + ' reachable from capital plaza');
    assert.notEqual(M[n.id].tiles[here[0].toY][here[0].toX], 3, n.road + ' arrival');
    assert.equal(G.Auto.nextHop('duongchau', n.id), n.id, n.road + ' is a direct hop');
  }
});
test('atlas: ten sects are reachable from the closest currently playable anchors', () => {
  const sects = A.nodes.filter(n => n.kind === 'sect');
  assert.equal(sects.length, 10);
  for (const n of sects) {
    assert.ok(A.linked(n.anchor, n.id), n.id + ' is linked to ' + n.anchor);
    assert.equal(G.Auto.nextHop(n.anchor, n.id), n.id, n.id + ' is a direct local hop');
  }
});
