(function () {
  // Chế độ online phía client: người chơi khác (hiện như bot nhưng do máy chủ điều khiển), báo vị trí của mình, chat thật.
  const G = globalThis.Game, N = G.Net, C = G.Chat;
  const O = G.Online = { remotes: [], busy: false, selfId: null, host: {} };
  let byId = new Map(), offs = [], posT = 0, last = null;
  const MIN_SPEED = 4, MAX_SPEED = 12, TELEPORT = 8, POS_EVERY = 0.2, LIVE = ['tonghop', 'khac', 'mat'];
  const num = v => typeof v === 'number' && Number.isFinite(v);
  const okPlayer = p => !!p && Number.isInteger(p.id) && typeof p.name === 'string' && p.name.length > 0 && p.name.length <= 40 && num(p.x) && num(p.y) && Number.isInteger(p.level) && p.level >= 1 && p.level <= 99 && (p.faction === 'Tong' || p.faction === 'Kim') && G.Create.validateLook(p.look);
  function make(p) {
    const r = new G.Entities.Bot({ name: p.name, level: p.level, faction: p.faction, tile: { x: Math.round(p.x), y: Math.round(p.y) } });
    Object.assign(r, { remote: true, id: p.id, look: p.look, mounted: false, guild: null, rank: null, target: { x: p.x, y: p.y, f: p.f || 0 }, state: 'stand' }); r.teleport(p);
    r.update = function (dt) {
      const t = this.target, dx = t.x - this.pos.x, dy = t.y - this.pos.y, d = Math.hypot(dx, dy);
      if (d > TELEPORT) { this.teleport(t); this.tile = { x: Math.round(t.x), y: Math.round(t.y) }; return; }
      if (d < 1e-6) { this.path = []; if (num(t.f)) this.facing = t.f; return; }
      this.speed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, d * 4)); this.path = [{ x: t.x, y: t.y }]; this.step(dt); this.tile = { x: Math.round(this.pos.x), y: Math.round(this.pos.y) };
    };
    return r;
  }
  O.add = function (p) {
    if (!okPlayer(p) || p.id === O.selfId) return null; const old = byId.get(p.id); if (old) O.remove(p.id);
    const r = make(p); byId.set(p.id, r); O.remotes.push(r); return r;
  };
  O.remove = function (id) { const r = byId.get(id); if (!r) return; byId.delete(id); const i = O.remotes.indexOf(r); if (i >= 0) O.remotes.splice(i, 1); };
  O.setPlayers = function (list) { byId = new Map(); O.remotes.length = 0; if (Array.isArray(list)) for (const p of list) O.add(p); };
  O.setSelf = function (me) { O.selfId = me && me.id; O.remove(O.selfId); last = null; posT = 0; };
  O.snap = function (arr) { if (!Array.isArray(arr)) return; for (const q of arr) { if (!Array.isArray(q) || q.length < 3 || !num(q[1]) || !num(q[2])) continue; const r = byId.get(q[0]); if (r && G.Status) G.Status.setMask(r, q[4]); if (r) r.target = { x: q[1], y: q[2], f: num(q[3]) ? q[3] : r.target.f }; } };
  O.tickPos = function (dt, p) {
    posT += dt; if (O.busy || !N.open() || posT < POS_EVERY) return;
    const sm = G.Status ? G.Status.mask(p) : 0; if (last && last.x === p.pos.x && last.y === p.pos.y && last.f === p.facing && last.s === sm) return;
    O.flushPos(p);
  };
  O.flushPos = function (p) { if (!N.open()) return; const sm = G.Status ? G.Status.mask(p) : 0; last = { x: p.pos.x, y: p.pos.y, f: p.facing, s: sm }; posT = 0; N.send('pos', { s: sm, x: Math.round(p.pos.x * 100) / 100, y: Math.round(p.pos.y * 100) / 100, f: Math.round(p.facing * 100) / 100 }); };
  O.resetPos = function () { last = null; posT = POS_EVERY; };

  // ---- chat thật ----
  const note = t => C.system(t, '#ffd24a', { notice: true });
  const WHY = { slow_down: 'Bạn nói quá nhanh, hãy chậm lại một chút.', self: 'Bạn không thể nhắn riêng cho chính mình.', empty: 'Tin nhắn trống.', invalid: 'Tin nhắn không hợp lệ.', rate: 'Bạn gửi quá nhanh.', not_in_world: 'Bạn chưa vào thế giới.' };
  function send(channel, text, to) {
    N.request('chat', { channel, text, to }, r => { if (r.ok) return; note(r.err === 'offline' && to ? `Không thấy «${to}» đang trực tuyến.` : WHY[r.err] || (r.err === 'closed' || r.err === 'timeout' || r.err === 'offline' ? 'Mất kết nối máy chủ.' : 'Không gửi được tin nhắn.')); });
    return { ok: true, kind: 'online' };
  }
  O.chatSend = function (me, channel, text) {
    let m;
    if ((m = /^\/(w|t|whisper)\s+(\S+)\s+(.+)$/i.exec(text))) return send('mat', m[3].trim(), m[2]);
    if (/^\/(w|t|whisper)\b/i.test(text)) { note('Cú pháp: /w tên nội dung'); return { ok: false, reason: 'syntax' }; }
    if ((m = /^\/r(?:\s+(.+))?$/i.exec(text))) { if (!C.lastWhisper) { note('Chưa có ai nhắn riêng cho bạn.'); return { ok: false, reason: 'nobody' }; } if (!m[1]) { note('Gõ: /r nội dung'); return { ok: false, reason: 'empty' }; } return send('mat', m[1].trim(), C.lastWhisper); }
    if (/^\/help\b/i.test(text)) return null;
    if (/^\/(moi|invite|roi|leave)\b/i.test(text)) { note('Tổ đội với người chơi thật chưa mở trong bản online.'); return { ok: false, reason: 'noparty' }; }
    if (text[0] === '/') { note('Lệnh không đúng. Gõ /help để xem các lệnh.'); return { ok: false, reason: 'unknown' }; }
    if (channel === 'mat') { const sp = /^(\S+)\s+(.+)$/.exec(text); if (!sp) { note('Tab Mật: gõ "tên nội dung" hoặc dùng /w tên nội dung.'); return { ok: false, reason: 'syntax' }; } return send('mat', sp[2], sp[1]); }
    if (channel === 'banghoi' || channel === 'monphai') { note('Kênh ' + (channel === 'banghoi' ? 'Bang hội' : 'Môn phái') + ' chưa mở trong bản online. Hãy dùng kênh Tổng Hợp.'); return { ok: false, reason: 'unsupported' }; }
    return send(channel === 'khac' ? 'khac' : 'tonghop', text);
  };

  // ---- nối sự kiện máy chủ ----
  O.attach = function (host) {
    O.detach(); O.host = host || {}; C.live = O.chatSend;
    offs.push(N.on('join', m => { O.add(m.p); }), N.on('leave', m => O.remove(m.id)), N.on('snap', m => O.snap(m.p)),
      N.on('lvl', m => { const r = byId.get(m.id); if (r && Number.isInteger(m.level) && m.level >= 1 && m.level <= 99) r.level = m.level; }),
      N.on('chat', m => { if (typeof m.sender !== 'string' || typeof m.text !== 'string' || !LIVE.includes(m.channel)) return; C.post(m.channel, m.sender, m.text, m.channel === 'mat' ? { to: String(m.to) } : undefined); }),
      N.on('correct', m => { if (num(m.x) && num(m.y) && O.host.onCorrect) O.host.onCorrect(m.x, m.y); }),
      N.on('kicked', m => { if (O.host.onKicked) O.host.onKicked(String(m.reason)); }),
      N.on('close', () => { if (O.host.onClose) O.host.onClose(); }));
  };
  O.detach = function () { for (const f of offs) f(); offs = []; if (C.live === O.chatSend) C.live = null; };
  O.reset = function () { O.detach(); O.remotes.length = 0; byId = new Map(); O.selfId = null; O.busy = false; O.host = {}; last = null; posT = 0; };
})();
