const { test, assert } = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { createHub } = require('../server/hub');
const { createMemoryStore, createFileStore } = require('../server/store');
const GD = require('../server/gamedata').load();

// ---- bộ giả lập: hub + ổ cắm giả, đồng hồ do test điều khiển ----
let clock = 1e6;
const mk = () => { const store = createMemoryStore(); return { store, hub: createHub({ store, now: () => clock }) }; };
let rid = 0;
function client(hub, ip = '10.0.0.1') {
  const sent = []; const sock = { send: s => sent.push(JSON.parse(s)), close() { sock.closed = true; } };
  const conn = hub.connect(sock, ip);
  const c = { hub, conn, sock, sent,
    raw(s) { hub.message(conn, s); },
    req(type, body = {}) { const id = ++rid; hub.message(conn, JSON.stringify(Object.assign({ type, id }, body))); return sent.slice().reverse().find(m => m.type === 'res' && m.id === id); },
    push(type) { return sent.filter(m => m.type === type); },
    last(type) { return sent.filter(m => m.type === type).pop(); },
    clear() { sent.length = 0; },
    drop() { hub.disconnect(conn); } };
  return c;
}
const look = () => Object.assign(GD.Create.defaults(), { outfit: 'vodang_nam', gender: 'nam' });
let u = 0;
function account(hub, ip) { const c = client(hub, ip), user = 'user' + (++u); const r = c.req('register', { user, pass: 'secret1' }); assert.ok(r.ok, JSON.stringify(r)); c.user = user; return c; }
function withChar(hub, name, ip) { const c = account(hub, ip); const r = c.req('createChar', { name, look: look(), faction: 'Tong' }); assert.ok(r.ok, JSON.stringify(r)); c.charId = r.char.id; return c; }
function inWorld(hub, name, ip) { const c = withChar(hub, name, ip); const r = c.req('enter', { char: c.charId }); assert.ok(r.ok, JSON.stringify(r)); c.me = r.me; return c; }

