// Kiểm tra chung cho các thôn dựng theo quy hoạch (không phải tệp test; các tệp *.test.js gọi vào).
// DOOR: hình đã đo đúng isometric 2:1 và mặt tiền của ảnh gốc: L = mặt trái-dưới (+y), R = mặt phải-dưới (+x). Sạp/quầy đều quay quầy về R.
const DOOR = { m21_nha_dan: 'R', m20_nha_tho_gom: 'R', pc_01: 'R', pc_02: 'L', m22_nha_khach: 'R', m21_xuong_den: 'R', m20_xuong_det: 'R', m21_xuong_ep: 'R', m20_lo_gom: 'R', m20_kho_dat_soi: 'R', m17_choi_mai_la: 'R',
  m19_nha_dan: 'R', m19_khach_diem: 'R', m19_kho_cui: 'R', m19_chuong_thu: 'R', m21_khach_diem: 'L', m20_quan_com: 'L', m20_nha_phoi_gom: 'L', m19_nha_tam_khoang: 'L',
  m21_sap_tra: 'R', m20_sap_bat_dia: 'R', m20_sap_tra_kho: 'R', m21_sap_dau: 'R', m21_sap_do_ngot: 'R', m21_sap_long_den: 'R', m21_quan_mi: 'R', m20_sap_do_an: 'R',
  m19_sap_duoc_thao: 'R', m19_sap_rau_cu: 'R', m19_sap_tra_am: 'R', m19_sap_vai: 'R', m19_quan_mi: 'R',
  ht_nha_pho: 'R', m20_sap_vai_cham: 'R', m23_nha_nghi: 'L', m23_tong_da: 'L', m22_tang_kinh_cac: 'L', m22_vo_duong: 'L',
  m23_quay_chao: 'R', m23_sap_do_kho: 'R', m23_sap_ca: 'R', m23_sap_dan: 'R' };   // nhà phố/nhà sàn dùng trong thành (mặt tiền theo FACE của places.js)
const OPEN = new Set(['m21_dinh_nghi', 'rt_choi_tre', 'm19_gian_tam_ngoai_troi', 'm23_nha_luoi', 'ht_dien_chau', 'm22_chinh_dien', 'ht_hanh_lang']);   // lán phơi lưới mở; điện/miếu là công trình mốc quay ra sân   // đình/chòi mở bốn phía, không có cửa riêng
const FRONT = new Set(['tl_de_ren', 'm18_dung_cu_ren', 'vs_lu_huong', 'tl_den_da', 'tl_gac_chuong', 'tl_vo_duong', 'rt_mieu_rung', 'dq_kho_lua', 'm20_ke_phoi_gom', 'm19_quay_le_tan', 'pc_05',
  'm20_cong_lang', 'm19_cong_thi_tran', 'm21_cong_pho', 'm23_cong_ben', 'm18_lo_ren', 'tl_lo_ren', 'm22_nha_kho', 'm22_quan_chay', 'dq_nha_tranh', 'm22_trai_duong', 'm22_sap_vat_tu', 'dq_xe_keo_thoc']);
