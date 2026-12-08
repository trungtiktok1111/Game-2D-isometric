const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const A = G.Anim, E = G.Entities;
let now = 100; const T = (name, fn) => test(name, () => { A.clock = () => now; fn(); });
const mon = () => new E.Monster(G.Data.Monsters.heo_trang, 5, 5);
const eqp = (p, slot, id) => { p.equipment[slot] = { id, dur: 50 }; return p; };

T('dirOf maps the 8 tile facings to 8 distinct screen directions', () => {
  const P = Math.PI, want = [[0, 1], [P / 4, 2], [P / 2, 3], [3 * P / 4, 4], [P, 5], [-3 * P / 4, 6], [-P / 2, 7], [-P / 4, 0]];
  for (const [f, d] of want) assert.equal(A.dirOf(f), d, 'facing ' + f);
  assert.equal(new Set(want.map(w => A.dirOf(w[0]))).size, 8);
});
T('view: west half mirrors, north half shows the back, profile is side=1', () => {
  assert.equal(A.view(0).flip, 1); assert.equal(A.view(4).flip, -1); assert.equal(A.view(3).flip, -1);
  assert.equal(A.view(6).back, true); assert.equal(A.view(2).back, false);
  assert.equal(A.view(0).side, 1); assert.equal(A.view(2).side, 0); assert.equal(A.view(1).side, 0.5);
});
T('dirVec points along the screen direction', () => {
  const e = A.dirVec(0), s = A.dirVec(2), w = A.dirVec(4); assert.ok(e.x > 0 && e.y === 0); assert.ok(s.y > 0 && s.x === 0); assert.ok(w.x < 0);
});
T('state: idle, walk and sit', () => {
  const p = new E.Player(); assert.equal(A.state(p).name, 'idle'); p.setPath([{ x: 3, y: 3 }]); assert.equal(A.state(p).name, 'walk');
  const b = new E.Bot({ name: 'x', tile: { x: 1, y: 1 } }); b.state = 'sit'; assert.equal(A.state(b).name, 'sit');
});
T('attack trigger runs for DUR.attack seconds with progress 0..1 then returns to idle', () => {
  const p = new E.Player(); A.trigger(p, 'attack'); let s = A.state(p); assert.equal(s.name, 'attack'); assert.ok(s.p < 0.05);
  now += A.DUR.attack / 2; s = A.state(p); assert.equal(s.name, 'attack'); assert.ok(Math.abs(s.p - 0.5) < 0.01);
  now += A.DUR.attack; assert.equal(A.state(p).name, 'idle');
});
T('hit overrides attack and walk; cast is its own state', () => {
  const p = new E.Player(); p.setPath([{ x: 3, y: 3 }]); A.trigger(p, 'attack'); A.trigger(p, 'hit'); assert.equal(A.state(p).name, 'hit');
  now += 1; A.trigger(p, 'cast'); assert.equal(A.state(p).name, 'cast');
});
T('monster death: die state progresses, gone after DUR.die, resets on respawn', () => {
  const m = mon(); m.takeDamage(m.hp); let s = A.state(m); assert.equal(s.name, 'die'); assert.equal(s.p, 0);
  now += A.DUR.die / 2; s = A.state(m); assert.ok(Math.abs(s.p - 0.5) < 0.01); assert.equal(s.gone, false);
  now += A.DUR.die; assert.equal(A.state(m).gone, true);
  m.state = 'idle'; m.hp = m.maxHp; assert.equal(A.state(m).name, 'idle'); assert.equal(A.state(m).gone, false);
});
T('monster melee lunge is derived from its attack cooldown', () => {
  const m = mon(); m.state = 'attack'; m.atkCd = 1.2; assert.equal(A.state(m).name, 'attack');
  m.atkCd = 1.2 - 0.2; assert.ok(Math.abs(A.state(m).p - 0.5) < 0.01); m.atkCd = 0.3; assert.equal(A.state(m).name, 'idle');
});
T('bots in fight state loop an attack animation', () => {
  const b = new E.Bot({ name: 'y', tile: { x: 1, y: 1 } }); b.state = 'fight'; assert.equal(A.state(b).name, 'attack');
});
T('knockback offset decays to zero', () => {
  const m = mon(); A.trigger(m, 'hit', { kb: { x: 1, y: 0 } }); assert.ok(A.offset(m).x > 4); now += 0.1; const mid = A.offset(m).x; assert.ok(mid > 0 && mid < 8);
  now += 1; assert.equal(A.offset(m).x, 0);
});
T('corpseAlpha fades to 0', () => { assert.equal(A.corpseAlpha(0), 1); assert.ok(A.corpseAlpha(0.5) < 1 && A.corpseAlpha(0.5) > 0); assert.equal(A.corpseAlpha(1), 0); });
T('look: weapon type, glow and armor follow equipment', () => {
  const p = new E.Player({ name: 'Hero' }); assert.equal(A.look(p).weapon, 'fist');
  eqp(p, 'weapon', 'kiem_kim'); assert.equal(A.look(p).weapon, 'sword'); assert.equal(A.look(p).glow, '#e8e8f0');
  eqp(p, 'weapon', 'dao_tho'); assert.equal(A.look(p).weapon, 'blade'); eqp(p, 'weapon', 'con_hoa'); assert.equal(A.look(p).weapon, 'staff');
  eqp(p, 'weapon', 'kiem_go'); assert.equal(A.look(p).glow, null);
  assert.equal(A.look(p).shoulder, false); eqp(p, 'armor', 'ao_giap'); assert.equal(A.look(p).shoulder, true);
  assert.equal(A.look(p).hat, 0); eqp(p, 'helmet', 'mu_sat'); assert.equal(A.look(p).hat, 3); eqp(p, 'helmet', 'mu_vai'); assert.equal(A.look(p).hat, 1);
  assert.equal(A.look(p).necklace, false); eqp(p, 'necklace', 'day_chuyen_ngoc'); assert.equal(A.look(p).necklace, true);
  eqp(p, 'boots', 'giay_van_ly'); assert.notEqual(A.look(p).boots, A.look(new E.Player()).boots);
});
T('look: bots are deterministic per name and vary across names', () => {
  const mk = n => { const b = new E.Bot({ name: n, tile: { x: 1, y: 1 }, faction: 'Tong' }); b.mounted = false; return b; };
  assert.deepEqual(A.look(mk('Alpha')), A.look(mk('Alpha')));
  const seen = new Set(['A1', 'B2', 'C3', 'D4', 'E5', 'F6', 'G7', 'H8'].map(n => JSON.stringify(A.look(mk(n))))); assert.ok(seen.size >= 5, 'variety ' + seen.size);
});
T('bind: a hit damage event animates attacker and victim, knocking the victim away', () => {
  A.bind(); const p = new E.Player({ tile: { x: 10, y: 10 } }), m = mon(); m.teleport({ x: 11, y: 10 });
  G.Events.emit('damage', { target: m, amount: 5, hit: true, crit: false, source: p });
  assert.equal(A.state(p).name, 'attack'); assert.equal(A.state(m).name, 'hit'); assert.ok(A.offset(m).x > 0 || A.offset(m).y !== 0);
  const m2 = mon(); now += 5; G.Events.emit('damage', { target: m2, amount: 0, hit: false, source: p }); assert.equal(A.state(m2).name, 'idle');
});
T('Figure.human and bodyXform draw every direction x pose x look without throwing', () => {
  const mkCtx = () => new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (typeof t[k] !== 'undefined' ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const looks = [A.look(new E.Player()), A.look(Object.assign(new E.Player(), { mounted: true })), A.look(new E.Bot({ name: 'q', tile: { x: 1, y: 1 } }))];
  for (const L of looks) for (let d = 0; d < 8; d++) for (const name of ['idle', 'walk', 'attack', 'cast', 'hit', 'sit']) for (const p of [0, 0.3, 0.5, 0.9]) G.Figure.human(mkCtx(), L, A.view(d), { name, p }, 3.3);
  for (const name of ['idle', 'walk', 'attack', 'hit', 'die']) for (const p of [0, 0.5, 1]) { const a = G.Figure.bodyXform(mkCtx(), { name, p }, 2, 1.2, 3); assert.ok(a >= 0 && a <= 1); }
});
