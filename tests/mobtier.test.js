// Quái theo bậc đặt từ kho tài nguyên: quái thường (tên trắng), Boss (cùng con quái, tên xanh lục, máu ×6, sát thương ×2,5),
// Boss thế giới (quái riêng, tên vàng kim, máu ×60, sát thương ×5, dùng chiêu một môn phái cùng hệ ngũ hành, hồi sinh 1 giờ, báo toàn server).
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const T = G.MobTier, B = G.Balance;

test('mobtier: hệ số đúng bảng đã duyệt (máu, sát thương, hồi sinh)', () => {
  assert.deepEqual([T.TIERS.thuong.hp, T.TIERS.thuong.dmg, T.TIERS.thuong.respawn], [1, 1, 10]);
  assert.deepEqual([T.TIERS.boss.hp, T.TIERS.boss.dmg, T.TIERS.boss.respawn], [6, 2.5, 300]);
  assert.deepEqual([T.TIERS.tg.hp, T.TIERS.tg.dmg, T.TIERS.tg.respawn], [60, 5, 3600]);
});
test('mobtier: màu tên — thường trắng, Boss xanh lục, Boss thế giới vàng kim', () => {
  assert.equal(T.TIERS.thuong.color, '#ffffff'); assert.equal(T.TIERS.boss.color, '#4be04b'); assert.equal(T.TIERS.tg.color, '#ffd24a');
});
test('mobtier: Boss là chính con quái đó, máu ×6 và sát thương ×2,5', () => {
  const base = G.Data.Monsters.soi_xam, d = T.def('soi_xam', 'boss');
  assert.equal(d.id, 'soi_xam'); assert.equal(d.name, base.name); assert.equal(d.level, base.level); assert.equal(d.tier, 'boss');
  assert.equal(d.hp, base.hp * 6); assert.equal(d.dmg, Math.round(base.dmg * 2.5));
  assert.ok(d.exp > base.exp * 5); assert.equal(G.Data.Monsters.soi_xam.hp, base.hp, 'không sửa dữ liệu quái gốc');
});
test('mobtier: quái thường giữ nguyên chỉ số', () => {
  const base = G.Data.Monsters.hoa_xa, d = T.def('hoa_xa', 'thuong');
  assert.equal(d.hp, base.hp); assert.equal(d.dmg, base.dmg); assert.equal(d.tier, 'thuong');
});
test('mobtier: 10 Boss thế giới, mỗi hệ ngũ hành 2 con, mỗi con dùng chiêu một môn phái cùng hệ', () => {
  const W = Object.values(G.Data.WorldBosses); assert.equal(W.length, 10);
  for (const el of ['kim', 'moc', 'thuy', 'hoa', 'tho']) assert.equal(W.filter(w => w.element === el).length, 2, el);
  for (const w of W) { const s = G.Data.Sects[w.sect]; assert.ok(s, w.id + ' có môn phái'); assert.equal(s.element, w.element, w.id + ' cùng hệ với môn phái'); assert.ok(T.skillsOf(w).length >= 2, w.id + ' có chiêu tấn công'); }
  for (const w of W) assert.ok(!G.Data.Monsters[w.id], 'Boss thế giới là quái riêng, không trùng quái thường');
});
test('mobtier: Boss thế giới máu ×60, sát thương ×5 so với quái thường cùng cấp', () => {
  for (const w of Object.values(G.Data.WorldBosses)) {
    const d = T.def(w.id, 'tg'), m = B.monster(w.level);
    assert.equal(d.hp, m.hp * 60); assert.equal(d.dmg, Math.round(m.dmg * 5)); assert.equal(d.tier, 'tg'); assert.ok(d.drops.length >= 2);
  }
});
test('mobtier: không có quái thì trả null', () => { assert.equal(T.def('khong_co', 'boss'), null); assert.equal(T.def('soi_xam', 'tg'), null); });
test('mobtier: dựng quái từ chỗ đặt — số con, bán kính, thời gian hồi sinh theo bậc', () => {
  const at = { x: 10, y: 10 }, walk = () => true;
  const a = T.spawn({ mob: 'soi_xam', tier: 'thuong', n: 5, r: 3, x: 10, y: 10, eid: 'n1' }, 'mapA', walk);
  assert.equal(a.length, 5); for (const m of a) { assert.ok(Math.abs(m.spawn.x - at.x) <= 3 && Math.abs(m.spawn.y - at.y) <= 3); assert.equal(m.respawnSec, 10); assert.equal(m.edKey, 'mapA|n1'); }
  const b = T.spawn({ mob: 'soi_xam', tier: 'boss', n: 9, r: 5, x: 10, y: 10, eid: 'n2' }, 'mapA', walk);
  assert.equal(b.length, 1, 'Boss đặt từng con'); assert.equal(b[0].respawnSec, 300); assert.equal(b[0].tier, 'boss');
  const c = T.spawn({ mob: 'kim_giap_thien_tuong', tier: 'tg', n: 1, x: 10, y: 10, eid: 'n3' }, 'mapA', walk);
  assert.equal(c.length, 1); assert.equal(c[0].respawnSec, 3600); assert.equal(c[0].isWorldBoss, true);
});
test('mobtier: quái chết hồi sinh sau đúng thời gian của bậc', () => {
  const [m] = T.spawn({ mob: 'soi_xam', tier: 'boss', n: 1, x: 5, y: 5, eid: 'n9' }, 'mapB', () => true);
  m.takeDamage(m.maxHp + 1); assert.equal(m.state, 'dead'); assert.equal(m.respawnIn, 300);
});
test('mobtier: Boss thế giới bị hạ thì nhớ giờ hồi sinh (1 giờ), vào lại bản đồ vẫn còn chết; hết giờ thì báo toàn server', () => {
  T.reset({ storage: null }); let now = 1000000; T.now = () => now; const said = []; T.announce = t => said.push(t);
  const e = { mob: 'kim_giap_thien_tuong', tier: 'tg', n: 1, x: 5, y: 5, eid: 'n3' };
  const [m] = T.spawn(e, 'mapA', () => true); T.killed(m, 'mapA', 'Người Chơi');
  assert.ok(said.some(t => /hạ gục/.test(t) && /Người Chơi/.test(t)));
  now += 60 * 1000; const [m2] = T.spawn(e, 'mapA', () => true); assert.equal(m2.state, 'dead'); assert.ok(Math.abs(m2.respawnIn - 3540) < 1);
  now += 3600 * 1000; T.checkTimers(); assert.ok(said.some(t => /xuất hiện/.test(t)));
  const [m3] = T.spawn(e, 'mapA', () => true); assert.notEqual(m3.state, 'dead');
});
test('mobtier: nhóm cấp trong kho tài nguyên', () => {
  assert.equal(T.band(1), '1–10'); assert.equal(T.band(10), '1–10'); assert.equal(T.band(11), '11–20'); assert.equal(T.band(90), '81–90'); assert.equal(T.band(95), '91+');
});
