const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const fs = require('fs'), path = require('path');
const G = loadGame(), Maps = G.Data.Maps, P = G.Data.Props;
const places = Object.values(Maps).filter(m => m.place);
const reach = (m, sx, sy) => { const seen = new Set([sy * m.w + sx]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || m.tiles[ny][nx] === 3 || seen.has(ny * m.w + nx)) continue; seen.add(ny * m.w + nx); q.push([nx, ny]); } } return seen; };
test('places: Sơn Hà Xã Tắc names and settlement kinds match the live world', () => {
  const n = k => places.filter(m => m.place === k).length;
  assert.equal(n('thon'), 2); assert.equal(n('tran'), 1); assert.equal(n('huyen'), 2); assert.equal(n('sect'), 10); assert.equal(n('city'), 5);
  assert.equal(Maps.duongchau.name, 'Sơn Hà Đế Đô'); assert.equal(Maps.duongchau.capital, true);
  const names = {
    lang_hoa_binh: ['Thanh Thạch Thôn', 'thon'], lang_ngu_ben: ['Lâm Giang Huyện', 'huyen'],
    lang_truc_lam: ['Thanh Khê Trấn', 'tran'], lang_tuyet_linh: ['Thanh Vân Huyện', 'huyen'],
    lang_oc_dao: ['Lạc Nhật Thôn', 'thon'],
    thanh_do: ['Phượng Hoàng Thành', 'city'], bien_kinh: ['Huyền Vũ Thành', 'city'],
    lam_an: ['Chu Tước Thành', 'city'], phuong_tuong: ['Bạch Hổ Thành', 'city'], thanh_long: ['Thanh Long Thành', 'city'],
  };
  for (const [id, [name, kind]] of Object.entries(names)) {
    assert.equal(Maps[id].name, name); assert.equal(Maps[id].place, kind);
    assert.equal(G.Places.fieldOf(id).kind, kind);
  }
  assert.ok(places.every(m => !/làng|village/i.test(m.name)));
  assert.ok(!Object.values(Maps).some(m => ['Cửu Long Trấn'].includes(m.name)), 'planned Cửu Long has no playable map yet');
});
test('places: every prop uses a packed sprite whose file exists', () => {
  for (const m of places) for (const p of m.props) { assert.ok(P[p.k], m.id + ' ' + p.k); assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/town', p.k + '.webp')), p.k + ' file'); }
});
test('places: spawn, portals and NPCs are all reachable on foot, and the NPCs a town needs are there', () => {
  for (const m of places) {
    assert.notEqual(m.tiles[m.spawn.y][m.spawn.x], 3, m.id + ' spawn'); const r = reach(m, m.spawn.x, m.spawn.y);
    for (const p of m.portals) assert.ok(r.has(p.y * m.w + p.x), m.id + ' portal ' + p.x + ',' + p.y);
    for (const n of m.npcs) assert.ok(r.has(n.y * m.w + n.x), m.id + ' npc ' + n.id);
    for (const id of ['ruong_chua_do', 'chuong_quay']) assert.ok(m.npcs.some(n => n.id === id), m.id + ' needs ' + id);
    assert.ok((m.safe || m.safeZone) && m.town, m.id + ' is a safe town');
  }
});
test('places: solid buildings really block their footprint, and gates let you through', () => {
  for (const m of places) for (const p of m.props) {
    if (!p.fp || p.ground) continue;   // cầu/nền vẽ dưới chân (ground) không phải nhà đặc
    for (let j = p.y; j < p.y + p.fp; j++) for (let i = p.x; i < p.x + p.fp; i++) assert.equal(m.tiles[j][i] === 3, !p.pass, m.id + ' ' + p.k + ' ' + i + ',' + j);
  }
});
test('places: every portal leads to a walkable tile and the way back exists (no one-way doors)', () => {
  for (const m of Object.values(Maps)) for (const p of m.portals) {
    const t = Maps[p.to]; assert.ok(t, m.id + ' → ' + p.to); assert.notEqual(t.tiles[p.toY][p.toX], 3, m.id + ' arrival on ' + p.to);
    if (m.place || t.place) assert.ok(t.portals.some(q => q.to === m.id), p.to + ' has no door back to ' + m.id); // phó bản/chiến trường: vào bằng sự kiện, chỉ có cửa ra
  }
});
test('places: the whole world is one connected graph starting from Sơn Hà Đế Đô', () => {
  const seen = new Set(['duongchau']), q = ['duongchau'];
  while (q.length) for (const p of Maps[q.shift()].portals) if (!seen.has(p.to)) { seen.add(p.to); q.push(p.to); }
  for (const id of Object.keys(Maps)) if (!Maps[id].dungeon && !Maps[id].battleground) assert.ok(seen.has(id), id + ' is cut off');
});
test('places: a sect mountain asks for its own sect when the sect exists, and the five existing sects each own one', () => {
  const own = places.filter(m => m.place === 'sect');
  for (const id of Object.keys(G.Data.Sects)) assert.ok(own.some(m => m.req && m.req.sect === id), id + ' has no mountain');
  for (const m of own) { if (m.req) assert.ok(G.Data.Sects[m.req.sect], m.id); assert.ok(m.sectId, m.id + ' tagged for its sect'); }
});
test('places: buildings are drawn to a human scale (a character is ~65px tall): houses at least 1.9 people high, footprints as wide as the drawn sprite', () => {
  const PERSON = 65, S = G.Places.scaleOf;
  for (const [k, a] of Object.entries(P)) {
    if (a.tag === 'b' && a.h >= 75) assert.ok(a.h * S(k) >= PERSON * 1.9, k + ' too small: ' + Math.round(a.h * S(k)) + 'px');
    if (a.tag === 'b' || a.tag === 's') assert.ok(G.Places.fpOf(k) * 64 >= a.w * S(k) * 0.8, k + ' footprint narrower than its sprite');
    if (a.tag === 't' && a.w >= 80) assert.ok(a.h * S(k) >= PERSON * 0.9, k + ' tree no taller than a person');
  }
});
test('places: houses along a road turn their front to the road (flip chosen from the sprite\'s own facing)', () => {
  const mk = () => new G.Places.Place({ id: 'x', name: 'x', w: 60, h: 60, kind: 'thon', seed: 7 });
  const run = (dir, side, k) => { const p = mk(); p.along(dir, 4, 56, 30, 2, side, [k], 1, 0); assert.ok(p.props.length > 3); return p.props.map(q => q.flip); };
  assert.ok(run('h', -1, 'dq_kho_lua').every(f => f === false), 'SW-fronted house north of an east-west road');
  assert.ok(run('h', -1, 'pc_01').every(f => f === true), 'SE-fronted house north of an east-west road gets mirrored');
  assert.ok(run('v', -1, 'dq_kho_lua').every(f => f === true), 'SW-fronted house west of a north-south road gets mirrored');
  assert.ok(run('v', -1, 'pc_01').every(f => f === false), 'SE-fronted house west of a north-south road');
  const mixed = run('h', 1, 'dq_kho_lua'); assert.ok(mixed.includes(true) && mixed.includes(false), 'the hidden side keeps variety');
  const p = mk(); assert.equal(p.faceTo('dq_kho_lua', 10, 10, 10, 30), false); assert.equal(p.faceTo('dq_kho_lua', 10, 10, 40, 10), true);
});
