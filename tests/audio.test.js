const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const A = G.Audio, E = G.Entities;
let tt = 1e6; const rec = () => { const got = []; A.setSink(s => got.push(s)); A.setClock(() => (tt += 1)); return got; };

test('every named sfx has at least one tone with sane parameters', () => {
  assert.ok(A.names().length >= 20);
  for (const n of A.names()) { const t = A.spec(n); assert.ok(Array.isArray(t) && t.length >= 1, n); for (const x of t) { assert.ok(x.dur > 0 && x.dur < 3, n + ' dur'); assert.ok(x.vol > 0 && x.vol <= 1, n + ' vol'); assert.ok(x.f0 > 20 || x.noise, n + ' freq'); } }
});
test('mute and zero volume silence everything; sfx volume scales gain', () => {
  const got = rec(); A.setSettings({ master: 1, sfx: 1, music: 0.5, muted: false }); A.play('hit'); const loud = got[0].gain; assert.ok(loud > 0);
  got.length = 0; A.setSettings({ sfx: 0.5 }); A.play('hit'); assert.ok(got[0].gain < loud);
  got.length = 0; A.setSettings({ muted: true }); A.play('hit'); assert.equal(got.length, 0);
  A.setSettings({ muted: false, sfx: 0 }); A.play('hit'); assert.equal(got.length, 0);
  A.setSettings({ sfx: 1 }); assert.throws(() => A.play('khong-co'), /unknown sfx/);
});
test('settings are clamped and survive a failing localStorage', () => {
  A.setSettings({ master: 7, sfx: -2 }); assert.equal(A.settings().master, 1); assert.equal(A.settings().sfx, 0); A.setSettings({ master: 0.8, sfx: 0.9, music: 0.4, muted: false });
  const old = globalThis.localStorage; globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  try { A.saveSettings(); A.loadSettings(); assert.equal(A.settings().master, 0.8); } finally { if (old === undefined) delete globalThis.localStorage; else globalThis.localStorage = old; }
});
test('settings round-trip through storage', () => {
  const store = {}; const old = globalThis.localStorage; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } };
  try { A.setSettings({ master: 0.3, sfx: 0.6, music: 0.2, muted: true }); A.saveSettings(); A.setSettings({ master: 1, sfx: 1, music: 1, muted: false }); A.loadSettings(); assert.deepEqual(A.settings(), { master: 0.3, sfx: 0.6, music: 0.2, muted: true }); store['vltk_demo_audio'] = '{bad'; A.loadSettings(); assert.equal(A.settings().master, 0.3); }
  finally { if (old === undefined) delete globalThis.localStorage; else globalThis.localStorage = old; A.setSettings({ master: 1, sfx: 1, music: 0.5, muted: false }); }
});
test('game events map to sounds', () => {
  const got = rec(); const m = new E.Monster(G.Data.Monsters.heo_trang, 8, 8), p = new E.Player({ tile: { x: 7, y: 8 } });
  const names = () => got.map(x => x.name);
  G.Events.emit('damage', { target: m, amount: 5, hit: true, crit: false, source: p }); assert.ok(names().includes('hit'));
  got.length = 0; G.Events.emit('damage', { target: m, amount: 15, hit: true, crit: true, source: p }); assert.ok(names().includes('crit'));
  got.length = 0; G.Events.emit('damage', { target: m, amount: 0, hit: false, source: p }); assert.ok(names().includes('miss'));
  got.length = 0; G.Events.emit('damage', { target: p, amount: 4, hit: true, source: m }); assert.ok(names().includes('hurt'));
  got.length = 0; G.Events.emit('levelup', { level: 3 }); assert.ok(names().includes('levelup'));
  got.length = 0; G.Events.emit('itemPicked', { item: 'hp_potion', qty: 1 }); assert.ok(names().includes('pickup'));
  got.length = 0; G.Events.emit('monsterKilled', { monster: m, exp: 3 }); assert.ok(names().includes('kill'));
  got.length = 0; G.Events.emit('playerDied', {}); assert.ok(names().includes('death'));
  got.length = 0; G.Events.emit('bossAoe', { tile: { x: 1, y: 1 } }); assert.ok(names().includes('bossAoe'));
  got.length = 0; G.Events.emit('bossKilled', {}); assert.ok(names().includes('fanfare'));
  got.length = 0; G.Events.emit('siegeStarted', {}); assert.ok(names().includes('horn'));
  got.length = 0; G.Events.emit('buff', { id: 'chung_10' }); assert.ok(names().includes('buff'));
  got.length = 0; G.Events.emit('bagFull', {}); assert.ok(names().includes('error'));
});
test('skill sound follows the element; same-sound spam is rate limited', () => {
  const got = rec(), T = (tt += 1000); A.setClock(() => T);
  G.Events.emit('skillUsed', { id: 'dao_10', target: null }); assert.ok(got.length >= 1); assert.equal(got[0].name, 'skill_' + G.Data.Skills.dao_10.element);
  got.length = 0; for (let i = 0; i < 20; i++) A.play('hit'); assert.ok(got.length <= 2, 'throttled at identical timestamps');
  A.setClock(() => T + 1); got.length = 0; A.play('hit'); assert.equal(got.length, 1);
});
test('music: deterministic melody per map kind, notes stay in the pentatonic scale', () => {
  for (const k of ['town', 'field', 'boss']) {
    const a = A.melody(k), b = A.melody(k); assert.deepEqual(a, b); assert.ok(a.length >= 16, k);
    for (const n of a) { assert.ok(n.dur > 0); assert.ok(n.midi === null || (n.midi >= 40 && n.midi <= 96)); if (n.midi !== null) assert.ok(A.PENTA.includes(((n.midi % 12) + 12 - A.ROOT % 12) % 12), 'midi ' + n.midi + ' in scale'); }
  }
  assert.notDeepEqual(A.melody('town'), A.melody('boss'));
  assert.equal(A.kindFor({ safe: true }, false), 'town'); assert.equal(A.kindFor({ safe: false }, false), 'field'); assert.equal(A.kindFor({ safe: false }, true), 'boss');
  assert.ok(Math.abs(A.midiToHz(69) - 440) < 1e-9);
});
test('music scheduler only plays when unlocked and not muted', () => {
  const got = rec(); A.setSettings({ muted: false, music: 0.5 }); A.setMusic('field'); A.tick(1); assert.equal(got.filter(x => x.music).length, 0, 'no context yet -> silent');
  A.setClock(() => 200); A._forceUnlocked(true); A.setMusic('field'); A.tick(0.5); A.tick(3); assert.ok(got.filter(x => x.music).length >= 1);
  const n = got.length; A.setSettings({ muted: true }); A.tick(5); assert.equal(got.length, n); A.setSettings({ muted: false }); A._forceUnlocked(false);
});
test('no AudioContext available: everything is a safe no-op', () => { A.setSink(null); A._forceUnlocked(false); A.play('hit'); A.tick(1); A.unlock(); assert.ok(true); });
