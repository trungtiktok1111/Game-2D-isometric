const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const A = G.Anim, F = G.Figure, E = G.Entities, S = G.Data.Skills;
let now = 1000; const T = (name, fn) => test(name, () => { A.clock = () => now; fn(); });
const advance = s => { now += s; };
const proxy = log => new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (typeof t[k] !== 'undefined' ? t[k] : (...a) => { log.push(k + ':' + a.map(x => typeof x === 'number' ? x.toFixed(1) : '').join(',')); }), set: (t, k, v) => { t[k] = v; return true; } });
const sig = (fn) => { const log = []; fn(proxy(log)); return log.join('|'); };

T('every skill maps to a known move; each weapon family shows many different moves', () => {
  for (const id of Object.keys(S)) assert.ok(A.MOVES[A.moveFor(S[id])], id + ' -> ' + A.moveFor(S[id]));
  for (const w of ['dao', 'quyen', 'con']) { const set = new Set(Object.values(S).filter(s => s.weapon === w).map(s => A.moveFor(s))); assert.ok(set.size >= 5, w + ' has ' + set.size + ' moves'); }
  assert.ok(Object.values(S).filter(s => s.weapon === 'chung').every(s => A.MOVES[A.moveFor(s)].cast), 'chung skills are cast poses');
  assert.equal(A.moveFor('dao_30'), A.moveFor(S.dao_30), 'accepts an id or a definition');
});
T('every move has keyframes in Figure and finite pose values for the whole 0..1 range', () => {
  for (const name of Object.keys(A.MOVES)) for (let p = 0; p <= 1.0001; p += 0.05) {
    const P = F.params({ name: A.MOVES[name].cast ? 'cast' : 'attack', p: Math.min(1, p), move: name }, 1);
    for (const k of ['aaNear', 'aaFar', 'weaponTh', 'lunge', 'tilt', 'lift', 'turn']) assert.ok(Number.isFinite(P[k]), `${name}.${k} @${p}`);
  }
});
T('moves look different: slash vs thrust vs overhead vs palm', () => {
  const at = (m, p) => F.params({ name: 'attack', p, move: m }, 1);
  assert.notEqual(at('slash', 0.35).aaNear.toFixed(2), at('thrust', 0.35).aaNear.toFixed(2)); assert.notEqual(at('thrust', 0.5).lunge.toFixed(1), at('slash', 0.5).lunge.toFixed(1));
  assert.ok(at('overhead', 0.35).aaNear > 2.8, 'overhead raises the arm'); assert.ok(at('palm', 0.5).aaFar > 1, 'palm pushes with both hands'); assert.ok(at('punch', 0.45).aaFar < 0.5, 'a punch uses one arm');
  assert.ok(at('leap', 0.5).lift > 6, 'leap leaves the ground'); assert.ok(Math.abs(at('spin', 0.5).turn) > 1, 'spin turns the body');
});
T('basic attacks cycle a three-hit combo per weapon and restart after a pause', () => {
  const p = new E.Player(); const seq = []; for (let i = 0; i < 4; i++) { A.trigger(p, 'attack', { weapon: 'blade' }); seq.push(A.state(p).move); advance(0.6); }
  assert.deepEqual(seq.slice(0, 3), A.COMBO.blade); assert.equal(seq[3], A.COMBO.blade[0], 'loops');
  A.trigger(p, 'attack', { weapon: 'blade' }); advance(0.5); A.trigger(p, 'attack', { weapon: 'blade' }); advance(3); A.trigger(p, 'attack', { weapon: 'blade' }); assert.equal(A.state(p).move, A.COMBO.blade[0], 'combo resets');
  assert.ok(A.COMBO.fist.concat(A.COMBO.staff, A.COMBO.sword).every(m => A.MOVES[m]));
});
T('state reports the move and lasts that move duration', () => {
  const p = new E.Player(); A.trigger(p, 'attack', { move: 'flurry' }); let s = A.state(p); assert.equal(s.name, 'attack'); assert.equal(s.move, 'flurry');
  advance(A.MOVES.flurry.dur * 0.5); s = A.state(p); assert.ok(Math.abs(s.p - 0.5) < 0.02); advance(A.MOVES.flurry.dur); assert.equal(A.state(p).name, 'idle');
  A.trigger(p, 'attack', { move: 'point' }); assert.equal(A.state(p).name, 'cast', 'cast-type moves use the cast state');
});
T('events: a skill plays its own move once, even when it hits several monsters', () => {
  const p = new E.Player({ tile: { x: 7, y: 8 } }); G.Main = { state: { player: p } }; advance(5);
  const m1 = new E.Monster(G.Data.Monsters.heo_trang, 8, 8), m2 = new E.Monster(G.Data.Monsters.heo_trang, 9, 8), sk = S.dao_30;
  G.Events.emit('skillUsed', { id: sk.id, target: m1 }); const first = p.anim.atkAt || p.anim.castAt; assert.equal(A.state(p).move, A.moveFor(sk));
  advance(0.1); G.Events.emit('damage', { target: m1, amount: 9, hit: true, skill: sk, source: p }); G.Events.emit('damage', { target: m2, amount: 9, hit: true, skill: sk, source: p });
  assert.equal(A.state(p).move, A.moveFor(sk)); assert.equal(p.anim.atkAt, first, 'not restarted by AoE damage events');
  advance(2); G.Events.emit('damage', { target: m1, amount: 3, hit: true, skill: null, source: p }); assert.ok(A.COMBO.fist.includes(A.state(p).move) || A.COMBO.sword.includes(A.state(p).move), 'plain hit = combo move');
});
T('events: attacker and the monster it hits turn to face each other', () => {
  const p = new E.Player({ tile: { x: 10, y: 10 } }), m = new E.Monster(G.Data.Monsters.soi_xam, 10, 13); G.Main = { state: { player: p } };
  G.Events.emit('damage', { target: m, amount: 5, hit: true, skill: null, source: p });
  assert.ok(Math.abs(p.facing - Math.PI / 2) < 1e-6, 'player faces +y'); assert.ok(Math.abs(m.facing + Math.PI / 2) < 1e-6, 'monster faces the player');
});
T('a monster that is attacking turns toward the player', () => {
  const m = new E.Monster(G.Data.Monsters.soi_xam, 10, 10); m.provoked = true; m.facing = 0; m.atkCd = 5; m.update(0.1, { x: 10, y: 9 }); assert.equal(m.state, 'attack'); assert.ok(Math.abs(m.facing + Math.PI / 2) < 1e-6);
});
T('boss and fighting bots use varied moves', () => {
  const b = new E.Monster(G.Data.Boss, 5, 5); b.isBoss = true; b.state = 'attack'; b.atkCd = 1.0; const s = A.state(b); assert.equal(s.name, 'attack'); assert.ok(A.MOVES[s.move]);
  const bot = new E.Bot({ name: 'DaoKhach', tile: { x: 1, y: 1 } }); bot.state = 'fight'; const seen = new Set(); for (let i = 0; i < 12; i++) { advance(0.17); seen.add(A.state(bot).move); } assert.ok(seen.size >= 2, 'bots chain different moves');
  G.Boss.entity = b; b.anim = {}; G.Events.emit('bossAoe', { tile: { x: 1, y: 1 } }); b.state = 'idle'; assert.equal(A.state(b).move, 'leap', 'boss slams with a leap on its AoE');
});
T('beasts: every species draws five distinct views (3 side angles, front and back) without throwing', () => {
  const ids = ['heo_trang', 'soi_xam', 'gau_meo', 'ran_doc', 'hac_ho', 'moc_nhan'];
  const views = [{ side: 1, back: false }, { side: 0.5, back: false }, { side: 0, back: false }, { side: 0.5, back: true }, { side: 0, back: true }];
  for (const id of ids) {
    const sigs = views.map(v => sig(c => F.beast(c, id, v, { name: 'idle', p: 0 }, 1.3)));
    assert.equal(new Set(sigs).size, 5, id + ' views differ'); for (const s of sigs) assert.ok(s.length > 20, id + ' draws something');
  }
});
T('beasts: walking and every attack pose draw in every direction', () => {
  const ids = ['heo_trang', 'soi_xam', 'gau_meo', 'ran_doc', 'hac_ho', 'moc_nhan'];
  for (const id of ids) for (let d = 0; d < 8; d++) for (const st of [{ name: 'walk', p: 0 }, { name: 'attack', p: 0.4, move: F.SPECIES[id].move }, { name: 'attack', p: 0.8, move: F.SPECIES[id].move }, { name: 'hit', p: 0.3 }, { name: 'die', p: 0.5 }]) sig(c => F.beast(c, id, A.view(d), st, 0.7));
  assert.ok(sig(c => F.beast(c, 'soi_xam', A.view(0), { name: 'attack', p: 0.4, move: 'bite' }, 1)) !== sig(c => F.beast(c, 'soi_xam', A.view(0), { name: 'idle', p: 0 }, 1)), 'attack pose differs from idle');
  assert.ok(sig(c => F.beast(c, 'hac_ho', A.view(0), { name: 'walk', p: 0 }, 1)) !== sig(c => F.beast(c, 'hac_ho', A.view(0), { name: 'walk', p: 0 }, 1.04)), 'legs animate while walking');
});
T('humans draw every move in every direction', () => {
  const L = A.look(new E.Player()); for (const name of Object.keys(A.MOVES)) for (let d = 0; d < 8; d++) for (const p of [0.1, 0.5, 0.9]) sig(c => F.human(c, L, A.view(d), { name: A.MOVES[name].cast ? 'cast' : 'attack', p, move: name }, 1));
});
