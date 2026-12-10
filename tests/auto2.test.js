const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const E = G.Entities, C = G.Combat, A = G.Auto, I = G.Inventory;
const fake = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; } }; };
const ctxFor = p => ({ player: p, monsters: [], drops: [] });
const reset = () => { G.Map.load('huongthuy'); Object.assign(C.state, { auto: true, target: null, potCd: 0, hpPct: undefined, mpPct: 0 }); A.cfg = A.fresh(); A.reset(); };

test('auto: the configuration survives save and load, and comes back switched off', () => {
  const p = new E.Player({ name: 'Trung' }); A.cfg = A.fresh(); Object.assign(A.cfg, { on: true, goal: 'farm', farmMap: 'sa_mac', stopLevel: 60, hpPct: 65 }); A.cfg.jobs.forge = false; p.autoCfg = A.cfg;
  const st = fake(); G.Save.save(p, st); const q = G.Save.load(st);
  assert.equal(q.autoCfg.goal, 'farm'); assert.equal(q.autoCfg.farmMap, 'sa_mac'); assert.equal(q.autoCfg.stopLevel, 60); assert.equal(q.autoCfg.hpPct, 65); assert.equal(q.autoCfg.jobs.forge, false); assert.equal(q.autoCfg.on, false);
});
test('auto: a save from before this feature loads with default settings', () => {
  const p = new E.Player({ name: 'Cu' }); const st = fake(); G.Save.save(p, st); const raw = JSON.parse(st.getItem(G.Save.KEY)); delete raw.autoCfg; st.setItem(G.Save.KEY, JSON.stringify(raw));
  assert.deepEqual(G.Save.load(st).autoCfg, A.fresh());
});
test('combat: potions use the configured thresholds, and mana potions only when asked for', () => {
  reset(); const p = new E.Player(); p.level = 20; I.add(p, 'hp_potion', 5); I.add(p, 'mp_potion', 5);
  p.hp = p.maxHp() * 0.45; p.mp = p.maxMp() * 0.1; C.state.hpPct = 0.35; C.tick(0.1, ctxFor(p));
  assert.equal(I.count(p, 'hp_potion'), 5, '45% is above a 35% threshold'); assert.equal(I.count(p, 'mp_potion'), 5, 'mana potions are off by default');
  C.state.potCd = 0; C.state.hpPct = 0.5; C.tick(0.1, ctxFor(p)); assert.equal(I.count(p, 'hp_potion'), 4, '45% is below 50%');
  C.state.potCd = 0; p.hp = p.maxHp(); C.state.mpPct = 0.25; C.tick(0.1, ctxFor(p)); assert.equal(I.count(p, 'mp_potion'), 4, 'mana below 25% drinks a mana potion');
});
test('combat: with autopilot on, potions are drunk even when the plain auto-fight switch is off', () => {
  reset(); const p = new E.Player(); p.level = 20; I.add(p, 'hp_potion', 3); C.state.auto = false; p.hp = p.maxHp() * 0.2; A.cfg.on = true; C.tick(0.1, ctxFor(p)); A.cfg.on = false;
  assert.equal(I.count(p, 'hp_potion'), 2);
});
test('keeping gear: a ring is compared with the weaker ring slot, copies are not kept twice, set pieces are kept once', () => {
  const p = new E.Player(); p.level = 30; const it = id => G.Data.Items[id];
  p.equipment.ring1 = { id: 'nhan_bac', dur: 50 }; p.equipment.ring2 = null;
  assert.equal(C.worthKeeping(p, it('nhan_dong'), 0), true, 'any ring beats an empty ring slot');
  p.equipment.ring2 = { id: 'nhan_bac', dur: 50 }; assert.equal(C.worthKeeping(p, it('nhan_dong'), 0), false, 'a weaker ring than both worn ones is junk');
  const piece = Object.values(G.Data.Items).find(x => x.set); assert.equal(C.worthKeeping(p, piece, 0), true); assert.equal(C.worthKeeping(p, piece, 1), false, 'second copy is junk');
  assert.equal(C.worthKeeping(p, it('nhan_bac')), false, 'default counts what you already wear');
});
test('auto: dying three times at the chosen farm map switches the goal back to free; boss deaths put the boss on cooldown', () => {
  reset(); A.cfg.on = true; A.cfg.goal = 'farm'; A.st.cur = { kind: 'grind', map: 'thanhthanh' };
  for (let i = 0; i < 3; i++) G.Events.emit('playerDied', {}); assert.equal(A.cfg.goal, 'free');
  A.cfg.goal = 'boss'; A.st.cur = { kind: 'boss', map: 'bacthaonguyen', boss: 'hac_phong', goal: true };
  G.Events.emit('playerDied', {}); G.Events.emit('playerDied', {}); assert.equal(A.cfg.goal, 'free'); assert.ok(A.st.bossCd.hac_phong > A.st.clock); A.cfg.on = false;
});
test('auto: the free goal does not walk away from a boss it is already fighting just because HP dipped below the start threshold', () => {
  reset(); const p = new E.Player(); p.level = 40; p.sect = 'vodang'; p.wallet.luong = 0; I.add(p, 'hp_potion', 30); G.Map.load('bacthaonguyen');
  G.Boss.spawn('bacthaonguyen'); const S = { player: p, mapId: 'bacthaonguyen', monsters: [G.Boss.entity], bots: [] };
  A.st.cur = { kind: 'boss', map: 'bacthaonguyen', boss: 'hac_phong' }; p.hp = p.maxHp() * 0.5;
  assert.equal(A.activity(S).kind, 'boss', 'keeps fighting at 50% HP'); p.hp = p.maxHp() * 0.2; assert.notEqual(A.activity(S).kind, 'boss', 'retreats below 30%');
});
test('auto: bag-full trips are rate limited so a full bag does not make it shuttle to town forever', () => {
  reset(); const p = new E.Player(); p.level = 30; p.sect = 'vodang'; I.add(p, 'hp_potion', 80); for (let i = 0; i < p.inventory.length; i++) if (!p.inventory[i]) p.inventory[i] = { id: 'nhan_dong', qty: 1, dur: 50 };
  A.st.clock = 5000; const S = { player: p, mapId: 'huongthuy', monsters: [], bots: [] };
  assert.equal(A.activity(S).why, 'dọn túi'); A.st.optCd = 5900; assert.notEqual(A.activity(S).why, 'dọn túi');
});
test('input: Tự Động Hành Trình has its own rebindable hotkey', () => {
  const In = G.Input; assert.equal(In.actionFor('KeyU'), 'autopilot'); assert.ok(In.LABELS.autopilot);
});
