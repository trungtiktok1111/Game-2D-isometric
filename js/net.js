(function () {
  // Kết nối WebSocket tới máy chủ: yêu cầu/đáp theo id, sự kiện đẩy xuống, mã phiên để nối lại. Không biết gì về game.
  const G = globalThis.Game;
  const N = G.Net = { WS: typeof WebSocket !== 'undefined' ? WebSocket : null, KEY: 'vltk_online_session' };
  N.later = (fn, ms) => setTimeout(fn, ms); N.cancel = h => clearTimeout(h);
  let ws = null, nextId = 1, pending = new Map(), handlers = {};
  N.state = 'idle';
  N.reset = function () { if (ws) { ws.onopen = ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(); } catch (e) { /* đã đóng */ } } ws = null; nextId = 1; pending = new Map(); handlers = {}; N.state = 'idle'; };
  // địa chỉ máy chủ: do máy chủ chèn vào trang (window.GAME_SERVER) hoặc ?server=…; chỉ nhận ws:// và wss://
  const OKURL = /^wss?:\/\/[^\s/?#]+[^\s]*$/;
  N.serverUrl = function (win, search) {
    let u = win && typeof win.GAME_SERVER === 'string' ? win.GAME_SERVER : '';
    if (!u && typeof search === 'string') { const m = /[?&]server=([^&]+)/.exec(search); if (m) { try { u = decodeURIComponent(m[1]); } catch (e) { u = ''; } } }
    return OKURL.test(u) ? u : null;
  };
  N.on = function (type, fn) { (handlers[type] = handlers[type] || []).push(fn); return () => { const a = handlers[type] || []; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); }; };
  const emit = (type, m) => { for (const f of (handlers[type] || []).slice()) { try { f(m); } catch (e) { if (typeof console !== 'undefined') console.error(e); } } };
  N.connect = function (url, cb) {
    N.reset(); if (!N.WS) { N.state = 'closed'; cb(false); return; }
    let opened = false, done = false; const fin = v => { if (!done) { done = true; cb(v); } };
    try { ws = new N.WS(url); } catch (e) { N.state = 'closed'; fin(false); return; }
    N.state = 'connecting'; const me = ws;
    me.onopen = () => { opened = true; N.state = 'open'; fin(true); };
    me.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.type !== 'string') return;
      if (m.type === 'res') { const q = pending.get(m.id); if (q) { pending.delete(m.id); if (q.timer) N.cancel(q.timer); q.cb(m); } return; }
      emit(m.type, m);
    };
    me.onclose = () => {
      if (ws !== me) return; N.state = 'closed'; fin(false); const q = Array.from(pending.values()); pending = new Map();
      for (const p of q) { if (p.timer) N.cancel(p.timer); p.cb({ type: 'res', ok: false, err: 'closed' }); } if (opened) emit('close', { type: 'close' });
    };
    me.onerror = () => {};
  };
  N.open = () => N.state === 'open' && ws && ws.readyState === 1;
  N.send = function (type, body) { if (!N.open()) return false; try { ws.send(JSON.stringify(Object.assign({ type }, body))); return true; } catch (e) { return false; } };
  N.request = function (type, body, cb, ms) {
    cb = cb || (() => {}); if (!N.open()) { cb({ type: 'res', ok: false, err: 'offline' }); return 0; }
    const id = nextId++, q = { cb, timer: null }; pending.set(id, q);
    q.timer = N.later(() => { if (pending.get(id) === q) { pending.delete(id); cb({ type: 'res', ok: false, err: 'timeout' }); } }, ms || 8000);
    try { ws.send(JSON.stringify(Object.assign({}, body, { type, id }))); } catch (e) { pending.delete(id); N.cancel(q.timer); cb({ type: 'res', ok: false, err: 'offline' }); }
    return id;
  };
  N.close = function () { if (ws) { const w = ws; try { w.close(); } catch (e) { /* đã đóng */ } } };
  const store = () => { try { return globalThis.sessionStorage || null; } catch (e) { return null; } };
  N.setToken = function (t, st) { try { const s = st || store(); if (!s) return; if (t) s.setItem(N.KEY, t); else s.removeItem(N.KEY); } catch (e) { /* bị chặn */ } };
  N.getToken = function (st) { try { const s = st || store(); return s ? s.getItem(N.KEY) : null; } catch (e) { return null; } };
})();
