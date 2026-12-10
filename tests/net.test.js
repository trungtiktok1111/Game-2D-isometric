const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(); const N = G.Net;

// ổ cắm giả: test điều khiển mở/đóng/nhận tin
class FakeWS { constructor(url) { this.url = url; this.sent = []; this.readyState = 0; FakeWS.last = this; } send(s) { this.sent.push(JSON.parse(s)); } close() { this.readyState = 3; if (this.onclose) this.onclose({}); }
  open() { this.readyState = 1; if (this.onopen) this.onopen({}); } recv(o) { this.onmessage({ data: typeof o === 'string' ? o : JSON.stringify(o) }); } }
function fresh() { N.reset(); N.WS = FakeWS; const ev = []; N.later = (fn, ms) => ({ fn, ms }); N.cancel = () => {}; return ev; }

test('net: serverUrl takes the injected address or ?server=, only ws/wss, nothing else', () => {
  assert.equal(N.serverUrl({ GAME_SERVER: 'ws://localhost:8080/ws' }, ''), 'ws://localhost:8080/ws');
  assert.equal(N.serverUrl({}, '?server=wss%3A%2F%2Fgame.example.com%2Fws'), 'wss://game.example.com/ws');
  for (const bad of ['javascript:alert(1)', 'http://x/ws', 'ws://', 'ws://a b/ws', '']) assert.equal(N.serverUrl({ GAME_SERVER: bad }, ''), null, bad);
  assert.equal(N.serverUrl({}, ''), null); assert.equal(N.serverUrl({}, '?server=ftp://x'), null); assert.equal(N.serverUrl(null, null), null);
});
test('net: request is matched to its response by id, events go to listeners, garbage is ignored', () => {
  fresh(); let ok = null, got = []; N.connect('ws://x/ws', r => { ok = r; }); const w = FakeWS.last; assert.equal(w.url, 'ws://x/ws'); w.open(); assert.equal(ok, true); assert.equal(N.state, 'open');
  const off = N.on('join', m => got.push(m.p)); let res = null; N.request('login', { user: 'a', pass: 'b' }, r => { res = r; }); const sent = w.sent[0]; assert.deepEqual([sent.type, sent.user, typeof sent.id], ['login', 'a', 'number']);
  w.recv('{nope'); w.recv('[]'); w.recv({ type: 'res', id: sent.id + 99, ok: true }); assert.equal(res, null, 'other ids do not resolve it');
  w.recv({ type: 'join', p: { name: 'X' } }); assert.deepEqual(got, [{ name: 'X' }]); w.recv({ type: 'res', id: sent.id, ok: true, user: 'a' }); assert.equal(res.user, 'a');
  w.recv({ type: 'res', id: sent.id, ok: false }); off(); w.recv({ type: 'join', p: { name: 'Y' } }); assert.equal(got.length, 1, 'off() stops delivery');
});
test('net: send fires without waiting; request while offline fails at once instead of hanging', () => {
  fresh(); let r = null; N.request('ping', {}, x => { r = x; }); assert.deepEqual([r.ok, r.err], [false, 'offline']);
  N.connect('ws://x/ws', () => {}); FakeWS.last.open(); N.send('pos', { x: 3, y: 4 }); assert.deepEqual(FakeWS.last.sent[0], { type: 'pos', x: 3, y: 4 }); assert.equal(FakeWS.last.sent[0].id, undefined);
});
test('net: a request that never gets an answer times out; a closed socket fails everything pending and tells listeners', () => {
  fresh(); N.connect('ws://x/ws', () => {}); const w = FakeWS.last; w.open(); let a = null, b = null, closed = 0; N.on('close', () => closed++);
  const timers = []; N.later = (fn, ms) => { timers.push({ fn, ms }); return timers.length; }; N.request('ping', {}, x => { a = x; }, 5000); assert.equal(timers[0].ms, 5000); timers[0].fn(); assert.equal(a.err, 'timeout');
  w.recv({ type: 'res', id: w.sent[0].id, ok: true }); assert.equal(a.err, 'timeout', 'a late answer does not call back twice');
  N.request('ping', {}, x => { b = x; }); w.close(); assert.equal(b.err, 'closed'); assert.equal(closed, 1); assert.equal(N.state, 'closed');
});
test('net: connect failure (socket closes before opening) reports false once', () => {
  fresh(); const calls = []; N.connect('ws://x/ws', r => calls.push(r)); FakeWS.last.close(); assert.deepEqual(calls, [false]); assert.equal(N.state, 'closed');
});
test('net: session token is kept for resume and forgotten on clear', () => {
  const mem = {}; const st = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  N.setToken('abc', st); assert.equal(N.getToken(st), 'abc'); N.setToken(null, st); assert.equal(N.getToken(st), null); assert.equal(N.getToken({ getItem() { throw new Error('blocked'); } }), null);
});
