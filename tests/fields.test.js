const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), Maps = G.Data.Maps, Mon = G.Data.Monsters, PL = G.Places;
const reach = (m, sx, sy) => { const seen = new Set([sy * m.w + sx]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || m.tiles[ny][nx] === 3 || seen.has(ny * m.w + nx)) continue; seen.add(ny * m.w + nx); q.push([nx, ny]); } } return seen; };
const inZone = (m, x, y) => x >= m.safeZone.x0 && x <= m.safeZone.x1 && y >= m.safeZone.y0 && y <= m.safeZone.y1;
test('fields: every thôn, trấn, huyện, city and sect mountain sits inside one big map ringed by hunting ground (like Võ Lâm Truyền Kỳ), with a safe zone for the settlement only', () => {
  assert.equal(PL.FIELDS.length, 19);
  for (const f of PL.FIELDS) {
    const m = Maps[f.town]; assert.ok(m && m.safeZone, f.town + ' has no safe zone'); assert.ok(!m.safe && m.town && m.place, f.town + ' flags');
    const z = m.safeZone;
    if (m.organic) { const side = { W: 0, E: 0, N: 0, S: 0 }; for (const s of m.monsterSpawns) { const dx = s.x - (z.x0 + z.x1) / 2, dy = s.y - (z.y0 + z.y1) / 2; side[Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'W' : 'E') : (dy < 0 ? 'N' : 'S')]++; } for (const k in side) assert.ok(side[k] >= 4, f.town + ' hunting ground on the ' + k + ' side: ' + side[k]); }   // bản đồ không vuông: bãi săn ở cả bốn phía
    else assert.ok(z.x0 >= f.margin && m.w - 1 - z.x1 >= f.margin - 2 && z.y0 >= f.margin, f.town + ' ring is ' + f.margin + ' wide');
    assert.ok(m.w >= 240 || m.h >= 240, f.town + ' should be a vast map: ' + m.w + 'x' + m.h);
    assert.ok(inZone(m, m.spawn.x, m.spawn.y), 'spawn inside the safe zone'); for (const n of m.npcs) assert.ok(inZone(m, n.x, n.y), f.town + ' npc ' + n.id + ' in the safe zone');
    for (const p of m.portals) assert.ok(!inZone(m, p.x, p.y), f.town + ' doors to other maps sit on the outer edge, not inside town');
  }
});
test('fields: safeAt follows the safe zone, and monsters never spawn inside it', () => {
  G.Map.load('thanh_do'); const m = Maps.thanh_do;
  assert.equal(G.Map.safeAt(m.spawn), true); assert.equal(G.Map.safeAt({ x: 5, y: 5 }), false); G.Map.load('huongthuy'); assert.equal(G.Map.safeAt({ x: 5, y: 5 }), false); G.Map.load('duongchau'); assert.equal(G.Map.safeAt({ x: 5, y: 5 }), true, 'whole-map safe towns still work');
  for (const f of PL.FIELDS) for (const s of Maps[f.town].monsterSpawns) { const m2 = Maps[f.town]; assert.ok(!inZone(m2, s.x, s.y) && Math.hypot(Math.max(0, m2.safeZone.x0 - s.x, s.x - m2.safeZone.x1), Math.max(0, m2.safeZone.y0 - s.y, s.y - m2.safeZone.y1)) >= 10, f.town + ' pack too close to town'); }
});
test('fields: monsters match the level band, grow stronger further from town, and there are plenty for a crowd', () => {
  for (const f of PL.FIELDS) {
    const m = Maps[f.town], lv = s => Mon[s.monster].level, n = m.monsterSpawns.reduce((a, s) => a + s.count, 0), z = m.safeZone;
    assert.ok(n / (m.w * m.h) >= 0.003, f.town + ' too thin: ' + n); assert.ok(new Set(m.monsterSpawns.map(s => s.monster)).size >= 2, f.town + ' one species only');
    for (const s of m.monsterSpawns) assert.ok(lv(s) >= f.lo - 2 && lv(s) <= f.hi + 2, `${f.town}: ${s.monster} lv${lv(s)} outside ${f.lo}-${f.hi}`);
    const d = s => Math.max(z.x0 - s.x, s.x - z.x1, z.y0 - s.y, s.y - z.y1), mid = (Math.max(...m.monsterSpawns.map(d)) + 14) / 2, avg = a => a.reduce((x, s) => x + lv(s), 0) / (a.length || 1);
    assert.ok(avg(m.monsterSpawns.filter(s => d(s) >= mid)) > avg(m.monsterSpawns.filter(s => d(s) < mid)), f.town + ' not harder further out');
  }
});
test('fields: from the town spawn, every door and every monster pack can be walked to', () => {
  for (const f of PL.FIELDS) {
    const m = Maps[f.town], r = reach(m, m.spawn.x, m.spawn.y);
    for (const p of m.portals) assert.ok(r.has(p.y * m.w + p.x), f.town + ' door ' + p.to);
    for (const s of m.monsterSpawns) assert.ok(r.has(s.y * m.w + s.x), `${f.town}: pack ${s.monster} at ${s.x},${s.y} walled in`);
  }
});
test('fields: the scroll works from the wild part of the same map (back to the safe middle), not from inside it', () => {
  const T = G.Travel, p = new G.Entities.Player({ name: 'T' }); p.lastTown = 'thanh_do'; G.Inventory.add(p, 'hoi_thanh_phu', 2); T.reset();
  p.tile = { x: 5, y: 5 }; assert.equal(T.useScroll(p, 'thanh_do').ok, true, 'outside the zone'); T.reset();
  p.tile = Maps.thanh_do.spawn; assert.equal(T.useScroll(p, 'thanh_do').reason, 'here', 'already in town');
});
