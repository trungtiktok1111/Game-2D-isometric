const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), Maps = G.Data.Maps, Mon = G.Data.Monsters, PL = G.Places;
const reach = (m, sx, sy) => { const seen = new Set([sy * m.w + sx]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || m.tiles[ny][nx] === 3 || seen.has(ny * m.w + nx)) continue; seen.add(ny * m.w + nx); q.push([nx, ny]); } } return seen; };
const towns = Object.values(Maps).filter(m => m.place);
test('fields: every village, city and sect mountain has its own big hunting ground outside, with a door each way', () => {
  for (const t of towns) {
    if (t.id === 'duongchau') continue;
    const f = PL.fieldOf(t.id); assert.ok(f, t.id + ' has no field'); const m = Maps[f.id]; assert.ok(m, f.id + ' not built');
    assert.ok(t.portals.some(p => p.to === f.id), t.id + ' → field'); assert.ok(m.portals.some(p => p.to === t.id), f.id + ' → back to town');
    assert.ok(m.w >= 160 && m.h >= 160, f.id + ' is small'); assert.ok(m.w * m.h >= 2.2 * t.w * t.h * 0.9, f.id + ' should be much bigger than ' + t.id);
    assert.ok(!m.safe && !m.town && !m.place, f.id + ' is wild');
  }
  assert.equal(PL.FIELDS.length, 19);
});
test('fields: monsters match the level band, grow stronger deeper in, and there are plenty for a crowd', () => {
  for (const f of PL.FIELDS) {
    const m = Maps[f.id], lv = s => Mon[s.monster].level, n = m.monsterSpawns.reduce((a, s) => a + s.count, 0);
    assert.ok(n / (m.w * m.h) >= 0.004, f.id + ' too thin: ' + n); assert.ok(new Set(m.monsterSpawns.map(s => s.monster)).size >= 2, f.id + ' one species only');
    for (const s of m.monsterSpawns) assert.ok(lv(s) >= f.lo - 2 && lv(s) <= f.hi + 2, `${f.id}: ${s.monster} lv${lv(s)} outside ${f.lo}-${f.hi}`);
    const mid = m.w / 2, avg = a => a.reduce((x, s) => x + lv(s), 0) / (a.length || 1);
    assert.ok(avg(m.monsterSpawns.filter(s => s.x >= mid)) >= avg(m.monsterSpawns.filter(s => s.x < mid)), f.id + ' not harder deeper in');
  }
});
test('fields: the spawn, both doors and every monster pack are reachable on foot', () => {
  for (const f of PL.FIELDS) {
    const m = Maps[f.id], r = reach(m, m.spawn.x, m.spawn.y);
    for (const p of m.portals) assert.ok(r.has(p.y * m.w + p.x), f.id + ' door ' + p.to);
    for (const s of m.monsterSpawns) assert.ok(r.has(s.y * m.w + s.x), `${f.id}: pack ${s.monster} at ${s.x},${s.y} walled in`);
  }
});
