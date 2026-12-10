// Máy chủ thật: phát tệp tĩnh của game (kèm địa chỉ WebSocket) + WebSocket /ws nối vào Hub. Chạy: npm start (PORT, DATA, TRUST_PROXY).
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const { createHub } = require('./hub'), { createFileStore, createMemoryStore } = require('./store');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
const SERVE = /^\/(index\.html|css\/|js\/|assets\/|docs\/screenshots\/)/;   // chỉ phát phần game chạy trên trình duyệt: không bao giờ phát server/, tests/, .git/, dữ liệu
function resolveStatic(url) {
  let p; try { p = decodeURIComponent(url.split('?')[0].split('#')[0]); } catch (e) { return null; }
  if (p.includes('\0') || p.includes('\\') || p.split('/').some(s => s === '..' || s === '.')) return null; if (p === '/') p = '/index.html'; if (!SERVE.test(p)) return null;
  const f = path.resolve(ROOT, '.' + p), rel = '/' + path.relative(ROOT, f).split(path.sep).join('/'); if (rel !== p || !SERVE.test(rel)) return null; if (!MIME[path.extname(f).toLowerCase()]) return null; return f;
}
function createGameServer(o = {}) {
  const log = o.log || (() => {}), store = o.store || (o.dataFile ? createFileStore(o.dataFile, { log }) : createMemoryStore());
  const hub = createHub({ store, log }), trust = !!o.trustProxy;
  const server = http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
    if (req.url === '/healthz') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(hub.stats())); }
    const f = resolveStatic(req.url); if (!f) { res.writeHead(404); return res.end('Not found'); }
    fs.readFile(f, (err, buf) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      const ext = path.extname(f).toLowerCase(), h = { 'Content-Type': MIME[ext], 'X-Content-Type-Options': 'nosniff', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300' };
      if (path.basename(f) === 'index.html' && f === path.join(ROOT, 'index.html')) {
        const proto = (trust && req.headers['x-forwarded-proto'] === 'https') || req.socket.encrypted ? 'wss://' : 'ws://', host = String(req.headers.host || 'localhost').replace(/[^a-zA-Z0-9.:\-\[\]]/g, '');
        buf = Buffer.from(buf.toString('utf8').replace('<head>', '<head>\n<script>window.GAME_SERVER=' + JSON.stringify(proto + host + '/ws') + ';</script>'));
      }
      res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : buf);
    });
  });
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 512 * 1024 });
  wss.on('connection', (ws, req) => {
    const ip = (trust && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress;
    const conn = hub.connect({ send: s => { if (ws.readyState === 1) ws.send(s); }, close: () => { try { ws.close(); } catch (e) { /* đã đóng */ } } }, ip);
    ws.on('message', (d, bin) => { if (bin) return; hub.message(conn, d.toString('utf8')); });
    ws.on('close', () => hub.disconnect(conn)); ws.on('error', () => hub.disconnect(conn));
  });
  let last = Date.now(); const timer = setInterval(() => { const t = Date.now(); hub.tick(Math.min(1, (t - last) / 1000)); last = t; }, 100);
  const flusher = setInterval(() => store.flush(), 10000); timer.unref && timer.unref(); flusher.unref && flusher.unref();
  return {
    server, hub, store,
    listen(port, host) { return new Promise((ok, bad) => { server.once('error', bad); server.listen(port, host, () => ok(server.address().port)); }); },
    close() { return new Promise(ok => { clearInterval(timer); clearInterval(flusher); for (const c of wss.clients) c.terminate(); wss.close(); store.close(); server.close(() => ok()); }); },
  };
}
module.exports = { createGameServer, resolveStatic };
if (require.main === module) {
  const port = Number(process.env.PORT) || 8080, data = process.env.DATA || path.join(__dirname, 'data', 'db.json');
  const gs = createGameServer({ dataFile: data, trustProxy: !!process.env.TRUST_PROXY, log: m => console.log(new Date().toISOString(), m) });
  gs.listen(port).then(p => console.log('Võ Lâm online: http://localhost:' + p + '  (dữ liệu: ' + data + ')'));
  const bye = () => { gs.close().then(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); }; process.on('SIGINT', bye); process.on('SIGTERM', bye);
}
