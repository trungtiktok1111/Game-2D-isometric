// Kiểm thử tích hợp bằng WebSocket thật + HTTP thật (cổng ngẫu nhiên). Chạy: node server/test/run.js
const assert = require('assert/strict'), http = require('http'), WebSocket = require('ws');
const { createGameServer, resolveStatic } = require('../index');
const GD = require('../gamedata').load();
const get = (port, p) => new Promise((ok, bad) => http.get({ port, path: p, host: '127.0.0.1' }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => ok({ status: r.statusCode, body: b, headers: r.headers })); }).on('error', bad));
function ws(port) {
  return new Promise((ok, bad) => {
    const s = new WebSocket('ws://127.0.0.1:' + port + '/ws'), inbox = [], waiters = []; let id = 0;
    const api = { s, inbox, closed: false,
      req(type, body) { const i = ++id; s.send(JSON.stringify(Object.assign({ type, id: i }, body))); return api.wait(m => m.type === 'res' && m.id === i); },
      wait(f, ms = 3000) { const hit = inbox.find(f); if (hit) return Promise.resolve(hit); return new Promise((res, rej) => { const w = { f, res }; waiters.push(w); setTimeout(() => { const k = waiters.indexOf(w); if (k >= 0) { waiters.splice(k, 1); rej(new Error('timeout waiting')); } }, ms); }); } };
    s.on('message', d => { const m = JSON.parse(d); inbox.push(m); for (let k = waiters.length - 1; k >= 0; k--) if (waiters[k].f(m)) waiters.splice(k, 1)[0].res(m); });
    s.on('close', () => { api.closed = true; }); s.on('open', () => ok(api)); s.on('error', bad);
  });
}
const look = () => Object.assign(GD.Create.defaults(), { outfit: 'vodang_nam', gender: 'nam' });
let n = 0, fails = 0; const t = async (name, f) => { try { await f(); n++; console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + '\n  ' + (e && e.stack || e)); } };
(async () => {
  const gs = createGameServer(), port = await gs.listen(0);
  await t('static: index.html is served with the websocket address injected', async () => { const r = await get(port, '/'); assert.equal(r.status, 200); assert.ok(r.body.includes('window.GAME_SERVER="ws://127.0.0.1:' + port + '/ws"'), r.body.slice(0, 200)); });
  await t('static: game assets are served with the right type', async () => { const r = await get(port, '/js/core.js'); assert.equal(r.status, 200); assert.match(r.headers['content-type'], /javascript/); assert.equal((await get(port, '/css/ui.css')).status, 200); });
  await t('static: server code, tests, git, data, traversal and dotfiles are never served', async () => {
    for (const p of ['/server/index.js', '/server/hub.js', '/server/data/db.json', '/tests/run.js', '/.git/config', '/.gitignore', '/package.json', '/../etc/passwd', '/js/../server/auth.js', '/%2e%2e/server/auth.js', '/js/%2e%2e/%2e%2e/server/auth.js', '/js/core.js%00.png', '/assets/..%5c..%5cserver/auth.js', '/README.md']) { const r = await get(port, p); assert.equal(r.status, 404, p + ' -> ' + r.status); }
    assert.equal(resolveStatic('/js/core.js') !== null, true); assert.equal(resolveStatic('/js/x.exe'), null);
  });
  await t('healthz reports counts without leaking anything else', async () => { const r = await get(port, '/healthz'); assert.deepEqual(Object.keys(JSON.parse(r.body)).sort(), ['accounts', 'chars', 'conns', 'players']); });
  await t('two real sockets: register, create, enter, see each other, move, chat, leave', async () => {
    const a = await ws(port), b = await ws(port);
    assert.ok((await a.req('register', { user: 'alice', pass: 'secret1' })).ok); assert.ok((await b.req('register', { user: 'bobby', pass: 'secret1' })).ok);
    const ca = (await a.req('createChar', { name: 'Alice', look: look(), faction: 'Tong' })).char, cb = (await b.req('createChar', { name: 'Bobby', look: look(), faction: 'Kim' })).char;
    assert.ok((await a.req('enter', { char: ca.id })).ok); const eb = await b.req('enter', { char: cb.id }); assert.deepEqual(eb.players.map(p => p.name), ['Alice']);
    assert.equal((await a.wait(m => m.type === 'join')).p.name, 'Bobby');
    await new Promise(r => setTimeout(r, 650)); assert.ok((await b.req('pos', { x: eb.me.x + 1, y: eb.me.y, f: 1 })).ok);
    const snap = await a.wait(m => m.type === 'snap' && m.p.some(q => q[0] === cb.id && q[1] === eb.me.x + 1)); assert.equal(snap.p.find(q => q[0] === cb.id)[1], eb.me.x + 1);
    assert.ok((await b.req('pos', { x: eb.me.x + 1, y: eb.me.y, f: 1, s: 5 })).ok);   // hiệu ứng trạng thái (mặt nạ bit) đi kèm vị trí
    const snap2 = await a.wait(m => m.type === 'snap' && m.p.some(q => q[0] === cb.id && q[4] === 5)); assert.equal(snap2.p.find(q => q[0] === cb.id)[4], 5);
    assert.ok((await b.req('pos', { x: eb.me.x + 1, y: eb.me.y, f: 1, s: 'xx' })).ok);   // giá trị rác bị bỏ về 0
    const snap3 = await a.wait(m => m.type === 'snap' && m.p.some(q => q[0] === cb.id && q[4] === 0)); assert.equal(snap3.p.find(q => q[0] === cb.id)[4], 0);
    assert.ok((await a.req('chat', { channel: 'tonghop', text: 'xin chào' })).ok); assert.equal((await b.wait(m => m.type === 'chat')).sender, 'Alice');
    b.s.close(); assert.equal((await a.wait(m => m.type === 'leave')).id, cb.id);
    a.s.close();
  });
  await t('sect mountains: the server refuses outsiders and opens for disciples, on the teleport path too', async () => {
    const a = await ws(port); assert.ok((await a.req('register', { user: 'sectguy', pass: 'secret1' })).ok);
    const c = (await a.req('createChar', { name: 'Sectguy', look: look(), faction: 'Tong' })).char; assert.ok((await a.req('enter', { char: c.id })).ok);
    let r = await a.req('travel', { to: 'son_mon_vo_dang', via: 'tele' }); assert.equal(r.ok, false); assert.equal(r.err, 'sect');
    assert.ok((await a.req('save', { state: JSON.stringify({ level: 20, sect: 'caibang' }) })).ok);
    r = await a.req('travel', { to: 'son_mon_vo_dang', via: 'tele' }); assert.equal(r.ok, false, 'another sect is still an outsider'); assert.equal(r.err, 'sect');
    r = await a.req('travel', { to: 'son_mon_cai_bang', via: 'tele' }); assert.ok(r.ok, 'own mountain opens: ' + JSON.stringify(r)); a.s.close();
  });
  await t('an oversized frame closes the connection instead of being parsed', async () => { const a = await ws(port); a.s.send('x'.repeat(600 * 1024)); await new Promise(r => setTimeout(r, 300)); assert.ok(a.closed); });
  await t('binary frames and garbage are ignored without killing the server', async () => { const a = await ws(port); a.s.send(Buffer.from([1, 2, 3])); a.s.send('not json'); const r = await a.req('ping', {}); assert.ok(r.ok); a.s.close(); });
  await gs.close(); console.log(n + ' passed, ' + fails + ' failed'); process.exit(fails ? 1 : 0);
})();
