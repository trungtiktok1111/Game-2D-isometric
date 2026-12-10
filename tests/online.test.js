const h = require('./harness'), assert = h.assert;
const { loadGame } = require('./load');
const G = loadGame(), N = G.Net, O = G.Online, C = G.Chat;
const test = (name, fn) => h.test(name, () => { try { fn(); } finally { O.reset(); N.reset(); C.reset(); C.bind(null, [], null); } }); // không để trạng thái online rò sang test khác
class FakeWS { constructor(url) { this.sent = []; this.readyState = 0; FakeWS.last = this; } send(s) { this.sent.push(JSON.parse(s)); } close() { this.readyState = 3; if (this.onclose) this.onclose({}); }
  open() { this.readyState = 1; this.onopen({}); } recv(o) { this.onmessage({ data: JSON.stringify(o) }); } }
function setup() {
  N.reset(); N.WS = FakeWS; N.later = fn => 0; N.cancel = () => {}; N.connect('ws://x/ws', () => {}); const w = FakeWS.last; w.open();
  C.reset(); const me = new G.Entities.Player({ name: 'Tôi' }); C.bind(me, [], 'duongchau');
  const calls = { correct: [], kicked: [], closed: 0 }; O.reset(); O.attach({ onCorrect: (x, y) => calls.correct.push([x, y]), onKicked: r => calls.kicked.push(r), onClose: () => calls.closed++ }); O.setSelf({ id: 1, name: 'Tôi' });
  return { w, me, calls };
}
const look = () => Object.assign(G.Create.defaults(), { outfit: 'vodang_nam', gender: 'nam' });
const pl = (id, name, x, y) => ({ id, name, level: 12, look: look(), faction: 'Kim', mapId: 'duongchau', x, y, f: 0 });

