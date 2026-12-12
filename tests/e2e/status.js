// E2E: hiệu ứng trạng thái hiện trên HUD (ô đỏ) và trên đầu quái; không lỗi khi vẽ.  node tests/e2e/status.js
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html') + '#quick';
let failed = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x) : '')); if (!c) failed++; };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL); await pg.waitForFunction(() => Game.Main && Game.Main.frames > 5); await pg.waitForTimeout(500);
  await pg.evaluate(() => { const S = Game.Status, st = Game.Main.state, p = st.player; S.apply(p, 'burn', { dps: 1, t: 20 }); S.apply(p, 'slow', { pct: 0.3, t: 20 }); const m = st.monsters.find(x => x.state !== 'dead'); if (m) { S.apply(m, 'freeze', { t: 20 }); S.apply(m, 'bleed', { dps: 1, t: 20 }); } });
  await pg.waitForTimeout(700);
  ok('HUD shows the player\'s bad effects', await pg.evaluate(() => document.querySelectorAll('#buffs .buff.bad').length) === 2);
  ok('skill tooltip text lists effects', await pg.evaluate(() => Game.Status.describe(Game.Data.Skills.conlon_40).join(' ').includes('Đóng băng')));
  await pg.evaluate(() => Game.Status.cleanse(Game.Main.state.player)); await pg.waitForTimeout(500);
  ok('HUD clears after cleanse', await pg.evaluate(() => document.querySelectorAll('#buffs .buff.bad').length) === 0);
  ok('no page errors', errs.length === 0, errs); await b.close(); process.exit(failed ? 1 : 0);
})();