function reachOf(M) {
  const seen = new Uint8Array(M.w * M.h), q = [[M.spawn.x, M.spawn.y]]; seen[M.spawn.y * M.w + M.spawn.x] = 1;
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < M.w && b < M.h && M.tiles[b][a] !== 3 && !seen[b * M.w + a]) { seen[b * M.w + a] = 1; q.push([a, b]); } }
  return (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen[(y + b) * M.w + x + a]);
}
function exits(assert, Maps, M, side) {
  const reach = reachOf(M); assert.deepStrictEqual(M.portals.map(q => q.to).sort(), Object.keys(side).sort());
  for (const q of M.portals) { assert.ok(side[q.to](q), q.to + ' on wrong edge ' + q.x + ',' + q.y); assert.ok(reach(q.x, q.y), q.to + ' unreachable');
    const back = Maps[q.to].portals.filter(b => b.to === M.id); assert.ok(back.length, q.to + ' has no way back');
    for (const b of back) { assert.notStrictEqual(M.tiles[b.toY][b.toX], 3, q.to + ' arrives on a blocked tile'); assert.ok(reach(b.toX, b.toY), q.to + ' arrival unreachable'); } }
}
function services(assert, M, kinds) {
  const reach = reachOf(M); for (const k of kinds) assert.ok(M.props.some(p => p.k === k), k);
  for (const id of ['tho_ren', 'chuong_quay', 'thuong_nhan', 'ruong_chua_do']) { const n = M.npcs.find(n => n.id === id); assert.ok(n, id); assert.ok(reach(n.x, n.y), id + ' unreachable'); assert.ok(globalThis.Game.Places.inSafe(M.safeZone, n.x, n.y), id + ' outside the safe zone'); }
}
function iso(assert, G, M, minHouses) {
  const z = M.safeZone, inZ = p => G.Places.inSafe(z, p.x, p.y);
  const bad = M.props.filter(p => { const t = (G.Data.Props[p.k] || {}).tag; return FRONT.has(p.k) || G.Places.NON_ISO.includes(p.k) || ((t === 'b' || t === 's') && inZ(p) && ((!DOOR[p.k] && !OPEN.has(p.k)) || p.flip)); });
  assert.deepStrictEqual(bad.map(p => p.k + (p.flip ? '(lật)' : '') + '@' + p.x + ',' + p.y).slice(0, 6), []);
  const hs = M.props.filter(p => DOOR[p.k] && inZ(p)); assert.ok(hs.length >= minHouses, 'houses ' + hs.length);
  for (const h of hs) { const L = DOOR[h.k] === 'L'; for (let i = 0; i < h.fp; i++) { const x = L ? h.x + i : h.x + h.fp, y = L ? h.y + h.fp : h.y + i;
    assert.notStrictEqual(M.tiles[y][x], 3, h.k + '@' + h.x + ',' + h.y + ' door blocked'); assert.ok(M.ground[y][x] === 1 || M.ground[y][x] === 2 || M.ground[y][x] === 4, h.k + '@' + h.x + ',' + h.y + ' door not on a lane'); } }
  return hs;
}
function hunting(assert, M, Mon, minPacks) {
  const reach = reachOf(M), z = M.safeZone, d = s => globalThis.Game.Places.safeGap(z, s.x, s.y), L = s => Mon[s.monster].level;
  assert.ok(M.monsterSpawns.length >= minPacks, 'packs ' + M.monsterSpawns.length);
  for (const s of M.monsterSpawns) { assert.ok(L(s) >= 1 && L(s) <= 9); assert.ok(d(s) >= 10, 'pack too close ' + s.x + ',' + s.y); assert.ok(reach(s.x, s.y), 'pack unreachable ' + s.x + ',' + s.y); }
  const avg = a => a.reduce((x, s) => x + L(s), 0) / a.length, near = M.monsterSpawns.filter(s => d(s) < 36), far = M.monsterSpawns.filter(s => d(s) > 46);
  assert.ok(near.length && far.length && avg(far) > avg(near) + 2, avg(near).toFixed(1) + ' → ' + avg(far).toFixed(1)); assert.strictEqual(Math.max(...M.monsterSpawns.map(L)), 9); assert.ok(Math.min(...M.monsterSpawns.map(L)) <= 2);
  for (const q of M.zones) assert.ok(q.name && q.lv && q.x1 > q.x0, 'zone ' + JSON.stringify(q));
}
// cây/cỏ chỉ đứng trên nền đất trống (không trên đường, sân, nước)
function plants(assert, G, M) { for (const p of M.props) if ((G.Data.Props[p.k] || {}).tag === 't' && !p.ground && p.k !== 'm23_luc_binh') assert.strictEqual(M.ground[p.y][p.x], 0, p.k + '@' + p.x + ',' + p.y + ' ground ' + M.ground[p.y][p.x]); }
// bản đồ không vuông: ngoài rìa là vực (nền 5, chặn), chiếm một phần đáng kể; mép khung luôn là vực; ô đi được không bao giờ chạm vực (luôn có dải rừng/vách chặn ở mép)
function organic(assert, M, lo = 0.25, hi = 0.65) {
  let v = 0; for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) { const g = M.ground[y][x]; if (g === 5) { v++; assert.strictEqual(M.tiles[y][x], 3, 'void walkable ' + x + ',' + y); } else if (Math.min(x, y, M.w - 1 - x, M.h - 1 - y) < 3) assert.fail('land on the frame ' + x + ',' + y);
    else if (M.tiles[y][x] !== 3) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.notStrictEqual(M.ground[y + b][x + a], 5, 'walkable tile touches the void ' + x + ',' + y); }
  const f = v / (M.w * M.h); assert.ok(f >= lo && f <= hi, 'void share ' + f.toFixed(2)); return f;
}
// hướng la bàn của một điểm so với tâm khu an toàn (x tăng = đông, y tăng = nam)
const toward = (M, q) => { const z = M.safeZone, dx = q.x - (z.x0 + z.x1) / 2, dy = q.y - (z.y0 + z.y1) / 2; return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'W' : 'E') : (dy < 0 ? 'N' : 'S'); };
const buildingKinds = (G, M) => { const c = {}; for (const p of M.props) { const t = (G.Data.Props[p.k] || {}).tag; if (t === 'b') c[p.k] = (c[p.k] || 0) + 1; } return c; };
module.exports = { DOOR, OPEN, FRONT, reachOf, exits, services, iso, hunting, plants, buildingKinds, organic, toward };
