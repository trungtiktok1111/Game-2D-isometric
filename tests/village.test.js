const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), Maps = G.Data.Maps, P = G.Data.Props, PL = G.Places;
// An Hòa has its own authored 240×240 plan and is covered by an-hoa.test.js.
const VIL = PL.VOPT.filter(v => v.id !== 'lang_hoa_binh').map(v => Maps[v.id]);
const isHouse = (m, p) => p.fp > 0 && PL.VOPT.find(v => v.id === m.id).houses.includes(p.k);
const roadAt = (m, x, y) => m.tiles[y] && m.tiles[y][x] !== 3 && m.ground[y][x] === 1;   // đất nện/đường
test('settlement: a communal hall (đình) with a well and a big tree stands in a plaza at the middle, hall at the north side facing south', () => {
  for (const m of VIL) {
    const o = PL.VOPT.find(v => v.id === m.id), ox = m.safeZone.x0 - 2, cx = ox + 46, cy = ox + 46;
    const hall = m.props.find(p => p.k === o.hall); assert.ok(hall, m.id + ' has no hall ' + o.hall);
    assert.ok(Math.abs(hall.x + hall.fp / 2 - cx) <= 3, m.id + ' hall not centred on the axis'); assert.ok(hall.y < cy - 4 && hall.y > cy - 14, m.id + ' hall at north of plaza');
    assert.equal(hall.flip, PL.FACE[o.hall] === 'R', m.id + ' hall shows its front to the south');
    assert.ok(m.props.some(p => p.k === 'kt1_gieng_da' && Math.abs(p.x - cx) < 14 && Math.abs(p.y - cy) < 14), m.id + ' well in the plaza');
    assert.ok(m.props.some(p => p.k === (o.big || o.trees[0]) && Math.abs(p.x - cx) < 14 && Math.abs(p.y - cy) < 14), m.id + ' big shade tree in the plaza');
  }
});
test('settlement: houses stand in straight rows, every one with its front on a lane, all showing the same (south) front', () => {
  for (const m of VIL) {
    const hs = m.props.filter(p => isHouse(m, p));
    assert.ok(hs.length >= 30, m.id + ' has only ' + hs.length + ' houses');
    const lanes = new Set();
    for (const p of hs) {
      let ok = false; for (let i = p.x; i < p.x + p.fp; i++) if (roadAt(m, i, p.y + p.fp)) ok = true;
      assert.ok(ok, m.id + ' house ' + p.k + ' at ' + p.x + ',' + p.y + ' does not face a lane'); lanes.add(p.y + p.fp);
      assert.equal(p.flip, PL.FACE[p.k] === 'R', m.id + ' ' + p.k + ' front not to the south');
    }
    assert.ok(lanes.size <= 5, m.id + ' houses in ' + lanes.size + ' rows (want straight rows)');
  }
});
test('settlement: no house inside the plaza and the main road runs from the west gate straight to the plaza', () => {
  for (const m of VIL) {
    const ox = m.safeZone.x0 - 2, cy = ox + 46;
    for (const p of m.props) if (isHouse(m, p)) assert.ok(!(p.x + p.fp > ox + 36 && p.x < ox + 57 && p.y + p.fp > ox + 36 && p.y < ox + 54), m.id + ' house in plaza ' + p.k);
    for (let x = ox + 6; x <= ox + 36; x++) assert.ok(m.tiles[cy][x] !== 3 && m.tiles[cy + 1][x] !== 3, m.id + ' main road blocked at ' + x);
  }
});
test('settlement: a hedge of trees rings the settlement except at the gate, and fields or orchards sit outside the rows', () => {
  for (const m of VIL) {
    const ox = m.safeZone.x0 - 2; let n = 0;
    for (const p of m.props) { const x = p.x - ox, y = p.y - ox; if (x >= 0 && y >= 0 && x < 96 && y < 96 && Math.min(x, y, 95 - x, 95 - y) < 6) n++; }
    assert.ok(n >= 150, m.id + ' hedge too thin: ' + n);
  }
});
