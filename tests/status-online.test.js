// Hiệu ứng trạng thái: phi thân bị khóa khi choáng/trói chân; người chơi online thấy hiệu ứng của nhau (mặt nạ bit trong gói vị trí).
const h = require('./harness'), assert = h.assert;
const { loadGame } = require('./load');
const G = loadGame(), S = G.Status, O = G.Online, N = G.Net, E = G.Entities;
const mkp = () => { G.Map.load('huongthuy'); const p = new E.Player({ tile: { x: 20, y: 20 }, level: 30 }); p.stamina = 100; return p; };
h.test('leap is refused while stunned, frozen or rooted, and allowed again after cleansing', () => {
  const p = mkp(); for (const id of ['stun', 'freeze', 'root']) { S.cleanse(p); S.apply(p, id, { t: 3 }); const r = G.Move.leap(p, 1, 0); assert.ok(!r.ok && r.reason === 'status', id + ' ' + JSON.stringify(r)); }
  S.cleanse(p); p.stunImm = 0; assert.ok(G.Move.leap(p, 1, 0).ok);
});
h.test('a leap already in the air still lands even if the player gets rooted', () => {
  const p = mkp(); assert.ok(G.Move.leap(p, 1, 0).ok); S.apply(p, 'root', { t: 3 }); for (let i = 0; i < 20; i++) G.Move.tick(p, 0.05); assert.ok(!p.leap);
});
h.test('mask / fromMask round trip over every effect', () => {
  const p = mkp(); S.apply(p, 'burn', { dps: 1, t: 5 }); S.apply(p, 'slow', { pct: 0.3, t: 5 }); const m = S.mask(p); assert.ok(m > 0);
  const r = new E.Bot({ name: 'x', level: 5, faction: 'Tong', tile: { x: 1, y: 1 } }); r.remote = true; S.setMask(r, m);
  assert.deepEqual(S.list(r).map(x => x.id).sort(), ['burn', 'slow']); assert.ok(S.any(r)); S.setMask(r, 0); assert.ok(!S.any(r));
  S.setMask(r, 'x'); assert.equal(S.mask(r), 0); S.setMask(r, -5); assert.equal(S.mask(r), 0); S.setMask(r, 1e9); assert.equal(S.mask(r), 0);
});
h.test('online: a remote player\'s snapshot carries their effects; the 5th snapshot field is validated', () => {
  O.reset(); O.setSelf({ id: 1 }); const r = O.add({ id: 7, name: 'Ban', level: 10, faction: 'Tong', x: 5, y: 5, look: G.Create.defaults(), f: 0 }); assert.ok(r);
  O.snap([[7, 5, 5, 0, S.mask({ st: { freeze: { t: 1 } } })]]); assert.ok(S.has(r, 'freeze'), 'freeze visible'); O.snap([[7, 5, 5, 0, 'junk']]); assert.ok(!S.any(r), 'junk clears');
  O.reset();
});
h.test('online: our own effects are sent in the position message and trigger a send even when standing still', () => {
  const p = mkp(); const sent = []; const old = N.send, oldOpen = N.open; N.send = (t, d) => { sent.push([t, d]); }; N.open = () => true;
  try { O.resetPos(); O.tickPos(1, p); const n0 = sent.length; S.apply(p, 'burn', { dps: 1, t: 5 }); O.tickPos(1, p); assert.ok(sent.length > n0, 'sent on change'); const last = sent[sent.length - 1]; assert.equal(last[0], 'pos'); assert.equal(last[1].s, S.mask(p)); } finally { N.send = old; N.open = oldOpen; O.reset(); }
});
