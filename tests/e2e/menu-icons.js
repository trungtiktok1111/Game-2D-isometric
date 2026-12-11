// E2E: mỗi nút chức năng cạnh thanh kỹ năng có biểu tượng RIÊNG (không lặp hình hai kiếm chéo).  node tests/e2e/menu-icons.js
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html') + '#quick';
let failed = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x) : '')); if (!c) failed++; };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL); await pg.waitForFunction(() => Game.Main && Game.Main.frames > 5); await pg.waitForTimeout(400);
  const btns = await pg.evaluate(() => [...document.querySelectorAll('#skillbar .menu .mic')].map(e => { const c = getComputedStyle(e); return { tip: e.title, text: e.textContent, art: c.backgroundImage.includes('menu-icons'), pos: c.backgroundPosition.split(',')[0].trim(), size: c.fontSize } }));
  ok('there are 19 function buttons', btns.length === 19, btns.length);
  const arts = btns.filter(x => x.art), poses = arts.map(x => x.pos);
  ok('buttons with painted art each show a different picture', new Set(poses).size === arts.length, poses);
  ok('buttons without painted art keep a visible emoji instead of a duplicate picture', btns.filter(x => !x.art).every(x => x.text && x.size !== '0px'), btns.filter(x => !x.art).map(x => x.tip));
  ok('only one button shows the crossed swords (auto)', arts.filter(x => x.pos === '0% 0%').length === 1 && btns[0].pos === '0% 0%', arts.filter(x => x.pos === '0% 0%').map(x => x.tip));
  ok('no page errors', errs.length === 0, errs); await b.close(); console.log(failed ? failed + ' FAILED' : 'ALL PASSED'); process.exit(failed ? 1 : 0);
})();
