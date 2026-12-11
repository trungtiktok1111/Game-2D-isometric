const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, Q = G.Quests, D = G.Data;
const lv = (n) => { const p = new E.Player({ tile: { x: 10, y: 20 } }); p.level = n; G.Main = { state: { player: p } }; return p; };
const kill = (id, p) => G.Events.emit('monsterKilled', { monster: new E.Monster(D.Monsters[id], 1, 1), exp: 1 });
const complete = (p, id) => { assert.equal(Q.accept(p, id).ok, true, 'accept ' + id); const need = Q.progress(p, id); return need; };
const finish = (p, id) => { for (const o of D.Quests[id].objectives) { if (o.type === 'kill') for (let i = 0; i < o.n; i++) kill(o.monster || 'heo_trang', p); else if (o.type === 'visit') G.Events.emit('mapEntered', { map: o.map }); else if (o.type === 'boss') G.Events.emit('bossKilled', { contributions: { [p.name]: 100 }, boss: { def: D.Bosses[o.boss] } }); else if (o.type === 'collect') G.Inventory.add(p, o.item, o.n); else if (o.type === 'sect') G.Sects.join(p, 'thieulam'); else if (o.type === 'level') p.level = Math.max(p.level, o.n); } };

test('quest data: chain of 19, three dailies, every reference exists and the chain only goes forward', () => {
  const ids = Object.keys(D.Quests).filter(i => !/^e_/.test(i)); /* e_*: nhiệm vụ khám phá, có test riêng */ const chain = ids.filter(i => !D.Quests[i].daily); assert.equal(chain.length, 19); assert.equal(ids.filter(i => D.Quests[i].daily).length, 3);
  let prevLv = 0;
  for (const id of chain) { const q = D.Quests[id]; assert.ok(q.name && q.desc, id); assert.ok(q.minLevel >= prevLv, id + ' level order'); prevLv = q.minLevel; if (q.after) assert.ok(D.Quests[q.after], id + ' after'); assert.ok(q.objectives.length >= 1);
    for (const o of q.objectives) { assert.ok(['kill', 'collect', 'visit', 'sect', 'boss', 'level'].includes(o.type), id + ' type ' + o.type); if (o.monster) assert.ok(D.Monsters[o.monster], o.monster); if (o.map) assert.ok(D.Maps[o.map], o.map); if (o.item) assert.ok(D.Items[o.item], o.item); if (o.boss) assert.ok(D.Bosses[o.boss], o.boss); }
    for (const [item] of q.reward.items || []) assert.ok(D.Items[item], id + ' reward ' + item); assert.ok(q.reward.exp > 0 && q.reward.luong > 0, id + ' reward'); }
  assert.equal(chain.filter(i => !D.Quests[i].after).length, 1, 'one starting quest');
});
test('accept: level gate, prerequisite gate, no double accept, unknown id', () => {
  const p = lv(1); assert.equal(Q.accept(p, 'nope').reason, 'unknown'); assert.equal(Q.status(p, 'q01'), 'available'); assert.equal(Q.status(p, 'q02'), 'locked'); assert.equal(Q.accept(p, 'q02').reason, 'locked');
  assert.equal(Q.accept(p, 'q01').ok, true); assert.equal(Q.accept(p, 'q01').reason, 'active'); assert.equal(Q.status(p, 'q01'), 'active');
  const low = lv(1); low.quests.done.push('q01', 'q02', 'q03'); assert.equal(Q.accept(low, 'q04').reason, 'level');
});
test('kill progress counts only matching monsters of active quests, capped, and becomes ready', () => {
  const p = lv(1); kill('heo_trang', p); Q.accept(p, 'q01'); assert.equal(Q.progress(p, 'q01')[0].cur, 0, 'kills before accepting do not count');
  Q.accept(p, 'q01'); kill('soi_xam', p); assert.equal(Q.progress(p, 'q01')[0].cur, 0, 'wrong monster'); for (let i = 0; i < 4; i++) kill('heo_trang', p); assert.equal(Q.progress(p, 'q01')[0].cur, 4); assert.equal(Q.status(p, 'q01'), 'active');
  for (let i = 0; i < 9; i++) kill('heo_trang', p); assert.equal(Q.progress(p, 'q01')[0].cur, 6, 'capped at need'); assert.equal(Q.status(p, 'q01'), 'ready');
});
test('turn in: rewards granted once, next quest unlocks, bag-full rolls back', () => {
  const p = lv(1); Q.accept(p, 'q01'); assert.equal(Q.turnIn(p, 'q01').reason, 'notReady'); finish(p, 'q01'); const gold = p.wallet.luong, q1 = D.Quests.q01.reward;
  const r = Q.turnIn(p, 'q01'); assert.equal(r.ok, true); assert.equal(p.wallet.luong, gold + q1.luong); assert.ok(p.exp > 0 || p.level > 1); assert.equal(Q.status(p, 'q01'), 'done'); assert.equal(Q.status(p, 'q02'), 'available'); assert.equal(Q.turnIn(p, 'q01').reason, 'notActive');
  const full = lv(1); Q.accept(full, 'q01'); finish(full, 'q01'); full.inventory = full.inventory.map((_, i) => ({ id: 'kiem_go', qty: 1, dur: 10 })); const g2 = full.wallet.luong; const r2 = Q.turnIn(full, 'q01'); assert.equal(r2.reason, 'bagFull'); assert.equal(full.wallet.luong, g2); assert.equal(Q.status(full, 'q01'), 'ready');
});
test('collect, level, sect, visit and boss objectives', () => {
  const p = lv(10); p.quests.done.push('q01', 'q02'); Q.accept(p, 'q03'); for (let i = 0; i < 8; i++) kill('gau_meo', p); assert.equal(Q.status(p, 'q03'), 'active', 'still needs the item'); G.Inventory.add(p, 'manh_sach_ren', 2); assert.equal(Q.status(p, 'q03'), 'ready'); assert.equal(Q.turnIn(p, 'q03').ok, true);
  Q.accept(p, 'q04'); assert.equal(Q.status(p, 'q04'), 'active'); G.Sects.join(p, 'thieulam'); assert.equal(Q.status(p, 'q04'), 'ready');
  const v = lv(45); v.quests.done.push(...Object.keys(D.Quests).filter(i => !D.Quests[i].daily && D.Quests[i].minLevel < 40)); Q.accept(v, 'q09'); G.Events.emit('mapEntered', { map: 'duongchau' }); assert.equal(Q.progress(v, 'q09')[0].cur, 0); G.Events.emit('mapEntered', { map: 'thanhthanh' }); assert.equal(Q.progress(v, 'q09')[0].cur, 1);
  const b = lv(35); b.quests.done.push('q01', 'q02', 'q03', 'q04', 'q05', 'q06'); Q.accept(b, 'q07'); G.Events.emit('bossKilled', { contributions: {}, boss: { def: D.Bosses.hac_phong } }); assert.equal(Q.status(b, 'q07'), 'active', 'no contribution = no credit');
  G.Events.emit('bossKilled', { contributions: { [b.name]: 50 }, boss: { def: D.Bosses.thanh_thanh } }); assert.equal(Q.status(b, 'q07'), 'active', 'wrong boss'); G.Events.emit('bossKilled', { contributions: { [b.name]: 50 }, boss: { def: D.Bosses.hac_phong } }); assert.equal(Q.status(b, 'q07'), 'ready');
});
test('daily quests: repeatable next day only; the sect duty needs a sect', () => {
  const p = lv(12); let day = '2026-12-08'; Q.today = () => day; const fin = id => { const q = D.Quests[id]; q.objectives.forEach((o, i) => { if (o.type === 'collect') G.Inventory.add(p, o.item, o.n); else p.quests.active[id].progress[i] = o.n || 1; }); };
  assert.equal(Q.accept(p, 'd_1').ok, true); fin('d_1'); assert.equal(Q.turnIn(p, 'd_1').ok, true);
  assert.equal(Q.status(p, 'd_1'), 'done'); assert.equal(Q.accept(p, 'd_1').reason, 'doneToday'); day = '2026-12-09'; assert.equal(Q.status(p, 'd_1'), 'available'); assert.equal(Q.accept(p, 'd_1').ok, true);
  const n = lv(12); assert.equal(Q.accept(n, 'd_3').reason, 'sect', 'sect daily needs a sect');
});
test('abandon resets progress and tracked() lists active quests with progress text', () => {
  const p = lv(1); Q.accept(p, 'q01'); kill('heo_trang', p); kill('heo_trang', p); const t = Q.tracked(p); assert.equal(t.length, 1); assert.ok(/2\/6/.test(t[0].text), t[0].text); assert.equal(t[0].ready, false);
  assert.equal(Q.abandon(p, 'q01').ok, true); assert.equal(Q.status(p, 'q01'), 'available'); Q.accept(p, 'q01'); assert.equal(Q.progress(p, 'q01')[0].cur, 0);
  finish(p, 'q01'); assert.equal(Q.tracked(p)[0].ready, true);
});
test('quests survive save/load; corrupt quest data is reset', () => {
  const p = lv(5); Q.accept(p, 'q01'); kill('heo_trang', p); p.quests.done.push('zz'); const store = {}, st = { setItem: (k, v) => { store[k] = v; }, getItem: k => store[k] || null, removeItem: k => delete store[k] };
  G.Save.save(p, st); const q = G.Save.load(st); assert.equal(Q.progress(q, 'q01')[0].cur, 1); assert.ok(!q.quests.done.includes('zz'), 'unknown quest ids dropped');
  const o = JSON.parse(store[G.Save.KEY]); o.quests = 'bad'; store[G.Save.KEY] = JSON.stringify(o); const r = G.Save.load(st); assert.deepEqual(r.quests, { done: [], active: {}, daily: {} });
});
test('quest master NPC: dialogue shows quests, accepts and turns in', () => {
  assert.ok(D.Maps.duongchau.npcs.some(n => n.id === 'quan_su')); assert.ok(D.Npcs.quan_su);
  const p = lv(1); let n = G.Dialogue.open('quan_su', p); assert.ok(n && n.options.some(o => /Nhập Giang Hồ/.test(o.label)));
  const idx = n.options.findIndex(o => o.action === 'q:accept:q01'); assert.ok(idx >= 0); let r = G.Dialogue.choose('quan_su', n.id, idx, p, p); assert.equal(Q.status(p, 'q01'), 'active'); assert.ok(/nhận/i.test(r.text));
  n = G.Dialogue.choose('quan_su', r.id, 0, p); assert.ok(n.options.some(o => /Đang làm/.test(o.label))); finish(p, 'q01'); n = G.Dialogue.open('quan_su', p); const ti = n.options.findIndex(o => o.action === 'q:turnin:q01'); assert.ok(ti >= 0);
  r = G.Dialogue.choose('quan_su', n.id, ti, p); assert.equal(Q.status(p, 'q01'), 'done'); assert.ok(/Hoàn thành|phần thưởng/i.test(r.text));
});