test('server: register validates user and password, rejects duplicates (case-insensitive), and never stores the password in clear', () => {
  const { hub, store } = mk(); const c = client(hub);
  for (const [user, pass] of [['ab', 'secret1'], ['has space', 'secret1'], ['ÁÂ', 'secret1'], ['x'.repeat(17), 'secret1'], ['okname', '12345'], ['okname', 'x'.repeat(65)], ['okname', 7], [null, 'secret1'], [{}, 'secret1']]) assert.equal(c.req('register', { user, pass }).err, 'invalid', JSON.stringify([user, pass]));
  const r = c.req('register', { user: 'Hiep_Khach', pass: 'matkhau-dai' }); assert.ok(r.ok && r.token && r.user === 'hiep_khach');
  assert.equal(client(hub).req('register', { user: 'HIEP_KHACH', pass: 'khac-mk-123' }).err, 'exists');
  assert.ok(!JSON.stringify(store.db).includes('matkhau-dai'), 'password not stored in clear'); const a = store.db.accounts.hiep_khach; assert.ok(a.salt && a.hash && a.hash.length === 64);
});
test('server: login - wrong password and unknown user look identical; 5 failures lock the account for a minute, even for the right password', () => {
  const { hub } = mk(); const c = client(hub); c.req('register', { user: 'binh', pass: 'dung-mk-1' }); c.drop();
  const x = client(hub, '9.9.9.9'); const a = x.req('login', { user: 'binh', pass: 'sai-mk-1' }), b = x.req('login', { user: 'khongco', pass: 'sai-mk-1' }); assert.deepEqual([a.ok, a.err], [b.ok, b.err]); assert.equal(a.err, 'bad_credentials');
  for (let i = 0; i < 3; i++) x.req('login', { user: 'binh', pass: 'sai-mk-1' });
  assert.equal(x.req('login', { user: 'binh', pass: 'sai-mk-1' }).err, 'bad_credentials'); assert.equal(x.req('login', { user: 'binh', pass: 'dung-mk-1' }).err, 'locked', 'locked even with the right password');
  assert.equal(client(hub, '8.8.8.8').req('login', { user: 'binh', pass: 'dung-mk-1' }).err, 'locked', 'the lock is per account, not per connection');
  clock += 61000; assert.ok(client(hub, '9.9.9.9').req('login', { user: 'binh', pass: 'dung-mk-1' }).ok, 'works again after the lock expires');
});
test('server: logging in from a second place kicks the first session; a session token resumes without the password', () => {
  const { hub } = mk(); const a = client(hub); const r = a.req('register', { user: 'lan', pass: 'matkhau1' });
  const b = client(hub); assert.ok(b.req('login', { user: 'lan', pass: 'matkhau1' }).ok); assert.equal(a.last('kicked').reason, 'login_elsewhere'); assert.ok(a.sock.closed, 'old socket closed');
  const c = client(hub); assert.equal(c.req('resume', { token: 'sai' }).err, 'bad_token'); const rr = c.req('resume', { token: r.token }); assert.ok(rr.ok && rr.user === 'lan'); assert.equal(b.last('kicked').reason, 'login_elsewhere');
});
test('server: nothing but register/login/resume works before authenticating', () => {
  const { hub } = mk(); const c = client(hub);
  for (const t of ['chars', 'createChar', 'deleteChar', 'enter', 'pos', 'travel', 'chat', 'save', 'logout']) assert.equal(c.req(t, {}).err, 'auth', t);
});
test('server: createChar enforces the shared name/look rules, valid faction, unique names across accounts and at most 3 characters per account', () => {
  const { hub } = mk(); const c = account(hub);
  assert.equal(c.req('createChar', { name: 'a', look: look(), faction: 'Tong' }).err, 'invalid_name');
  assert.equal(c.req('createChar', { name: 'Tên Hợp Lệ', look: { outfit: '../../x' }, faction: 'Tong' }).err, 'invalid_look');
  assert.equal(c.req('createChar', { name: 'Tên Hợp Lệ', look: look(), faction: 'Liêu' }).err, 'invalid_faction');
  const r = c.req('createChar', { name: 'Kiếm Khách', look: look(), faction: 'Kim' }); assert.ok(r.ok && r.char.level === 1 && r.char.mapId === 'lang_hoa_binh' && r.char.faction === 'Kim');
  assert.equal(account(hub).req('createChar', { name: 'kiếm khách', look: look(), faction: 'Tong' }).err, 'name_taken', 'names are unique server-wide, case-insensitive');
  assert.ok(c.req('createChar', { name: 'Hai Hai', look: look(), faction: 'Tong' }).ok); assert.ok(c.req('createChar', { name: 'Ba Ba', look: look(), faction: 'Tong' }).ok);
  assert.equal(c.req('createChar', { name: 'Bon Bon', look: look(), faction: 'Tong' }).err, 'slots_full');
  assert.deepEqual(c.req('chars').chars.map(x => x.name), ['Kiếm Khách', 'Hai Hai', 'Ba Ba']); assert.equal(account(hub).req('chars').chars.length, 0, 'accounts only see their own characters');
});
test('server: deleteChar needs the exact name typed as confirmation, only works on your own characters and not while in the world', () => {
  const { hub } = mk(); const a = withChar(hub, 'Nguoi Mot'), b = withChar(hub, 'Nguoi Hai');
  assert.equal(a.req('deleteChar', { char: b.charId, name: 'Nguoi Hai' }).err, 'not_found', 'cannot delete someone else\'s');
  assert.equal(a.req('deleteChar', { char: a.charId, name: 'sai ten' }).err, 'confirm'); a.req('enter', { char: a.charId }); assert.equal(a.req('deleteChar', { char: a.charId, name: 'Nguoi Mot' }).err, 'in_world');
  a.req('logout'); assert.ok(a.req('deleteChar', { char: a.charId, name: 'Nguoi Mot' }).ok); assert.equal(a.req('chars').chars.length, 0);
  assert.ok(account(hub).req('createChar', { name: 'Nguoi Mot', look: look(), faction: 'Tong' }).ok, 'the name is free again');
});
test('server: enter puts the character in the world; players on the same map see each other, other maps do not', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'), b = withChar(hub, 'Bravo'); a.clear();
  const r = b.req('enter', { char: b.charId }); assert.ok(r.ok); assert.deepEqual(r.players.map(p => p.name), ['Alpha']); assert.equal(r.me.mapId, 'lang_hoa_binh');
  const j = a.last('join'); assert.ok(j && j.p.name === 'Bravo' && j.p.look.outfit === 'vodang_nam' && j.p.faction === 'Tong' && typeof j.p.x === 'number');
  assert.equal(b.req('enter', { char: b.charId }).err, 'already_in_world'); assert.equal(account(hub).req('enter', { char: b.charId }).err, 'not_found', 'cannot enter someone else\'s character');
});
test('server: pos accepts a plausible step and rejects teleports, walls, out-of-map and garbage with a correction', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'), b = inWorld(hub, 'Bravo'); const s = a.me; a.clear();
  clock += 500; assert.ok(a.req('pos', { x: s.x + 1, y: s.y, f: 0.5 }).ok); clock += 500;
  const far = a.req('pos', { x: s.x + 30, y: s.y }); assert.equal(far.err, 'speed'); assert.deepEqual([far.x, far.y], [s.x + 1, s.y], 'told where it really is');
  const M = GD.Data.Maps.lang_hoa_binh; let wall = null; for (let y = 0; y < M.h && !wall; y++) for (let x = 0; x < M.w; x++) if (M.tiles[y][x] === 3) { wall = { x, y }; break; }
  const w = hub.__world.teleportForTest(a.me.id, wall.x - 1, wall.y); clock += 500; assert.equal(a.req('pos', { x: wall.x, y: wall.y }).err, 'blocked');
  for (const bad of [{ x: NaN, y: 1 }, { x: 'a', y: 1 }, { x: -5, y: 3 }, { x: 1e9, y: 1e9 }, { x: null, y: null }, {}]) assert.ok(!a.req('pos', bad).ok, JSON.stringify(bad));
});
test('server: speed hackers are kicked after repeated violations', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'); const s = a.me; let i = 0;
  for (; i < 40 && !a.sock.closed; i++) { clock += 300; a.req('pos', { x: s.x + 40, y: s.y }); }
  assert.ok(a.sock.closed && a.last('kicked').reason === 'cheating', 'kicked after ' + i);
});
test('server: movement reaches the other players in snapshots, and only changes are sent', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'), b = inWorld(hub, 'Bravo'); const s = a.me; hub.tick(0.25); b.clear();
  clock += 400; a.req('pos', { x: s.x + 1, y: s.y + 1, f: 1.2 }); hub.tick(0.25);
  const snap = b.last('snap'); assert.ok(snap, 'got a snapshot'); const me = snap.p.find(p => p[0] === a.me.id); assert.ok(me && Math.abs(me[1] - (s.x + 1)) < 1e-9 && Math.abs(me[2] - (s.y + 1)) < 1e-9 && Math.abs(me[3] - 1.2) < 1e-9);
  b.clear(); hub.tick(0.25); hub.tick(0.25); assert.equal(b.push('snap').length, 0, 'nothing moved, nothing sent');
});
test('server: area of interest - far players are not in the snapshot', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'), b = inWorld(hub, 'Bravo'); hub.__world.teleportForTest(b.me.id, a.me.x + 45, a.me.y); hub.tick(0.25); a.clear();
  hub.__world.teleportForTest(b.me.id, a.me.x + 46, a.me.y); hub.tick(0.25); assert.ok(!(a.last('snap') || { p: [] }).p.some(p => p[0] === b.me.id));
});
test('server: travel only works next to a portal that leads there, then players on both maps see the leave and the join', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'), b = inWorld(hub, 'Bravo'); const M = GD.Data.Maps.lang_hoa_binh, pt = M.portals[0];
  assert.equal(a.req('travel', { to: pt.to }).err, 'not_near_portal'); assert.equal(a.req('travel', { to: 'khong_co' }).err, 'invalid');
  hub.__world.teleportForTest(a.me.id, pt.x, pt.y); b.clear(); const r = a.req('travel', { to: pt.to }); assert.ok(r.ok && r.me.mapId === pt.to && r.me.x === pt.toX && r.me.y === pt.toY);
  assert.equal(b.last('leave').id, a.me.id); assert.equal(r.players.length, 0); const c = inWorld(hub, 'Charlie'); hub.__world.teleportForTest(c.me.id, M.portals[0].x, M.portals[0].y); a.clear(); assert.ok(c.req('travel', { to: pt.to }).ok); assert.equal(a.last('join').p.name, 'Charlie');
});
test('server: dungeons and battlegrounds are private instances - nobody shares them', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'), b = inWorld(hub, 'Bravo'); b.clear();
  const r = a.req('instance', { map: 'chientruong' }); assert.ok(r.ok && r.me.mapId === 'chientruong' && r.players.length === 0); assert.equal(b.last('leave').id, a.me.id);
  assert.equal(b.req('instance', { map: 'huongthuy' }).err, 'invalid', 'only dungeon/battleground maps can be entered this way'); assert.ok(b.req('instance', { map: 'chientruong' }).ok); assert.equal(b.last('join'), undefined);
  assert.equal(hub.__world.visibleTo(a.me.id).length, 0);
});
test('server: returning to town works from any map (death, recall) but not constantly, and not when already there', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'); hub.__world.setMapForTest(a.me.id, 'duongchau'); assert.equal(a.req('travel', { to: 'duongchau' }).err, 'invalid', 'already in town');
  hub.__world.setMapForTest(a.me.id, 'huongthuy'); const r = a.req('travel', { to: 'duongchau' }); assert.ok(r.ok && r.me.mapId === 'duongchau' && r.me.x === GD.Data.Maps.duongchau.spawn.x);
  hub.__world.setMapForTest(a.me.id, 'huongthuy'); assert.equal(a.req('travel', { to: 'duongchau' }).err, 'too_often'); clock += 11000; assert.ok(a.req('travel', { to: 'duongchau' }).ok);
});
test('server: Thông Thiên Lệnh / Hồi Thành Phù jump (via tele): any normal map from anywhere, not constantly, never into an instance, level gates still hold', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'); const M = GD.Data.Maps;
  let r = a.req('travel', { to: 'hoa_dia', via: 'tele' }); assert.ok(r.ok && r.me.mapId === 'hoa_dia' && r.me.x === M.hoa_dia.spawn.x && r.me.y === M.hoa_dia.spawn.y, 'far across the world without any portal');
  assert.equal(a.req('travel', { to: 'sa_mac', via: 'tele' }).err, 'too_often'); clock += 4000; assert.ok(a.req('travel', { to: 'sa_mac', via: 'tele' }).ok);
  clock += 4000; assert.equal(a.req('travel', { to: 'sa_mac', via: 'tele' }).err, 'invalid', 'already there'); assert.equal(a.req('travel', { to: 'khong_co', via: 'tele' }).err, 'invalid');
  assert.equal(a.req('travel', { to: 'chientruong', via: 'tele' }).err, 'invalid'); assert.equal(a.req('travel', { to: 'phoban_hang', via: 'tele' }).err, 'invalid');
  assert.equal(a.req('travel', { to: 'huongthuy' }).err, 'not_near_portal', 'without via the portal rule still applies');
  const HM = hub.__world.maps; HM.hoa_dia.req = { level: 99 };
  try { clock += 4000; assert.equal(a.req('travel', { to: 'hoa_dia', via: 'tele' }).err, 'level'); } finally { delete HM.hoa_dia.req; }
  assert.ok(a.req('instance', { map: 'chientruong' }).ok); clock += 4000; assert.equal(a.req('travel', { to: 'huongthuy', via: 'tele' }).err, 'invalid', 'cannot tele out of an instance');
});
test('server: inside a private instance the client may reposition freely (respawn at the camp), but never into walls or out of the map', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'); assert.ok(a.req('instance', { map: 'chientruong' }).ok); clock += 300;
  const M = GD.Data.Maps.chientruong; let spot = null; for (let x = M.w - 3; x > 0 && !spot; x--) if (M.tiles[M.spawn.y][x] !== 3) spot = { x, y: M.spawn.y };
  assert.ok(a.req('pos', { x: spot.x, y: spot.y }).ok, 'far but walkable'); assert.equal(a.req('pos', { x: -3, y: 4 }).err, 'blocked'); assert.equal(a.req('pos', { x: 1e9, y: 4 }).err, 'blocked');
});
test('server: public chat reaches everyone in the world with the real sender; text is trimmed, stripped of control characters and capped', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'), b = inWorld(hub, 'Bravo'); const far = inWorld(hub, 'Carol'); hub.__world.setMapForTest(far.me.id, 'huongthuy'); b.clear(); far.clear();
  assert.ok(a.req('chat', { channel: 'tonghop', text: '  xin chào\u0007\n cả nhà  ' }).ok); const m = b.last('chat'); assert.deepEqual([m.channel, m.sender, m.text], ['tonghop', 'Alpha', 'xin chào cả nhà']); assert.equal(far.last('chat').sender, 'Alpha', 'world channel reaches other maps');
  clock += 2000; a.req('chat', { channel: 'tonghop', text: 'x'.repeat(500) }); assert.equal(b.last('chat').text.length, 120);
  clock += 2000; b.clear(); far.clear(); assert.ok(a.req('chat', { channel: 'khac', text: 'chỉ trong bản đồ' }).ok); assert.ok(b.last('chat') && !far.last('chat'), 'the khac channel is local to the map');
  assert.equal(a.req('chat', { channel: 'tonghop', text: '   ' }).err, 'empty'); assert.equal(a.req('chat', { channel: 'noway', text: 'hi' }).err, 'invalid');
});
test('server: public chat is rate limited per player; whispers go only to the named online player and echo back to the sender', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'), b = inWorld(hub, 'Bravo'), c = inWorld(hub, 'Carol'); clock += 5000;
  assert.ok(a.req('chat', { channel: 'tonghop', text: 'một' }).ok); assert.equal(a.req('chat', { channel: 'tonghop', text: 'hai' }).err, 'slow_down'); clock += 1600; assert.ok(a.req('chat', { channel: 'tonghop', text: 'hai' }).ok);
  b.clear(); c.clear(); a.clear(); assert.ok(a.req('chat', { channel: 'mat', to: 'bravo', text: 'bí mật' }).ok);
  assert.deepEqual([b.last('chat').channel, b.last('chat').sender, b.last('chat').to], ['mat', 'Alpha', 'Bravo']); assert.equal(a.last('chat').text, 'bí mật'); assert.equal(c.last('chat'), undefined, 'a third player sees nothing');
  assert.equal(a.req('chat', { channel: 'mat', to: 'khongco', text: 'alo' }).err, 'offline'); assert.equal(a.req('chat', { channel: 'mat', to: 'Alpha', text: 'alo' }).err, 'self');
});
test('server: save stores the client state blob for the character; entering again returns it, and junk or oversized blobs are refused', () => {
  const { hub, store } = mk(); const a = withChar(hub, 'Alpha'); a.req('enter', { char: a.charId });
  const blob = JSON.stringify({ v: 2, level: 37, name: 'Alpha', wallet: { luong: 5 } }); clock += 6000; assert.ok(a.req('save', { state: blob }).ok); assert.equal(store.db.chars[a.charId].level, 37);
  assert.equal(a.req('save', { state: blob }).err, 'too_often'); clock += 6000; assert.equal(a.req('save', { state: '{not json' }).err, 'invalid'); assert.equal(a.req('save', { state: JSON.stringify({ level: 500 }) }).err, 'invalid'); assert.equal(a.req('save', { state: 'x'.repeat(400001) }).err, 'invalid');
  a.req('logout'); const r = a.req('enter', { char: a.charId }); assert.equal(r.state, blob); assert.equal(a.req('chars').chars[0].level, 37);
});
test('server: disconnect removes the player, tells the others and remembers the position for next time', () => {
  const { hub, store } = mk(); const a = inWorld(hub, 'Alpha'), b = inWorld(hub, 'Bravo'); clock += 500; a.req('pos', { x: a.me.x + 2, y: a.me.y }); b.clear(); a.drop();
  assert.equal(b.last('leave').id, a.me.id); assert.deepEqual([store.db.chars[a.charId].tile.x, store.db.chars[a.charId].tile.y], [a.me.x + 2, a.me.y]);
  const a2 = client(hub); a2.req('login', { user: a.user, pass: 'secret1' }); assert.equal(a2.req('enter', { char: a.charId }).me.x, a.me.x + 2);
});
test('server: malformed input never crashes the hub and is answered with an error', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha');
  for (const s of ['', '{', 'null', '[]', '"x"', '123', '{"type":5}', '{"type":"__proto__"}', '{"type":"constructor","id":1}', '{"type":"pos","x":1}', '\u0000\u0001', JSON.stringify({ type: 'chat', channel: ['a'], text: { a: 1 } })]) assert.doesNotThrow(() => a.raw(s), s);
  assert.equal(a.req('nope').err, 'unknown'); assert.ok(a.req('chars').ok, 'still alive'); assert.doesNotThrow(() => a.raw('x'.repeat(20000)));
  assert.equal(a.last('res') && true, true);
});
test('server: flooding a connection with messages is answered with rate errors, and keeps going for long floods by kicking', () => {
  const { hub } = mk(); const a = inWorld(hub, 'Alpha'); let limited = 0; for (let i = 0; i < 200 && !a.sock.closed; i++) if (a.req('chars').err === 'rate') limited++;
  assert.ok(limited > 50, 'rate limited: ' + limited); clock += 2000; assert.ok(a.sock.closed || a.req('chars').ok, 'recovers after a pause unless kicked');
});
test('server: file store survives a restart and writes atomically', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-')), file = path.join(dir, 'db.json'); const s1 = createFileStore(file, { delay: 0 }); const hub = createHub({ store: s1, now: () => clock });
  const c = client(hub); assert.ok(c.req('register', { user: 'persist', pass: 'matkhau1' }).ok); assert.ok(c.req('createChar', { name: 'Con Nguoi', look: look(), faction: 'Tong' }).ok); s1.flush();
  assert.ok(fs.existsSync(file) && !fs.existsSync(file + '.tmp')); const s2 = createFileStore(file); const hub2 = createHub({ store: s2, now: () => clock }); const d = client(hub2); assert.ok(d.req('login', { user: 'persist', pass: 'matkhau1' }).ok); assert.equal(d.req('chars').chars[0].name, 'Con Nguoi');
  fs.writeFileSync(file, '{broken'); assert.doesNotThrow(() => createFileStore(file), 'a corrupt file does not crash start-up'); fs.rmSync(dir, { recursive: true });
});
