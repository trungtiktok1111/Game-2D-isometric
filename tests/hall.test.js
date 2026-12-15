const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, Dl = G.Dialogue, Q = G.Quests, I = G.Inventory, D = G.Data;
const startMap = G.Map.current && G.Map.current.id;   // các test đổi bản đồ hiện hành: trả lại để test khác không bị ảnh hưởng
const lv = (n, sect) => Object.assign(new E.Player({ name: 'Dz' }), { level: n, sect });
const at = (map, p) => { G.Map.load(map); p.mapId = map; return p; };
const finish = (p, id) => { const q = D.Quests[id]; q.objectives.forEach((o, i) => { if (o.type === 'collect') I.add(p, o.item, o.n); else p.quests.active[id].progress[i] = o.n || 1; }); };
const labels = n => n.options.map(o => o.label);
const pick = (p, node, re) => { const i = node.options.findIndex(o => re.test(o.label)); assert.ok(i >= 0, 'no option ' + re + ' in ' + JSON.stringify(labels(node))); return Dl.choose('chuong_mon', node.id, i, p); };

test('sect master in town still lists the sects to join (unchanged)', () => {
  const p = at('duongchau', lv(20, null)), n = Dl.open('chuong_mon', p);
  assert.equal(n.options.filter(o => /^sect:/.test(o.action || '')).length, 10);
});
test('sect master on his own mountain greets his disciple and no longer offers to swap sects', () => {
  const p = at('son_mon_vo_dang', lv(20, 'vodang')), n = Dl.open('chuong_mon', p);
  assert.match(n.text, /Võ Đang/); assert.ok(!n.options.some(o => /^sect:/.test(o.action || '')), 'no accidental sect change here');
  assert.ok(labels(n).some(l => /Sư Môn/.test(l)));
});
test('the daily sect order can be taken, tracked and handed in on the mountain', () => {
  const p = at('son_mon_cai_bang', lv(20, 'caibang')); let n = Dl.open('chuong_mon', p);
  n = pick(p, n, /\[Ngày\] Nhận/); assert.equal(Q.status(p, 'd_3'), 'active'); assert.match(n.text, /nhận nhiệm vụ/i);
  n = Dl.open('chuong_mon', p); assert.ok(labels(n).some(l => /Đang làm/.test(l)));
  finish(p, 'd_3'); n = Dl.open('chuong_mon', p); const exp = p.exp, lu = p.wallet.luong; n = pick(p, n, /Trả/);
  assert.equal(Q.status(p, 'd_3'), 'done'); assert.ok(p.wallet.luong > lu); assert.ok(p.exp !== exp || p.level > 20);
  assert.equal(Q.status(p, 'd_3'), 'done', 'once a day');
});
test('the order given on the mountain is the same one Quan Sư tracks (one daily, two places)', () => {
  const p = at('son_mon_thieu_lam', lv(20, 'thieulam')); pick(p, Dl.open('chuong_mon', p), /\[Ngày\] Nhận/);
  assert.ok(Q.offered(p, 'quan_su').includes('d_3')); assert.ok(Q.offered(p, 'chuong_mon').includes('d_3'));
});
test('blessing: pay Ngân Lượng for a 30-minute sect buff, not stackable, refused when poor', () => {
  const p = at('son_mon_nga_mi', lv(30, 'nga_mi')); p.wallet.luong = 100; let n = pick(p, Dl.open('chuong_mon', p), /Truyền công/);
  assert.match(n.text, /không đủ|chưa đủ/i); assert.equal(p.buffs.length, 0);
  p.wallet.luong = 50000; const before = p.wallet.luong; n = pick(p, Dl.open('chuong_mon', p), /Truyền công/);
  const b = p.buffs.find(x => x.id === 'sect_blessing'); assert.ok(b && b.atk > 0 && b.def > 0 && b.remaining >= 1700); assert.ok(p.wallet.luong < before);
  const after = p.wallet.luong; pick(p, Dl.open('chuong_mon', p), /Truyền công/); assert.equal(p.buffs.filter(x => x.id === 'sect_blessing').length, 1); assert.ok(p.wallet.luong < after + 1, 'renewing just resets the timer');
});
test('treasury: disciples buy potions here at a discount, paid in Ngân Lượng', () => {
  const p = at('son_mon_duong_mon', lv(25, 'duongmon')); p.wallet.luong = 100000; const full = D.Items.hp_potion.price * 20;
  const n = pick(p, Dl.open('chuong_mon', p), /Kim Sang Dược/); assert.equal(I.count(p, 'hp_potion') >= 20, true);
  const paid = 100000 - p.wallet.luong; assert.ok(paid > 0 && paid < full, `discounted: ${paid} < ${full}`);
  p.wallet.luong = 1; const c = I.count(p, 'hp_potion'); pick(p, Dl.open('chuong_mon', p), /Kim Sang Dược/); assert.equal(I.count(p, 'hp_potion'), c, 'nothing without money');
});
test('the master reports how far the disciple has come in his sect arts', () => {
  const p = at('son_mon_ngu_doc', lv(35, 'ngudoc')), n = Dl.open('chuong_mon', p); const N = D.Sects.ngudoc.skills.length; assert.ok(n.text.includes(`0/${N}`), n.text);
  G.Skills.learn(p, D.Sects.ngudoc.skills[0]); assert.ok(Dl.open('chuong_mon', p).text.includes(`1/${N}`));
});
test('(cleanup) restore the map that was loaded before these tests', () => { if (startMap) G.Map.load(startMap); });
