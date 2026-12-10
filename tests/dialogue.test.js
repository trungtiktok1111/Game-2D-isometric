const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const D = G.Dialogue, E = G.Entities;
const mk = lv => new E.Player({ level: lv });
const fill = p => { for (let i = 0; i < 36; i++) p.inventory[i] = { id: 'huyen_tinh', qty: 99 }; };
test('open returns node with options for every npc', () => {
  for (const id of Object.keys(G.Data.Npcs)) { const n = D.open(id, mk(1)); assert.ok(n.text.length > 0); assert.ok(n.options.length >= 2); assert.equal(n.npc, id); }
});
test('last option ends the conversation', () => {
  const n = D.open('chuong_quay'); assert.equal(D.choose('chuong_quay', n.id, n.options.length - 1, mk(1)), null);
});
test('option with next navigates; with action emits event and ends', () => {
  const got = []; const f = a => got.push(a); G.Events.on('dialogueAction', f);
  const n = D.open('chuong_quay'); const i = n.options.findIndex(o => o.action === 'openShop'); assert.ok(i >= 0);
  assert.equal(D.choose('chuong_quay', n.id, i, mk(1)), null); G.Events.off('dialogueAction', f); assert.equal(got[0].action, 'openShop');
  const le = D.open('le_quan'); const j = le.options.findIndex(o => o.next); assert.ok(le.options[j]); assert.ok(D.choose('le_quan', le.id, j, mk(1)).options.length > 0);
});
test('milestone needs level', () => {
  const p = mk(59); assert.deepEqual(D.claimMilestone(p, 60), { ok: false, reason: 'level' });
});
test('milestone claimed once, grants money', () => {
  const p = mk(60); const before = p.wallet.luong; const r = D.claimMilestone(p, 60);
  assert.equal(r.ok, true); assert.ok(p.wallet.luong > before); assert.deepEqual(p.milestonesClaimed, [60]);
  assert.equal(D.claimMilestone(p, 60).reason, 'claimed'); assert.equal(D.claimMilestone(p, 61).reason, 'unknown');
});
test('milestone with full bag is not consumed and can be retried', () => {
  const p = mk(60); fill(p); const luong = p.wallet.luong; const snap = JSON.stringify(p.inventory);
  assert.equal(D.claimMilestone(p, 60).reason, 'bagFull'); assert.deepEqual(p.milestonesClaimed, []); assert.equal(p.wallet.luong, luong); assert.equal(JSON.stringify(p.inventory), snap);
  p.inventory[0] = null; p.inventory[1] = null; assert.equal(D.claimMilestone(p, 60).ok, true);
});
test('claim via dialogue action returns a result node', () => {
  const p = mk(60); const le = D.open('le_quan'); let node = le, idx = node.options.findIndex(o => o.label.includes('Lv60'));
  if (idx < 0) { const j = node.options.findIndex(o => o.next); node = D.choose('le_quan', node.id, j, p); idx = node.options.findIndex(o => o.label.includes('Lv60')); }
  assert.ok(idx >= 0); const res = D.choose('le_quan', node.id, idx, p); assert.ok(res && res.text.length); assert.ok(p.milestonesClaimed.includes(60));
});
test('guideFor picks bracket', () => {
  assert.equal(D.guideFor(25).from, 20); assert.equal(D.guideFor(25).to, 30); assert.equal(D.guideFor(1).from, 10); assert.equal(D.guideFor(99).from, 90);
});
