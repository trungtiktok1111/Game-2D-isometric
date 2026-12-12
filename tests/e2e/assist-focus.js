// E2E: bảng Trợ Thủ đang được nhập/chọn thì sự kiện nền (túi đồ, ví...) không dựng lại làm mất ô; không còn ô chọn môn phái.  node tests/e2e/assist-focus.js
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html') + '#quick';
let failed = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x) : '')); if (!c) failed++; };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL); await pg.waitForFunction(() => Game.Main && Game.Main.frames > 5); await pg.waitForTimeout(500);
  await pg.evaluate(() => Game.Panels.open('assist')); await pg.waitForTimeout(200);
  ok('no "sect to join" selector in the autopilot tab', !(await pg.evaluate(() => /Môn phái sẽ vào/.test(document.body.innerText))));
  ok('the autopilot tab states the creation sect', await pg.evaluate(() => /Môn phái: tự vào đúng phái đã chọn/.test(document.body.innerText)));
  await pg.evaluate(() => { const s = document.querySelector('.assbox select'); window.__sel = s; s.focus(); });
  await pg.evaluate(() => { Game.Events.emit('inventoryChanged', {}); Game.Events.emit('walletChanged', {}); }); await pg.waitForTimeout(200);
  ok('a focused select survives background refreshes', await pg.evaluate(() => document.body.contains(window.__sel) && document.activeElement === window.__sel));
  await pg.evaluate(() => document.activeElement.blur()); await pg.waitForTimeout(200);
  ok('panel refreshes once the control loses focus', await pg.evaluate(() => !document.body.contains(window.__sel)));
  ok('no page errors', errs.length === 0, errs); await b.close(); process.exit(failed ? 1 : 0);
})();
