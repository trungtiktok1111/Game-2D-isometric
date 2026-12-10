const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const fs = require('fs'), path = require('path');
const G = loadGame();
const S = G.Sprites, E = G.Entities, D = G.Data.Sprites;
const ROOT = path.join(__dirname, '..');
const webpSize = b => ({ w: 1 + (b[24] | b[25] << 8 | b[26] << 16), h: 1 + (b[27] | b[28] << 8 | b[29] << 16) });   // VP8X: kích thước canvas
const png = (skin, state) => { const f = D[skin].states[state].file; return f; };
const fakeCtx = calls => new Proxy({}, { get: (t, k) => (...a) => { calls.push([k, ...a]); } });
const clearAll = () => { for (const s of Object.keys(D)) for (const st of Object.keys(D[s].states)) S._inject(s, null, st); };

test('sprites: all 17 skins ship idle, attack and death atlases whose real size matches the metadata', () => {
  assert.equal(Object.keys(D).length, 17);
  for (const [skin, m] of Object.entries(D)) for (const st of ['idle', 'attack', 'death']) {
    const sm = m.states[st]; assert.ok(sm, skin + ' has ' + st); const b = fs.readFileSync(path.join(ROOT, sm.file));
    assert.equal(b.slice(0, 4).toString(), 'RIFF', skin + ' ' + st + ' is webp'); const z = webpSize(b);
    assert.deepEqual(z, { w: sm.frames * sm.frameW, h: 8 * sm.frameH }, skin + ' ' + st);
    assert.ok(sm.footX > 0 && sm.footX < sm.frameW && sm.footY > 0 && sm.footY <= sm.frameH && sm.drawScale > 0 && sm.fps > 0);
  }
});
test('sprites: the Thiếu Lâm run cycle is the PNG atlas made from the 8 run sheets', () => {
  const r = D.thieulam.states.run, b = fs.readFileSync(path.join(ROOT, r.file));
  assert.equal(b.slice(1, 4).toString(), 'PNG'); assert.equal(b.readUInt32BE(16), r.frames * r.frameW); assert.equal(b.readUInt32BE(20), 8 * r.frameH);
});
test('sprites: the 16 other skins ship a real 8-direction run atlas (webp, 10 frames x 8 rows) whose size matches the metadata', () => {
  for (const [skin, m] of Object.entries(D)) {
    const r = m.states.run; assert.ok(r, skin + ' has a run state'); assert.equal(r.file, 'assets/sprites/' + skin + '_run.' + (skin === 'thieulam' ? 'png' : 'webp'));
    if (skin === 'thieulam') continue; const b = fs.readFileSync(path.join(ROOT, r.file)); assert.equal(b.slice(0, 4).toString(), 'RIFF', skin + ' run is webp');
    assert.equal(r.frames, 10, skin); assert.deepEqual(webpSize(b), { w: r.frames * r.frameW, h: 8 * r.frameH }, skin + ' run');
    assert.deepEqual([r.frameW, r.frameH, r.footX, r.footY, r.drawScale], [128, 132, 64, 124, 0.5], skin + ' same cell/foot/scale as idle so the figure does not jump');
    for (const st of ['idle', 'attack']) assert.equal(m.states[st].drawScale, r.drawScale, skin + ' ' + st + ' scale matches run');
  }
});
test('sprites: rect picks the cell for state, direction row and frame column, wrapping around', () => {
  const sm = D.vodang_nam.states.attack, r = S.rect('vodang_nam', 'attack', 2, 3); assert.deepEqual(r, { sx: 3 * sm.frameW, sy: 2 * sm.frameH, sw: sm.frameW, sh: sm.frameH });
  assert.deepEqual(S.rect('vodang_nam', 'attack', 10, 13), S.rect('vodang_nam', 'attack', 2, 3)); assert.deepEqual(S.rect('vodang_nam', 'attack', -1, -1), S.rect('vodang_nam', 'attack', 7, sm.frames - 1));
  assert.equal(S.rect('nope', 'idle', 0, 0), null); assert.equal(S.rect('vodang_nam', 'jump', 0, 0), null);
});
test('sprites: family and gender map to skin ids, single-gender sects ignore the requested gender', () => {
  assert.equal(S.skinId('vodang', 'nu'), 'vodang_nu'); assert.equal(S.skinId('vodang', 'nam'), 'vodang_nam'); assert.equal(S.skinId('thieulam', 'nu'), 'thieulam');
  assert.equal(S.skinId('ngamy', 'nam'), 'ngamy_nu'); assert.equal(S.skinId('como', 'nam'), 'como_nu'); assert.equal(S.skinId('khong_co', 'nam'), null);
  assert.deepEqual(S.familyOf('caibang_nu'), { family: 'caibang', gender: 'nu' }); assert.deepEqual(S.familyOf('thieulam'), { family: 'thieulam', gender: null });
  for (const f of S.FAMILIES) for (const g of f.genders) assert.ok(D[g ? f.id + '_' + g : f.id], f.id + ' ' + g + ' exists');
  assert.equal(S.FAMILIES.reduce((n, f) => n + f.genders.length, 0), 17);
});
test('sprites: skin comes from the chosen outfit; bots get a stable skin; NPCs and monsters stay procedural', () => {
  const p = new E.Player({ name: 'A' }); assert.equal(S.skinFor(p), null);
  p.look = Object.assign(G.Create.defaults(), { outfit: 'hoason_nu' }); assert.equal(S.skinFor(p), 'hoason_nu');
  p.look.outfit = 'basic'; p.sect = 'thieulam'; assert.equal(S.skinFor(p), null, 'basic is an explicit choice of the procedural look');
  p.look = G.Create.defaults(); assert.equal(S.skinFor(p), 'thieulam', 'older saves without an outfit still turn into the monk in Thiếu Lâm'); p.sect = 'vodang'; assert.equal(S.skinFor(p), null);
  assert.equal(S.skinFor({ isMonster: true, isPlayer: true, look: { outfit: 'thieulam' } }), null); assert.equal(S.skinFor(null), null); assert.equal(S.skinFor({ name: 'Quan Sư', isNpc: true }), null);
  const b1 = new E.Bot({ name: 'DaoHoaNhi', level: 20, faction: 'Tong', tile: { x: 5, y: 5 } }), b2 = new E.Bot({ name: 'DaoHoaNhi', level: 33, faction: 'Kim', tile: { x: 9, y: 9 } });
  assert.ok(D[S.skinFor(b1)]); assert.equal(S.skinFor(b1), S.skinFor(b2), 'same name, same look');
  const seen = new Set(['ChuTieuLo', 'DejaCu', 'NeymarJunior', 'VoDanhThi', 'LiuNhuYen', 'TieuPham', 'HbsGaming', 'ThinhKoi'].map(n => S.skinFor(new E.Bot({ name: n, level: 20, faction: 'Tong', tile: { x: 1, y: 1 } })))); assert.ok(seen.size >= 4, 'crowd is varied: ' + [...seen]);
});
test('sprites: look validation accepts any shipped skin as outfit, a gender, but not arbitrary strings', () => {
  const d = G.Create.defaults(); for (const o of ['basic', ...Object.keys(D)]) assert.equal(G.Create.validateLook(Object.assign({}, d, { outfit: o })), true, o);
  assert.equal(G.Create.validateLook(Object.assign({}, d, { outfit: '../../x' })), false); assert.equal(G.Create.validateLook(d), true);
  assert.equal(G.Create.validateLook(Object.assign({}, d, { gender: 'nu' })), true); assert.equal(G.Create.validateLook(Object.assign({}, d, { gender: 'khac' })), false);
});
const withoutRun = skin => { const r = D[skin].states.run; delete D[skin].states.run; return () => { D[skin].states.run = r; }; };
test('sprites: pose - the right atlas and frame for each animation state', () => {
  const run = D.thieulam.states.run, a = S.pose({ name: 'walk', p: 0 }, 2, 0, 'thieulam'), b = S.pose({ name: 'walk', p: 0 }, 2, 1 / run.fps, 'thieulam');
  assert.equal(a.state, 'run'); assert.equal(a.frame, 0); assert.equal(b.frame, 1); assert.equal(S.pose({ name: 'walk', p: 0 }, 2, run.frames / run.fps, 'thieulam').frame, 0, 'run loops after a full cycle');
  const noRun = withoutRun('vodang_nam'); const w0 = S.pose({ name: 'walk', p: 0 }, 2, 0, 'vodang_nam'), w1 = S.pose({ name: 'walk', p: 0 }, 2, 0.17, 'vodang_nam'), w2 = S.pose({ name: 'walk', p: 0 }, 2, 0.52, 'vodang_nam');
  assert.equal(w1.state, 'idle'); assert.equal(w1.frame, 0, 'skin without a run atlas keeps the upright idle pose'); assert.ok(w1.lift > 0 && w0.lift === 0, 'and hops'); assert.ok(w1.lean !== w2.lean, 'and sways');
  noRun(); const rv = D.vodang_nam.states.run, v0 = S.pose({ name: 'walk', p: 0 }, 2, 0.17, 'vodang_nam'); assert.deepEqual([v0.state, v0.frame], ['run', Math.floor(0.17 * rv.fps)], 'every skin runs with its real cycle');
  const at = D.vodang_nam.states.attack, k0 = S.pose({ name: 'attack', p: 0 }, 0, 9, 'vodang_nam'), k1 = S.pose({ name: 'attack', p: 0.999 }, 0, 9, 'vodang_nam'), kc = S.pose({ name: 'cast', p: 0.5 }, 0, 9, 'vodang_nam');
  assert.deepEqual([k0.state, k0.frame, k1.state, k1.frame, kc.state, kc.frame], ['attack', 0, 'attack', at.frames - 1, 'attack', Math.floor(0.5 * at.frames)]);
  const dt = D.vodang_nam.states.death; assert.deepEqual([S.pose({ name: 'die', p: 0 }, 0, 9, 'vodang_nam').state, S.pose({ name: 'die', p: 0 }, 0, 9, 'vodang_nam').frame, S.pose({ name: 'die', p: 1 }, 0, 9, 'vodang_nam').frame], ['death', 0, dt.frames - 1]);
  const i0 = S.pose({ name: 'idle', p: 0 }, 3, 0, 'vodang_nam'), i1 = S.pose({ name: 'idle', p: 0 }, 3, 1 / D.vodang_nam.states.idle.fps, 'vodang_nam');
  assert.deepEqual([i0.state, i0.frame, i1.frame], ['idle', 0, 1]); assert.ok(Math.abs(i0.squash - 1) < 0.03 && i0.lift === 0);
  assert.ok(S.pose({ name: 'hit', p: 0.5 }, 0, 1, 'vodang_nam').lean < 0, 'recoils when hit'); assert.equal(S.pose({ name: 'sit', p: 0 }, 0, 1, 'vodang_nam').state, 'idle');
});
test('sprites: running sideways swings the legs, and Thiếu Lâm has a real run cycle in all 8 directions', () => {
  const restore = withoutRun('vodang_nam'); const T = t => S.pose({ name: 'walk', p: 0 }, 0, t, 'vodang_nam');
  const strides = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map(t => T(t).stride); assert.ok(strides.some(x => x > 0.05) && strides.some(x => x < -0.05), 'legs swing both ways on E');
  const S2 = S.pose({ name: 'walk', p: 0 }, 2, 0.12, 'vodang_nam'); assert.ok(Math.abs(S2.stride) < 0.4 * Math.abs(S.pose({ name: 'walk', p: 0 }, 0, 0.12, 'vodang_nam').stride) + 1e-9, 'front view barely swings');
  assert.equal(S.pose({ name: 'idle', p: 0 }, 0, 0.12, 'vodang_nam').stride || 0, 0, 'standing still does not swing');
  restore(); for (const skin of Object.keys(D)) for (let d = 0; d < 8; d++) { const w = S.pose({ name: 'walk', p: 0 }, d, 0.3, skin); assert.equal(w.state, 'run', skin + ' dir ' + d + ' uses the real run cycle (no gliding)'); assert.ok(!w.stride && !w.lift); }
  withoutRun('vodang_nam'); clearAll(); const calls = []; const ctx = fakeCtx(calls); S._inject('vodang_nam', { width: 1, height: 1 });
  S.draw(ctx, 'vodang_nam', 0, { state: 'idle', frame: 0, lean: 0, squash: 1, lift: 0, stride: 0.2 }); assert.equal(calls.filter(c => c[0] === 'drawImage').length, 2, 'upper body and swinging lower body');
  assert.ok(calls.filter(c => c[0] === 'transform').length >= 1); calls.length = 0; S.draw(ctx, 'vodang_nam', 0, { state: 'idle', frame: 0, lean: 0, squash: 1, lift: 0 }); assert.equal(calls.filter(c => c[0] === 'drawImage').length, 1); clearAll();
});
test('sprites: draw is safe before any image has loaded and in node (no Image)', () => {
  clearAll(); const calls = []; const ctx = fakeCtx(calls); const pose = S.pose({ name: 'idle', p: 0 }, 0, 0, 'vodang_nam');
  assert.equal(S.ready('vodang_nam'), false); assert.equal(S.draw(ctx, 'vodang_nam', 0, pose), false); assert.equal(calls.length, 0, 'nothing drawn'); assert.equal(S.draw(ctx, 'khong_co', 0, pose), false);
  assert.doesNotThrow(() => S.load('vodang_nam')); assert.doesNotThrow(() => S.load('vodang_nam', 'attack'));
});
test('sprites: draw uses the state atlas, anchors the foot at the origin, lifts for mounts and hops', () => {
  clearAll(); const calls = []; const ctx = fakeCtx(calls); const sm = D.vodang_nam.states.attack;
  S._inject('vodang_nam', { width: 1, height: 1 }, 'attack'); S._inject('vodang_nam', { width: 1, height: 1 }, 'idle'); assert.equal(S.ready('vodang_nam', 'attack'), true);
  assert.equal(S.draw(ctx, 'vodang_nam', 2, { state: 'attack', frame: 4, lean: 0, squash: 1, lift: 0 }, { lift: 11 }), true);
  const di = calls.find(c => c[0] === 'drawImage'), tr = calls.find(c => c[0] === 'translate');
  assert.deepEqual(di.slice(2, 6), [4 * sm.frameW, 2 * sm.frameH, sm.frameW, sm.frameH]); assert.equal(di[6], -sm.footX * sm.drawScale); assert.equal(di[7], -sm.footY * sm.drawScale); assert.equal(di[8], sm.frameW * sm.drawScale); assert.equal(tr[2], -11);
  calls.length = 0; S._inject('vodang_nam', null, 'attack'); assert.equal(S.draw(ctx, 'vodang_nam', 2, { state: 'attack', frame: 4, lean: 0, squash: 1, lift: 0 }), true, 'falls back to the idle pose while the attack atlas is still loading');
  const d2 = calls.find(c => c[0] === 'drawImage'), im = D.vodang_nam.states.idle; assert.deepEqual(d2.slice(2, 6), [0, 2 * im.frameH, im.frameW, im.frameH]);
  calls.length = 0; S.draw(ctx, 'vodang_nam', 0, { state: 'idle', frame: 0, lean: 0.1, squash: 1.05, lift: 3 }, { leanDir: -1 }); assert.ok(calls.some(c => c[0] === 'rotate' && Math.abs(c[1] + 0.1) < 1e-9), 'lean follows leanDir'); assert.ok(calls.some(c => c[0] === 'scale' && c[2] === 1.05)); assert.equal(calls.find(c => c[0] === 'translate')[2], -3);
  clearAll();
});
test('sprites: render draws the sprite for a monk or bot only once its image has loaded, procedural body before', () => {
  clearAll(); let n = 0; const ctx = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (k === 'drawImage' ? () => { n++; } : (typeof t[k] !== 'undefined' ? t[k] : () => {})), set: (t, k, v) => { t[k] = v; return true; } });
  G.Map.load('duongchau'); const p = new E.Player({ name: 'Tang', level: 20 }); p.look = Object.assign(G.Create.defaults(), { outfit: 'thieulam' });
  p.pos = { x: 25, y: 25 }; p.tile = { x: 25, y: 25 }; const c0 = { x: 0, y: 0, w: 800, h: 600 }, sp = G.Map.toScreen(25, 25, c0), cam = { x: sp.x - 400, y: sp.y - 300, w: 800, h: 600, follow() {} };
  assert.doesNotThrow(() => G.Render.drawEntity(ctx, p, cam)); assert.equal(n, 0, 'image not loaded yet -> procedural fallback');
  S._inject('thieulam', { width: 1, height: 1 }); assert.doesNotThrow(() => G.Render.drawEntity(ctx, p, cam)); assert.ok(n >= 1, 'sprite drawn once loaded');
  const bot = new E.Bot({ name: 'DaoHoaNhi', level: 20, faction: 'Tong', tile: { x: 25, y: 25 } }); const bs = S.skinFor(bot); n = 0; G.Render.drawEntity(ctx, bot, cam); assert.equal(n, 0);
  S._inject(bs, { width: 1, height: 1 }); G.Render.drawEntity(ctx, bot, cam); assert.ok(n >= 1, 'bot crowd uses sprites too'); clearAll();
});