test('online: join/leave/snap keep the remote list; yourself is never listed as a remote', () => {
  const { w } = setup(); w.recv({ type: 'join', p: pl(2, 'Lan', 20, 20) }); w.recv({ type: 'join', p: pl(1, 'Tôi', 5, 5) }); w.recv({ type: 'join', p: pl(3, 'Minh', 22, 20) });
  assert.deepEqual(O.remotes.map(r => r.name), ['Lan', 'Minh']); const lan = O.remotes[0]; assert.ok(lan.isBot && lan.remote && lan.look.outfit === 'vodang_nam' && lan.faction === 'Kim' && lan.level === 12 && !lan.mounted);
  w.recv({ type: 'join', p: pl(2, 'Lan', 21, 21) }); assert.equal(O.remotes.length, 2, 'joining twice does not duplicate'); w.recv({ type: 'leave', id: 2 }); assert.deepEqual(O.remotes.map(r => r.name), ['Minh']);
  w.recv({ type: 'lvl', id: 3, level: 40 }); assert.equal(O.remotes[0].level, 40);
  w.recv({ type: 'join', p: { id: 'x', name: 5 } }); w.recv({ type: 'join' }); w.recv({ type: 'snap', p: 'bad' }); w.recv({ type: 'snap', p: [[99, 1, 1, 0], 'x', [3]] }); assert.equal(O.remotes.length, 1, 'junk is ignored');
});
test('online: a snapshot sets the target; the remote glides there at a bounded speed, walking while it moves and idle when it arrives', () => {
  const { w } = setup(); w.recv({ type: 'join', p: pl(2, 'Lan', 20, 20) }); const r = O.remotes[0]; w.recv({ type: 'snap', p: [[2, 24, 20, 1.2]] });
  r.update(0.25); assert.ok(r.pos.x > 20 && r.pos.x <= 20 + 12 * 0.25 + 1e-9, 'moved but not instantly: ' + r.pos.x); assert.ok(r.path.length > 0, 'walking pose'); assert.ok(Math.abs(r.facing - 0) < 0.2, 'faces the way it moves');
  for (let i = 0; i < 40; i++) r.update(0.1); assert.deepEqual([r.pos.x, r.pos.y], [24, 20]); assert.equal(r.path.length, 0, 'idle again'); assert.deepEqual(r.tile, { x: 24, y: 20 });
  w.recv({ type: 'snap', p: [[2, 60, 60, 0]] }); r.update(0.1); assert.deepEqual([r.pos.x, r.pos.y], [60, 60], 'far jumps (teleports) do not slide across the map');
});
test('online: setPlayers replaces the list (entering or changing map)', () => {
  const { w } = setup(); w.recv({ type: 'join', p: pl(2, 'Lan', 20, 20) }); O.setPlayers([pl(5, 'Hoa', 1, 1), pl(1, 'Tôi', 2, 2)]); assert.deepEqual(O.remotes.map(r => r.name), ['Hoa']);
  w.recv({ type: 'snap', p: [[2, 3, 3, 0]] }); assert.equal(O.remotes.length, 1, 'a snapshot never invents a player');
});
test('online: server chat shows up in the right tab, whispers keep their addressee and set /r', () => {
  const { w } = setup(); w.recv({ type: 'chat', channel: 'tonghop', sender: 'Lan', text: 'chào cả nhà' }); w.recv({ type: 'chat', channel: 'khac', sender: 'Minh', text: 'ở đây' });
  w.recv({ type: 'chat', channel: 'mat', sender: 'Lan', to: 'Tôi', text: 'bí mật' }); assert.equal(C.get('tonghop')[0].text, 'chào cả nhà'); assert.equal(C.get('khac')[0].sender, 'Minh'); assert.equal(C.get('mat')[0].to, 'Tôi'); assert.equal(C.lastWhisper, 'Lan');
  w.recv({ type: 'chat', channel: 'tonghop', sender: 5, text: {} }); w.recv({ type: 'chat', channel: 'lạ', sender: 'X', text: 'y' }); assert.equal(C.get('tonghop').length, 1);
});
test('online: typing in chat goes to the server by channel; commands for bots/parties and unsupported channels stay local with a notice', () => {
  const { w, me } = setup(); w.sent.length = 0;
  C.send(me, 'tonghop', 'xin chào'); C.send(me, 'khac', 'quanh đây'); C.send(me, 'mat', 'Lan nhỏ to'); C.send(me, 'tonghop', '/w Lan hi'); C.send(me, 'ten', 'ten tab');
  assert.deepEqual(w.sent.map(m => [m.type, m.channel, m.to, m.text]), [['chat', 'tonghop', undefined, 'xin chào'], ['chat', 'khac', undefined, 'quanh đây'], ['chat', 'mat', 'Lan', 'nhỏ to'], ['chat', 'mat', 'Lan', 'hi'], ['chat', 'tonghop', undefined, 'ten tab']]);
  C.lastWhisper = 'Minh'; C.send(me, 'tonghop', '/r ok'); assert.deepEqual([w.sent[5].channel, w.sent[5].to, w.sent[5].text], ['mat', 'Minh', 'ok']);
  const n = w.sent.length; C.send(me, 'banghoi', 'bang'); C.send(me, 'monphai', 'phái'); C.send(me, 'tonghop', '/moi Lan'); C.send(me, 'tonghop', '/xyz'); C.send(me, 'tonghop', '   '); assert.equal(w.sent.length, n, 'nothing sent to the server');
  assert.ok(C.get('tonghop').some(m => /chưa|không/i.test(m.text)), 'the player is told why');
});
test('online: server refusals are explained in Vietnamese in the chat window', () => {
  const { w, me } = setup(); C.send(me, 'tonghop', 'a'); const id = w.sent.pop().id; w.recv({ type: 'res', id, ok: false, err: 'slow_down' }); assert.ok(C.get('tonghop').pop().text.includes('chậm'));
  C.send(me, 'mat', 'Lan hi'); w.recv({ type: 'res', id: w.sent.pop().id, ok: false, err: 'offline' }); assert.ok(C.get('tonghop').pop().text.includes('«Lan»'));
});
test('online: while connected the simulated chatter and bot replies are off', () => {
  const { me } = setup(); C.reset(); for (let i = 0; i < 400; i++) C.tick(0.1); assert.equal(C.get('tonghop').length, 0); assert.equal(C.pending.length, 0);
});
test('online: correction, kick and disconnect reach the host', () => {
  const { w, calls } = setup(); w.recv({ type: 'correct', x: 7, y: 8, why: 'speed' }); w.recv({ type: 'kicked', reason: 'login_elsewhere' }); w.close(); assert.deepEqual(calls.correct, [[7, 8]]); assert.deepEqual(calls.kicked, ['login_elsewhere']); assert.equal(calls.closed, 1);
});
test('online: position is reported at most 5 times a second, only when it changed, and not while a map change is pending', () => {
  const { w } = setup(); const p = new G.Entities.Player({ name: 'Tôi', tile: { x: 10, y: 10 } }); w.sent.length = 0;
  O.tickPos(0.05, p); assert.equal(w.sent.length, 0, 'unchanged since entering'); p.pos.x = 11; O.tickPos(0.05, p); assert.equal(w.sent.length, 0, 'too soon'); O.tickPos(0.2, p); assert.deepEqual([w.sent[0].type, w.sent[0].x, w.sent[0].y], ['pos', 11, 10]);
  O.tickPos(0.3, p); assert.equal(w.sent.length, 1, 'nothing new to say'); p.pos.y = 12; O.busy = true; O.tickPos(0.5, p); assert.equal(w.sent.length, 1, 'paused during map change'); O.busy = false; O.tickPos(0.01, p); assert.equal(w.sent.length, 2);
});
test('online: remote players wear their own look (sprite outfit, or the custom colours of the basic look), not a bot costume picked from their name', () => {
  const { w } = setup(); const lk = Object.assign(G.Create.defaults(), { outfit: 'hoason_nu', gender: 'nu' }); w.recv({ type: 'join', p: Object.assign(pl(2, 'Lan', 5, 5), { look: lk }) });
  assert.equal(G.Sprites.skinFor(O.remotes[0]), 'hoason_nu');
  const basic = Object.assign(G.Create.defaults(), { outfit: 'basic', robe: G.Create.ROBE[1], hair: G.Create.HAIR[1] }); w.recv({ type: 'join', p: Object.assign(pl(3, 'Minh', 6, 6), { look: basic }) });
  const r = O.remotes[1]; assert.equal(G.Sprites.skinFor(r), null); const L = G.Anim.look(r); assert.deepEqual([L.robe, L.hair], [G.Create.ROBE[1], G.Create.HAIR[1]]);
  assert.ok(G.Sprites.skinFor(new G.Entities.Bot({ name: 'Bot Thuong', tile: { x: 1, y: 1 } })), 'plain bots still get a name-based costume');
});
test('online: flushPos reports the position right now (used just before asking to change map), even if nothing changed', () => {
  const { w } = setup(); const p = new G.Entities.Player({ name: 'Tôi', tile: { x: 10, y: 10 } }); w.sent.length = 0; O.flushPos(p); O.flushPos(p); assert.deepEqual(w.sent.map(m => [m.type, m.x, m.y]), [['pos', 10, 10], ['pos', 10, 10]]);
});
