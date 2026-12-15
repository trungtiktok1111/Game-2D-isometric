// Năm thành 900×900 theo dáng ngũ thần thú: toàn thân con thú là bản đồ, trong đó một khu an toàn có tường đi theo các ô lưới (tường men theo dáng),
// (khoảng 1/4 diện tích đất), còn lại là bãi săn Lv10–19 rộng gấp nhiều lần, chia vùng theo bộ phận thân thú; cây cỏ đúng khí hậu vùng (không trộn tài nguyên vùng khác vào một thành).
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), Maps = G.Data.Maps, Mon = G.Data.Monsters, PL = G.Places, BP = G.Data.BeastPlans;
const CITY = {
  bien_kinh:    { name: 'Huyền Vũ Thành',    beast: 'huyen_vu',     sign: ['ht_dien_chau'],                    ban: /bui_tre|khom_truc|bui_truc|^dq_cay_da$|luc_binh|^m18_|^m17_|hang_che/ },
  lam_an:       { name: 'Chu Tước Thành',    beast: 'chu_tuoc',     sign: ['m17_thuyen_nho', 'm23_luc_binh'],  ban: /^m18_|thong_nui|tung_nui|tung_kho|bach_qua/ },
  thanh_do:     { name: 'Phượng Hoàng Thành', beast: 'phuong_hoang', sign: ['m20_hang_che', 'm20_lo_gom'],      ban: /^m18_|^m17_|thong_nui|luc_binh|bach_qua/ },
  phuong_tuong: { name: 'Bạch Hổ Thành',     beast: 'bach_ho',      sign: ['m22_vo_duong', 'm18_tung_kho'],    ban: /truc|bui_tre|lieu|luc_binh|cay_da|hang_che|moc_lan|^m23_|^m20_/ },
  thanh_long:   { name: 'Thanh Long Thành',  beast: 'thanh_long',   sign: ['m17_den_bao_dao', 'm17_thuyen_nho', 'm22_chinh_dien'], ban: /^m18_|luc_binh|hang_che|truc|bui_tre/ },
};
const rows = s => s.split(';').map(r => r ? r.split(',').map(t => t.split('.').map(v => parseInt(v, 36))) : []);
const landOf = b => { const L = new Uint8Array(b.N * b.N); rows(b.land).forEach((r, y) => { for (const [s, n] of r) for (let x = s; x < s + n; x++) L[y * b.N + x] = 1; }); return L; };
for (const [id, c] of Object.entries(CITY)) {
  const M = Maps[id], inZ = (x, y) => PL.inSafe(M.safeZone, x, y);
  test(c.name + ' is a 900×900 map in the shape of its guardian beast', () => {
    assert.ok(M, id); assert.strictEqual(M.name, c.name); assert.strictEqual(M.place, 'city'); assert.ok(M.city && M.organic && M.plan);
    assert.strictEqual(M.w, 900); assert.strictEqual(M.h, 900); assert.strictEqual(M.beast, c.beast); assert.strictEqual(M.layout, 'than-thu-' + c.beast);
    const L = landOf(BP[id]); let bad = 0, land = 0; for (let y = 3; y < 897; y++) for (let x = 3; x < 897; x++) { const v = M.ground[y][x] !== 5; land += L[y * 900 + x]; bad += v !== !!L[y * 900 + x]; }
    assert.ok(bad / land < 0.02, 'shape differs from the beast on ' + bad + ' tiles of ' + land); V.organic(assert, M, 0.2, 0.85);
  });
  test(c.name + ' keeps about a quarter of the land as the safe zone; the hunting ground is three times larger', () => {
    const z = M.safeZone; assert.ok(z.cells && z.g === 16 && z.n === 57, 'cell-shaped safe zone');
    let safe = 0, hunt = 0; for (let y = 0; y < 900; y++) for (let x = 0; x < 900; x++) if (M.ground[y][x] !== 5) { if (inZ(x, y)) safe++; else if (M.ground[y][x] !== 3) hunt++; }
    const f = safe / (safe + hunt); assert.ok(f >= 0.2 && f <= 0.28, 'safe share ' + f.toFixed(3)); assert.ok(hunt >= 2.5 * safe, 'hunting ×' + (hunt / safe).toFixed(1));
    assert.ok(inZ(M.spawn.x, M.spawn.y), 'spawn in the safe zone'); for (const n of M.npcs) assert.ok(inZ(n.x, n.y), 'npc ' + n.id);
  });
  test(c.name + ' is sealed by a wall that follows the safe zone, with towers and gatehouses that let people through', () => {
    const n = k => M.props.filter(p => p.k === k).length, reach = V.reachOf(M);
    assert.ok(n('ht_tuong_u') + n('ht_tuong_v') > 150, 'wall pieces'); assert.ok(n('ht_tuong_u') > 30 && n('ht_tuong_v') > 30, 'both directions'); assert.ok(n('ht_thap_tuong') >= 12, 'towers');
    assert.ok(n('ht_cong_thanh_u') + n('ht_cong_thanh_v') >= 3, 'gatehouses'); assert.ok(M.gates.length >= 3, 'gates');
    const gate = new Set(); for (const g of M.gates) for (const [x, y] of g.cells) gate.add(y * 900 + x);
    for (let y = 1; y < 899; y++) for (let x = 1; x < 899; x++) if (inZ(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !inZ(x + a, y + b)) && !gate.has(y * 900 + x)) assert.strictEqual(M.tiles[y][x], 3, 'wall gap at ' + x + ',' + y);
    for (const g of M.gates) { assert.ok(reach(...g.out), 'outside gate ' + g.name + ' unreachable'); assert.ok(reach(...g.in), 'inside gate ' + g.name + ' unreachable'); assert.ok(inZ(...g.in) && !inZ(...g.out)); }
  });
  test(c.name + ' has a plaza, a palace, markets and streets inside the walls', () => {
    const keys = (M.labels || []).filter(l => l.kind === 'key'); assert.ok(keys.length >= 4, 'key labels'); for (const l of keys) assert.ok(inZ(l.x, l.y), l.text + ' outside the walls');
    const pz = M.plaza; let st = 0; for (let y = pz.y0; y <= pz.y1; y++) for (let x = pz.x0; x <= pz.x1; x++) st += M.ground[y][x] === 2; assert.ok(st > 300, 'plaza paving ' + st);
    assert.ok(M.wards >= 12, 'wards ' + M.wards);
  });
  test(c.name + ' uses only plants and landmarks of its own climate', () => {
    const ks = new Set(M.props.map(p => p.k)); for (const k of c.sign) assert.ok(ks.has(k), 'missing ' + k);
    assert.deepStrictEqual([...ks].filter(k => c.ban.test(k)), []); V.plants(assert, G, M);
  });
  test(c.name + ' houses face lanes, and services stand inside the safe zone', () => { V.iso(assert, G, M, 60); V.services(assert, M, []); });
  test(c.name + ' hunting ground is Lv10–19, named after the parts of the beast, every pack walkable from the city', () => {
    const reach = V.reachOf(M), L = s => Mon[s.monster].level; assert.ok(M.monsterSpawns.length >= 240, 'packs ' + M.monsterSpawns.length);
    for (const s of M.monsterSpawns) { assert.ok(L(s) >= 10 && L(s) <= 19, 'lv ' + L(s)); assert.ok(!inZ(s.x, s.y)); assert.ok(reach(s.x, s.y), 'pack unreachable ' + s.x + ',' + s.y); }
    const parts = new Set(BP[id].parts.map(q => q[0])); assert.ok(M.zones.length >= 4, 'zones'); for (const z of M.zones) assert.ok(parts.has(z.name), 'zone ' + z.name);
    assert.ok((M.labels || []).filter(l => l.kind === 'hunt').length >= 4, 'hunt labels'); for (const l of M.labels.filter(l => l.kind === 'hunt')) assert.ok(!inZ(l.x, l.y), l.text + ' label inside the walls');
  });
  test(c.name + ' map labels do not overlap one another on screen, and each stays in its own area', () => {
    const cw = { key: 10.2, gate: 8.4, exit: 9.6, hunt: 8.2 }, box = l => { const w = [...l.text].length * (cw[l.kind] || 9) + 16, X = (l.x - l.y) * 4 / 3, Y = (l.x + l.y) * 2 / 3; return [X - w / 2, Y - 14, X + w / 2, Y + 14]; };
    const L = M.labels || [], B = L.map(box);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = B[i], b = B[j]; assert.ok(!(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]), '"' + L[i].text + '" overlaps "' + L[j].text + '"'); }
    for (const l of L) { assert.ok(M.ground[l.y][l.x] !== 5, l.text + ' off the land'); if (l.kind === 'key') assert.ok(inZ(l.x, l.y), l.text); if (l.kind === 'hunt' || l.kind === 'gate') assert.ok(!inZ(l.x, l.y), l.text); }
  });
  test(c.name + ' leaves no empty pocket walled in by the city: every stretch of hunting land has monsters', () => {
    const seen = new Uint8Array(810000); for (let y = 0; y < 900; y++) for (let x = 0; x < 900; x++) { if (seen[y * 900 + x] || M.ground[y][x] === 5 || inZ(x, y)) continue;
      const q = [y * 900 + x], C = new Set(); seen[q[0]] = 1; while (q.length) { const j = q.pop(), a = j % 900, b = (j / 900) | 0; C.add(j); for (const [u, v] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) { const k = v * 900 + u; if (u < 0 || v < 0 || u > 899 || v > 899 || seen[k] || M.ground[v][u] === 5 || inZ(u, v)) continue; seen[k] = 1; q.push(k); } }
      if (C.size > 400) assert.ok(M.monsterSpawns.some(s => C.has(Math.round(s.y) * 900 + Math.round(s.x))), 'empty pocket of ' + C.size + ' tiles at ' + x + ',' + y); }
  });
  test(c.name + ' rivers and canals run on under every bridge (boats pass): water below, an arch bridge spans it end to end', () => {
    const D = M.decks || [], own = new Map(), MP = G.Map; let n = 0;
    D.forEach(d => { const A = MP.bridgeArc(d), [x0, y0, x1, y1, ax] = d, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;   // vòm cao hơn thuyền chèo (~36 px), không nâng quá cao
      assert.ok(A.clear >= 36 && A.peak <= 64, 'arch ' + d + ' clear ' + A.clear + ' peak ' + A.peak);
      assert.ok(Math.abs(MP.deckLift(M, mx, my) - A.peak) < 2, 'deck tops out mid-span ' + d);
      const out = ax === 'u' ? [[x0 - 2, my], [x1 + 2, my]] : [[mx, y0 - 2], [mx, y1 + 2]]; for (const [x, y] of out) assert.strictEqual(MP.deckLift(M, x, y), 0, 'level ground beyond the ramps of ' + d);
      for (let s = -1.5; s <= (ax === 'u' ? x1 - x0 : y1 - y0) + 1.5; s += 0.25) { const at = k => ax === 'u' ? MP.deckLift(M, x0 + k, my) : MP.deckLift(M, mx, y0 + k); assert.ok(Math.abs(at(s + 0.25) - at(s)) <= 12, 'walkable slope on ' + d + ' at ' + s); } });
    D.forEach(([x0, y0, x1, y1, ax], i) => { assert.ok(ax === 'u' || ax === 'v', 'axis'); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { assert.ok(!own.has(y * 900 + x), 'decks overlap at ' + x + ',' + y); own.set(y * 900 + x, i); }
      const side = ax === 'u' ? [...Array(x1 - x0 + 1)].flatMap((_, k) => [[x0 + k, y0 - 1], [x0 + k, y1 + 1]]) : [...Array(y1 - y0 + 1)].flatMap((_, k) => [[x0 - 1, y0 + k], [x1 + 1, y0 + k]]);
      const end = ax === 'u' ? [...Array(y1 - y0 + 1)].flatMap((_, k) => [[x0 - 1, y0 + k], [x1 + 1, y0 + k]]) : [...Array(x1 - x0 + 1)].flatMap((_, k) => [[x0 + k, y0 - 1], [x0 + k, y1 + 1]]);
      assert.ok(side.every(([x, y]) => M.ground[y][x] === 3), 'deck ' + [x0, y0, x1, y1, ax] + ' runs across the stream, which flows on past both sides');
      assert.ok(end.every(([x, y]) => M.tiles[y][x] !== 3), 'deck ' + [x0, y0, x1, y1, ax] + ' lands on walkable ground at both ends'); });
    for (let y = 0; y < 900; y++) for (let x = 0; x < 900; x++) if (M.tiles[y][x] === 4) { n++; assert.strictEqual(M.ground[y][x], 3, 'water under the bridge at ' + x + ',' + y); assert.ok(own.has(y * 900 + x), 'bridge tile ' + x + ',' + y + ' has a deck'); }
    assert.strictEqual(own.size, n);
  });
  test(c.name + ' exits are two-way, reachable, and arrive on walkable ground', () => {
    const side = {}; for (const q of M.portals) side[q.to] = () => true; V.exits(assert, Maps, M, side);
    for (const q of M.portals) assert.ok(!inZ(q.x, q.y), 'portal inside town');
    assert.deepStrictEqual(M.portals.map(q => q.to).sort(), BP[id].exits.map(e => e[0]).sort());
  });
}
test('city layouts are all different', () => assert.strictEqual(new Set(Object.keys(CITY).map(id => Maps[id].layout)).size, 5));
test('Thanh Long Thành: the safe zone is the pearl, ringed by water and crossed by stone bridges', () => {
  const M = Maps.thanh_long; let ring = 0; for (const g of M.gates) { let w = 0; for (let t = 0; t < 60; t++) { const x = g.in[0] + g.dir[0] * t, y = g.in[1] + g.dir[1] * t; if (M.tiles[y] && M.tiles[y][x] === 4) w++; } ring += w > 3; }
  assert.strictEqual(ring, M.gates.length, 'every gate crosses the moat on a bridge'); let water = 0; for (const row of M.ground) for (const g of row) water += g === 3; assert.ok(water > 8000, 'water ' + water);
  assert.ok(Maps.duongchau.portals.some(q => q.to === 'thanh_long'));
});
test('Chu Tước Thành is a water city: canals inside the walls', () => {
  const M = Maps.lam_an; let w = 0; for (let y = 0; y < 900; y++) for (let x = 0; x < 900; x++) w += M.ground[y][x] === 3 && PL.inSafe(M.safeZone, x, y); assert.ok(w > 400, 'canal water ' + w);
});
test('click-to-move and auto-hunt find their way out through a gate: from the plaza to the nearest pack, and back to the chest', () => {
  const was = G.Map.current && G.Map.current.id;
  try { for (const id of Object.keys(CITY)) { const M = Maps[id]; G.Map.load(id);
    const s = M.monsterSpawns.reduce((a, b) => Math.hypot(a.x - M.spawn.x, a.y - M.spawn.y) <= Math.hypot(b.x - M.spawn.x, b.y - M.spawn.y) ? a : b), goal = V.reachOf(M)(s.x, s.y) ? s : null;
    const out = G.Map.findPath(M.spawn, goal), end = out[out.length - 1]; assert.ok(end && Math.max(Math.abs(end.x - goal.x), Math.abs(end.y - goal.y)) <= 1, id + ' path ends at ' + JSON.stringify(end) + ' not ' + goal.x + ',' + goal.y);
    const chest = M.npcs.find(n => n.id === 'ruong_chua_do'), back = G.Map.findPath(goal, chest), e2 = back[back.length - 1]; assert.ok(e2 && Math.max(Math.abs(e2.x - chest.x), Math.abs(e2.y - chest.y)) <= 1, id + ' way back ends at ' + JSON.stringify(e2)); } } finally { if (was) G.Map.load(was); }
});
