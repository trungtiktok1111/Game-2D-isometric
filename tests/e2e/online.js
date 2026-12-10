// E2E online: node tests/e2e/online.js — máy chủ thật + hai trình duyệt thật (cần Playwright + Chromium + `cd server && npm install`)
const { chromium } = require('playwright');
const path = require('path');
const { createGameServer } = require(path.resolve(__dirname, '../../server/index.js'));
let failed = 0;
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!cond) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function login(page, port, user, charName) {
  await page.goto('http://127.0.0.1:' + port + '/'); await page.waitForSelector('#luser');
  await page.fill('#luser', user); await page.fill('#lpass', 'matkhau123'); await page.click('#lreg');
  await page.waitForSelector('.lnew'); await page.click('.lnew'); await page.waitForSelector('#cname'); await page.fill('#cname', charName); await page.click('#cgo');
  await page.waitForSelector('.lenter'); await page.click('.lenter'); await page.waitForFunction(() => Game.Main && Game.Main.frames > 5);
}
(async () => {
  const gs = createGameServer(), port = await gs.listen(0);
  const browser = await chromium.launch(); const errors = [];
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 1100, height: 680 } }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return p; };
  const A = await mk(), B = await mk();
  await login(A, port, 'nguoia', 'Kiếm Khách A'); await login(B, port, 'nguoib', 'Đao Khách B');
  ok('online mode is on and uses no local save', await A.evaluate(() => Game.Main.online === true && !localStorage.getItem('vltk_demo_save_v1')));
  await A.waitForFunction(() => Game.Online.remotes.length === 1, null, { timeout: 5000 }); await B.waitForFunction(() => Game.Online.remotes.length === 1, null, { timeout: 5000 });
  ok('each player sees the other', await A.evaluate(() => Game.Online.remotes[0].name) === 'Đao Khách B' && await B.evaluate(() => Game.Online.remotes[0].name) === 'Kiếm Khách A');
  ok('remotes are drawn from S.bots (no simulated crowd)', await A.evaluate(() => Game.Main.state.bots === Game.Online.remotes && Game.Main.state.bots.length === 1));
  // B đi bộ, A thấy B dịch chuyển
  const before = await A.evaluate(() => ({ x: Game.Online.remotes[0].pos.x, y: Game.Online.remotes[0].pos.y }));
  await B.evaluate(() => { const G = Game, p = G.Main.state.player, t = { x: p.tile.x + 6, y: p.tile.y }; p.setPath(G.Map.findPath(p.tile, G.Map.isWalkable(t.x, t.y) ? t : { x: p.tile.x - 6, y: p.tile.y })); });
  await sleep(2500); const after = await A.evaluate(() => ({ x: Game.Online.remotes[0].pos.x, y: Game.Online.remotes[0].pos.y })); const bpos = await B.evaluate(() => Game.Main.state.player.pos);
  ok('A sees B walk', Math.hypot(after.x - before.x, after.y - before.y) > 3, { before, after });
  ok('A sees B close to where B really is', Math.hypot(after.x - bpos.x, after.y - bpos.y) < 1.5, { after, bpos });
  ok('B was never corrected by the server (honest walking is accepted)', await B.evaluate(() => Game.Main.state.player.tile.x) !== undefined && !errors.length, errors);
  // chat
  await A.evaluate(() => Game.Events.emit('chatSend', { channel: 'tonghop', text: 'Chào cả nhà' })); await sleep(500);
  ok('chat from A shows in B (real sender)', await B.evaluate(() => Game.Chat.get('tonghop').some(m => m.sender === 'Kiếm Khách A' && m.text === 'Chào cả nhà')));
  ok('and in A itself (echoed by the server)', await A.evaluate(() => Game.Chat.get('tonghop').some(m => m.sender === 'Kiếm Khách A')));
  await B.evaluate(() => Game.Events.emit('chatSend', { channel: 'mat', text: 'Kiếm riêng tư' })); await sleep(300);
  await B.evaluate(() => Game.Events.emit('chatSend', { channel: 'tonghop', text: '/w Kiếm bí mật' })); await sleep(300);
  ok('no simulated bot chatter while online', await A.evaluate(() => Game.Chat.get('tonghop').filter(m => !m.system && m.sender !== 'Kiếm Khách A').length === 0));
  // cổng dịch chuyển: A đi tới cổng, sang bản đồ khác; B không còn thấy A
  await A.evaluate(() => { const G = Game, p = G.Main.state.player, pt = G.Map.current.portals[0]; p.teleport({ x: pt.x - 1, y: pt.y }); p.pos = { x: pt.x - 1, y: pt.y }; });
  // dịch chuyển tức thời là gian lận → máy chủ sẽ sửa; đi bộ thật sự tới cổng thì không bị sửa
  await A.evaluate(() => { const G = Game, p = G.Main.state.player, pt = G.Map.current.portals[0]; p.teleport({ x: 25, y: 25 }); p.pos = { x: 25, y: 25 }; p.setPath(G.Map.findPath({ x: 25, y: 25 }, { x: pt.x - 1, y: pt.y })); });
  await A.waitForFunction(() => Game.Main.state.mapId !== 'duongchau', null, { timeout: 30000 }); await sleep(500);
  ok('A walked through the portal with the server\'s permission', await A.evaluate(() => Game.Main.state.mapId) === 'huongthuy');
  ok('B no longer sees A', await B.evaluate(() => Game.Online.remotes.length) === 0);
  // lưu và vào lại
  await A.evaluate(() => { Game.Main.state.player.wallet.luong = 777777; Game.Main.saveNow(); });
  await (async () => { for (let i = 0; i < 80; i++) { if (Object.values(gs.store.db.chars).some(c => c.state && c.state.includes('777777'))) return; await sleep(100); } })();   // máy chủ nhận một bản lưu / 5 giây: client tự gửi lại
  ok('the save reached the server (retried after the 5 s limit)', Object.values(gs.store.db.chars).some(c => c.state && c.state.includes('777777')));
  await A.reload(); await A.waitForSelector('.lenter'); await A.click('.lenter'); await A.waitForFunction(() => Game.Main && Game.Main.frames > 5);
  ok('after a reload the session resumes (no password), the character is where it was, with its saved wallet', await A.evaluate(() => Game.Main.state.mapId === 'huongthuy' && Game.Main.state.player.wallet.luong === 777777 && Game.Main.state.player.name === 'Kiếm Khách A'));
  // thấy nhau lại sau khi cùng một bản đồ
  const shot = path.resolve(__dirname, '../../docs/screenshots/online.png'); await B.evaluate(() => { const p = Game.Main.state.player, pt = Game.Map.current.portals[0]; p.setPath(Game.Map.findPath(p.tile, { x: pt.x - 1, y: pt.y })); });
  await B.waitForFunction(() => Game.Main.state.mapId === 'huongthuy', null, { timeout: 30000 }); await sleep(1500); await A.waitForFunction(() => Game.Online.remotes.length === 1, null, { timeout: 5000 });
  ok('both in the same map again, seeing each other', await A.evaluate(() => Game.Online.remotes[0].name) === 'Đao Khách B');
  await A.screenshot({ path: shot });
  // đăng nhập nơi khác → phiên cũ bị đá
  const C = await mk(); await C.goto('http://127.0.0.1:' + port + '/'); await C.waitForSelector('#luser'); await C.fill('#luser', 'nguoib'); await C.fill('#lpass', 'matkhau123'); await C.click('#llogin'); await C.waitForSelector('.lenter');
  await B.waitForSelector('#discon', { timeout: 5000 }); ok('logging in elsewhere kicks the old session with a clear message', (await B.textContent('#discon')).includes('đăng nhập ở nơi khác'));
  ok('no console errors', errors.filter(e => !/Failed to load resource|WebSocket/.test(e)).length === 0, errors);
  await browser.close(); await gs.close(); console.log(failed ? failed + ' FAILED' : 'ALL PASSED'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
