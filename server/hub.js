// Trung tâm máy chủ game: tài khoản, nhân vật, thế giới chung (vị trí, bản đồ, chat). Không biết gì về mạng:
// nhận ổ cắm {send(str), close()} và chuỗi tin nhắn, nên kiểm thử đồng bộ được bằng ổ cắm giả và đồng hồ giả.
// Nguyên tắc: không tin client. Mọi thứ client gửi (tên, vị trí, chat, bản lưu) đều bị kiểm tra; vị trí chỉ được nhích theo tốc độ thật.
const { hashPassword, verifyPassword, newToken } = require('./auth');
const GDM = require('./gamedata'), GD = GDM.load(), Maps = GD.Data.Maps;

const LIM = {
  MAX_RAW: 600000, MAX_SMALL: 4096, MAX_SAVE: 400000,
  MSG_PER_SEC: 40, FLOOD_KICK: 600,           // tin/giây mỗi kết nối; số tin bị chặn trong một giây thì ngắt kết nối
  LOGIN_FAILS: 5, LOCK_MS: 60000, REG_PER_HOUR_IP: 20, TOKEN_MS: 7 * 86400000,
  SLOTS: 3, CHAT_GAP: 1500, WHISPER_GAP: 500, CHAT_LEN: 120, SAVE_GAP: 5000,
  TOWN_GAP: 10000, TELE_GAP: 3000, MAX_SPEED: 11,                               // ô/giây tối đa chấp nhận (đi bộ 4, cưỡi ngựa 6.4, chạy nước rút trên ngựa 9.6, phi thân 10; còn dư để trừ trễ mạng)
  POS_SLACK: 1.6, MAX_DT: 3, MIN_DT: 0.2,      // dung sai: cho phép thêm vài ô; thời gian tính tối đa 3 giây, tối thiểu 0.2 giây
  CHEAT_N: 10, CHEAT_WINDOW: 10000,
  AOI: 40, SNAP_EVERY: 0.2, IDLE_MS: 90000, AUTOSAVE_S: 30,
};
const USER_RE = /^[a-z0-9_]{3,16}$/;
const CTRL = /[\u0000-\u001f\u007f-\u009f]/g;
const FACTIONS = ['Tong', 'Kim'], TOWN = 'duongchau';
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const clean = (s, n) => String(s).replace(CTRL, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const isInstanceMap = id => !!(Maps[id] && (Maps[id].dungeon || Maps[id].battleground));
const walkable = (mapId, x, y) => GDM.walkable(GD, mapId, x, y);   // cùng mặt đế vật như client

function createHub(opts) {
  const store = opts.store, db = store.db, now = opts.now || Date.now, log = opts.log || (() => {});
  const conns = new Set(), sessions = new Map(), online = new Map(), players = new Map(), byName = new Map(), fails = new Map(), regs = new Map();
  let snapAcc = 0, saveAcc = 0;

  // ---------- gửi nhận ----------
  const out = (conn, obj) => { if (conn.closed) return; try { conn.sock.send(JSON.stringify(obj)); } catch (e) { /* ổ cắm đã đóng */ } };
  const res = (conn, msg, obj) => { if (msg && msg.id !== undefined) out(conn, Object.assign({ type: 'res', id: msg.id, ok: true }, obj)); };
  const fail = (conn, msg, err, extra) => { out(conn, Object.assign({ type: msg && msg.id !== undefined ? 'res' : 'err', id: msg && msg.id, ok: false, err }, extra)); };

  // ---------- thế giới ----------
  const roomOf = p => isInstanceMap(p.mapId) ? p.mapId + '#' + p.id : p.mapId;
  const inRoom = p => { const r = roomOf(p), a = []; for (const q of players.values()) if (q !== p && roomOf(q) === r) a.push(q); return a; };
  // phái đọc từ bản lưu của khách (như cấp độ: máy chủ chưa kiểm chứng được), chỉ nhận id phái có thật
  const sectOf = v => (typeof v === 'string' && GD.Data.Sects && GD.Data.Sects[v] ? v : null);
  // điều kiện vào bản đồ (cấp, phái) — dùng cho cả cổng lẫn dịch chuyển; trả lý do từ chối hoặc null
  const entryBar = (p, id) => { const rq = Maps[id].req; if (!rq) return null; if (rq.level && p.level < rq.level) return 'level'; if (rq.sect && p.sect !== rq.sect) return 'sect'; return null; };
  const pub = p => ({ id: p.id, name: p.name, level: p.level, look: p.look, faction: p.faction, mapId: p.mapId, x: p.x, y: p.y, f: p.f });
  const spawnOf = id => {const p=Maps[id].spawn;return GDM.nearestFree(GD,id,p.x,p.y)||p;};
  function persist(p) {
    const c = db.chars[p.id]; if (!c) return;
    if (isInstanceMap(p.mapId)) { c.mapId = 'duongchau'; c.tile = { x: spawnOf('duongchau').x, y: spawnOf('duongchau').y }; } else { c.mapId = p.mapId; c.tile = { x: p.x, y: p.y }; }
    store.dirty();
  }
  function joinWorld(p) { for (const q of inRoom(p)) out(q.conn, { type: 'join', p: pub(p) }); p.seen = new Map(); p.ver = (p.ver || 0) + 1; }
  function leaveRoom(p) { for (const q of inRoom(p)) { out(q.conn, { type: 'leave', id: p.id }); q.seen.delete(p.id); } }
  function leaveWorld(conn) {
    const p = conn.player; if (!p) return; leaveRoom(p); persist(p); players.delete(p.id); byName.delete(p.name.toLowerCase()); conn.player = null;
  }
  function placeIn(p, mapId, x, y) { const q=GDM.nearestFree(GD,mapId,x,y)||spawnOf(mapId);x=q.x;y=q.y;leaveRoom(p); p.mapId = mapId; p.x = x; p.y = y; p.lastPosT = now(); joinWorld(p); }
  const enterInfo = p => ({ me: pub(p), mapId: p.mapId, players: inRoom(p).map(pub) });
  function kick(conn, reason) { out(conn, { type: 'kicked', reason }); drop(conn); try { conn.sock.close(); } catch (e) { /* đã đóng */ } }
  function drop(conn) {
    if (conn.closed && !conn.player) return; leaveWorld(conn); conn.closed = true; conns.delete(conn);
    if (conn.user && online.get(conn.user) === conn) online.delete(conn.user);
  }

  // ---------- tài khoản ----------
  function authOk(conn, user) {
    const old = online.get(user); if (old && old !== conn) kick(old, 'login_elsewhere');
    conn.user = user; online.set(user, conn);
    const token = newToken(); sessions.set(token, { user, exp: now() + LIM.TOKEN_MS }); return token;
  }
  const charView = c => ({ id: c.id, name: c.name, level: c.level, sect: sectOf(c.sect), look: c.look, faction: c.faction, mapId: c.mapId });
  const myChars = conn => (db.accounts[conn.user].chars || []).map(id => db.chars[id]).filter(Boolean);

  const H = {
    ping(conn, m) { res(conn, m, { t: now() }); },
    register(conn, m) {
      const user = typeof m.user === 'string' ? m.user.trim().toLowerCase() : '', pass = m.pass;
      if (!USER_RE.test(user) || typeof pass !== 'string' || pass.length < 6 || pass.length > 64) return fail(conn, m, 'invalid');
      const k = conn.ip, r = regs.get(k) || { n: 0, t: now() }; if (now() - r.t > 3600000) { r.n = 0; r.t = now(); } if (r.n >= LIM.REG_PER_HOUR_IP) return fail(conn, m, 'too_many');
      if (Object.prototype.hasOwnProperty.call(db.accounts, user)) return fail(conn, m, 'exists');
      r.n++; regs.set(k, r); const h = hashPassword(pass); db.accounts[user] = { user, salt: h.salt, hash: h.hash, created: now(), chars: [] }; store.dirty();
      res(conn, m, { user, token: authOk(conn, user) });
    },
    login(conn, m) {
      const user = typeof m.user === 'string' ? m.user.trim().toLowerCase() : '', pass = typeof m.pass === 'string' ? m.pass : '';
      if (!USER_RE.test(user) || pass.length > 64) return fail(conn, m, 'bad_credentials');
      const f = fails.get(user) || { n: 0, until: 0 }; if (f.until > now()) return fail(conn, m, 'locked');
      const rec = Object.prototype.hasOwnProperty.call(db.accounts, user) ? db.accounts[user] : null;
      if (!verifyPassword(pass, rec)) { f.n++; if (f.n >= LIM.LOGIN_FAILS) { f.until = now() + LIM.LOCK_MS; f.n = 0; } if (fails.size > 10000) fails.clear(); fails.set(user, f); return fail(conn, m, 'bad_credentials'); }
      fails.delete(user); res(conn, m, { user, token: authOk(conn, user) });
    },
    resume(conn, m) {
      const s = typeof m.token === 'string' ? sessions.get(m.token) : null; if (!s || s.exp < now() || !db.accounts[s.user]) return fail(conn, m, 'bad_token');
      conn.user = null; const old = online.get(s.user); if (old && old !== conn) kick(old, 'login_elsewhere'); conn.user = s.user; online.set(s.user, conn); res(conn, m, { user: s.user, token: m.token });
    },
    logout(conn, m) { leaveWorld(conn); res(conn, m, {}); },
    chars(conn, m) { res(conn, m, { chars: myChars(conn).map(charView) }); },
    createChar(conn, m) {
      const acc = db.accounts[conn.user], nm = GD.Create.validateName(m.name); if (!nm.ok) return fail(conn, m, 'invalid_name');
      if (!GD.Create.validateLook(m.look)) return fail(conn, m, 'invalid_look'); if (!FACTIONS.includes(m.faction)) return fail(conn, m, 'invalid_faction');
      if (myChars(conn).length >= LIM.SLOTS) return fail(conn, m, 'slots_full');
      const key = nm.name.toLowerCase(); if (Object.values(db.chars).some(c => c.name.toLowerCase() === key)) return fail(conn, m, 'name_taken');
      const id = db.nextId++, sp = spawnOf('duongchau');
      const c = { id, owner: conn.user, name: nm.name, look: m.look, faction: m.faction, level: 1, mapId: 'duongchau', tile: { x: sp.x, y: sp.y }, state: null, created: now() };
      db.chars[id] = c; acc.chars.push(id); store.dirty(); res(conn, m, { char: charView(c) });
    },
    deleteChar(conn, m) {
      const id = Number(m.char), c = db.chars[id]; if (!c || c.owner !== conn.user) return fail(conn, m, 'not_found');
      if (players.has(id)) return fail(conn, m, 'in_world'); if (m.name !== c.name) return fail(conn, m, 'confirm');
      delete db.chars[id]; const a = db.accounts[conn.user]; a.chars = a.chars.filter(x => x !== id); store.dirty(); res(conn, m, {});
    },
    enter(conn, m) {
      if (conn.player) return fail(conn, m, 'already_in_world'); const id = Number(m.char), c = db.chars[id]; if (!c || c.owner !== conn.user) return fail(conn, m, 'not_found');
      if (players.has(id)) return fail(conn, m, 'already_in_world');
      let mapId = Maps[c.mapId] && !isInstanceMap(c.mapId) ? c.mapId : 'duongchau', x = c.tile && c.tile.x, y = c.tile && c.tile.y;
      if (!GDM.positionFree(GD,mapId,x,y)) { x = spawnOf(mapId).x; y = spawnOf(mapId).y; }
      const p = { id, conn, name: c.name, level: c.level, look: c.look, faction: c.faction, mapId, x, y, f: 0, lastPosT: now(), viol: [], lastChat: -1e9, lastWhisper: -1e9, lastTown: -1e9, lastTele: -1e9, lastSave: -1e9, seen: new Map(), ver: 1 };
      players.set(id, p); byName.set(p.name.toLowerCase(), p); conn.player = p; joinWorld(p);
      res(conn, m, Object.assign(enterInfo(p), { state: c.state || null, t: now() }));
    },
    pos(conn, m) {
      const p = conn.player; if (!p) return fail(conn, m, 'not_in_world');
      if (!isNum(m.x) || !isNum(m.y)) return fail(conn, m, 'invalid');
      const dt = Math.min(LIM.MAX_DT, Math.max(LIM.MIN_DT, (now() - p.lastPosT) / 1000)), d = Math.hypot(m.x - p.x, m.y - p.y);
      const bad = d > LIM.MAX_SPEED * dt + LIM.POS_SLACK && !isInstanceMap(p.mapId) ? 'speed' : !GDM.positionFree(GD,p.mapId,m.x,m.y) ? 'blocked' : null;
      if (bad) {
        const t = now(); p.viol = p.viol.filter(x => t - x < LIM.CHEAT_WINDOW); p.viol.push(t);
        out(conn, { type: 'correct', x: p.x, y: p.y, why: bad }); fail(conn, m, bad, { x: p.x, y: p.y });
        if (p.viol.length >= LIM.CHEAT_N) kick(conn, 'cheating'); return;
      }
      p.x = m.x; p.y = m.y; if (isNum(m.f)) p.f = m.f; p.s = Number.isInteger(m.s) && m.s >= 0 && m.s < 1024 ? m.s : 0; p.lastPosT = now(); p.ver++; res(conn, m, {});
    },
    travel(conn, m) {
      const p = conn.player; if (!p) return fail(conn, m, 'not_in_world'); if (typeof m.to !== 'string' || !Maps[m.to] || isInstanceMap(m.to)) return fail(conn, m, 'invalid');
      if (m.via === 'tele') {                      // Thông Thiên Lệnh / Hồi Thành Phù: tới bản đồ thường bất kỳ, không cần cổng (có/không có lệnh bài do bản lưu của khách, không kiểm chứng được)
        if (isInstanceMap(p.mapId) || p.mapId === m.to) return fail(conn, m, 'invalid');
        const bar = entryBar(p, m.to); if (bar) return fail(conn, m, bar);
        if (now() - p.lastTele < LIM.TELE_GAP) return fail(conn, m, 'too_often');
        p.lastTele = now(); placeIn(p, m.to, spawnOf(m.to).x, spawnOf(m.to).y); return res(conn, m, enterInfo(p));
      }
      if (m.to === TOWN) {                         // về thành (chết, hồi thành): từ bất cứ đâu, nhưng không liên tục
        if (p.mapId === TOWN) return fail(conn, m, 'invalid'); if (now() - p.lastTown < LIM.TOWN_GAP) return fail(conn, m, 'too_often');
        p.lastTown = now(); placeIn(p, TOWN, spawnOf(TOWN).x, spawnOf(TOWN).y); return res(conn, m, enterInfo(p));
      }
      const pt = (Maps[p.mapId].portals || []).find(q => q.to === m.to && cheb(q, { x: p.x, y: p.y }) <= 3); if (!pt) return fail(conn, m, 'not_near_portal');
      const bar = entryBar(p, m.to); if (bar) return fail(conn, m, bar);
      placeIn(p, m.to, pt.toX, pt.toY); res(conn, m, enterInfo(p));
    },
    instance(conn, m) {
      const p = conn.player; if (!p) return fail(conn, m, 'not_in_world'); if (typeof m.map !== 'string' || !isInstanceMap(m.map)) return fail(conn, m, 'invalid');
      placeIn(p, m.map, spawnOf(m.map).x, spawnOf(m.map).y); res(conn, m, enterInfo(p));
    },
    chat(conn, m) {
      const p = conn.player; if (!p) return fail(conn, m, 'not_in_world');
      if (!['tonghop', 'khac', 'mat'].includes(m.channel) || typeof m.text !== 'string') return fail(conn, m, 'invalid');
      const text = clean(m.text, LIM.CHAT_LEN); if (!text) return fail(conn, m, 'empty');
      const t = now();
      if (m.channel === 'mat') {
        const to = typeof m.to === 'string' ? byName.get(m.to.trim().toLowerCase()) : null; if (!to) return fail(conn, m, 'offline'); if (to === p) return fail(conn, m, 'self');
        if (t - p.lastWhisper < LIM.WHISPER_GAP) return fail(conn, m, 'slow_down');
        p.lastWhisper = t; const msg = { type: 'chat', channel: 'mat', sender: p.name, to: to.name, text }; out(to.conn, msg); out(conn, msg); return res(conn, m, {});
      }
      if (t - p.lastChat < LIM.CHAT_GAP) return fail(conn, m, 'slow_down');
      p.lastChat = t; const msg = { type: 'chat', channel: m.channel, sender: p.name, text };
      if (m.channel === 'tonghop') { for (const q of players.values()) out(q.conn, msg); } else { out(conn, msg); for (const q of inRoom(p)) out(q.conn, msg); }
      res(conn, m, {});
    },
    save(conn, m) {
      const p = conn.player; if (!p) return fail(conn, m, 'not_in_world'); if (typeof m.state !== 'string' || m.state.length > LIM.MAX_SAVE) return fail(conn, m, 'invalid');
      let o; try { o = JSON.parse(m.state); } catch (e) { return fail(conn, m, 'invalid'); } if (!o || typeof o !== 'object' || !Number.isInteger(o.level) || o.level < 1 || o.level > 99) return fail(conn, m, 'invalid');
      if (now() - p.lastSave < LIM.SAVE_GAP) return fail(conn, m, 'too_often');
      p.lastSave = now(); const c = db.chars[p.id]; c.state = m.state; c.level = o.level; c.sect = p.sect = sectOf(o.sect); store.dirty();
      if (p.level !== o.level) { p.level = o.level; for (const q of inRoom(p)) out(q.conn, { type: 'lvl', id: p.id, level: p.level }); } res(conn, m, {});
    },
  };
  const OPEN = new Set(['ping', 'register', 'login', 'resume']);

  // ---------- vào / ra ----------
  function connect(sock, ip) { const conn = { id: conns.size + 1, sock, ip: ip || '?', user: null, player: null, closed: false, win: { t: now(), n: 0, over: 0 }, lastSeen: now() }; conns.add(conn); return conn; }
  function message(conn, raw) {
    if (conn.closed) return; const t = now(); conn.lastSeen = t;
    const w = conn.win; if (t - w.t >= 1000) { w.t = t; w.n = 0; w.over = 0; } w.n++;
    let m = null; try { if (typeof raw === 'string' && raw.length <= LIM.MAX_RAW) m = JSON.parse(raw); } catch (e) { m = null; }
    const id = m && typeof m === 'object' && !Array.isArray(m) ? m.id : undefined; const stub = { id: typeof id === 'number' || typeof id === 'string' ? id : undefined };
    if (w.n > LIM.MSG_PER_SEC) { w.over++; fail(conn, stub, 'rate'); if (w.over >= LIM.FLOOD_KICK) kick(conn, 'flood'); return; }
    if (typeof raw !== 'string' || raw.length > LIM.MAX_RAW) return fail(conn, stub, 'too_big');
    if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.type !== 'string') return fail(conn, stub, 'invalid');
    if (m.type !== 'save' && raw.length > LIM.MAX_SMALL) return fail(conn, stub, 'too_big');
    if (!Object.prototype.hasOwnProperty.call(H, m.type)) return fail(conn, m, 'unknown');
    if (!OPEN.has(m.type) && !conn.user) return fail(conn, m, 'auth');
    try { H[m.type](conn, m); } catch (e) { log('lỗi xử lý ' + m.type + ': ' + (e && e.stack || e)); fail(conn, m, 'server_error'); }
  }
  function disconnect(conn) { drop(conn); }

  // ---------- nhịp thế giới ----------
  function tick(dt) {
    snapAcc += dt; saveAcc += dt; const t = now();
    for (const c of Array.from(conns)) if (t - c.lastSeen > LIM.IDLE_MS) { kick(c, 'idle'); }
    for (const [k, s] of sessions) if (s.exp < t) sessions.delete(k);
    if (saveAcc >= LIM.AUTOSAVE_S) { saveAcc = 0; for (const p of players.values()) persist(p); }
    if (snapAcc < LIM.SNAP_EVERY) return; snapAcc = 0;
    const rooms = new Map(); for (const p of players.values()) { const r = roomOf(p); (rooms.get(r) || rooms.set(r, []).get(r)).push(p); }
    for (const list of rooms.values()) for (const v of list) {
      const arr = [];
      for (const o of list) {
        if (o === v) continue; const near = cheb(o, v) <= LIM.AOI;
        if (!near) { v.seen.delete(o.id); continue; }
        if (v.seen.get(o.id) !== o.ver) { v.seen.set(o.id, o.ver); arr.push([o.id, o.x, o.y, o.f, o.s | 0]); }
      }
      if (arr.length) out(v.conn, { type: 'snap', t, p: arr });
    }
  }

  const world = {
    maps: Maps,
    teleportForTest(id, x, y) { const p = players.get(id); p.x = x; p.y = y; p.lastPosT = now(); p.ver++; return p; },
    setMapForTest(id, mapId) { const p = players.get(id); placeIn(p, mapId, spawnOf(mapId).x, spawnOf(mapId).y); },
    visibleTo(id) { const p = players.get(id); return p ? inRoom(p).map(pub) : []; },
    count: () => players.size,
  };
  const stats = () => ({ conns: conns.size, players: players.size, accounts: Object.keys(db.accounts).length, chars: Object.keys(db.chars).length });
  return { connect, message, disconnect, tick, stats, __world: world, LIM };
}
module.exports = { createHub, LIM };
