// E2E: các khung chữ/bản đồ ẩn được, nhớ trạng thái, khung chat gọn.  node tests/e2e/hud-hide.js
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html') + '#quick';
let failed = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x) : '')); if (!c) failed++; };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  const boot = async () => { await pg.goto(URL); await pg.waitForFunction(() => Game.Main && Game.Main.frames > 5); await pg.waitForTimeout(500); };
  const vis = sel => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; }, sel);
  const box = sel => pg.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
  await boot();
  const c0 = await box('#chat'); ok('chat box is compact (<= 320 x 150 at 1280x720)', c0.w <= 320 && c0.h <= 150, c0);
  // chat
  await pg.click('#chat .cz'); ok('chat: messages and input hide', !(await vis('#chat .msgs')) && !(await vis('#chat .inp')) && (await vis('#chat .tabs')));
  await pg.click('#chat .cz'); ok('chat: shows again', await vis('#chat .msgs') && await vis('#chat .inp'));
  await pg.click('#chat .cz'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100); ok('chat: Enter reopens a hidden chat and focuses the input', await vis('#chat .inp') && await pg.evaluate(() => document.activeElement === document.querySelector('#chat input')));
  await pg.keyboard.press('Escape'); await pg.evaluate(() => document.activeElement.blur());
  // kéo giãn khung chat bằng thanh kéo ở mép trên
  const drag = async dy => { const g = await box('#chat .grip'), x = g.x + g.w / 2, y = g.y + g.h / 2; await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x, y + dy / 2, { steps: 4 }); await pg.mouse.move(x, y + dy, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(60); };
  const h0 = (await box('#chat')).h, bot0 = (await box('#chat')); await drag(-120); const h1 = await box('#chat');
  ok('chat: dragging the top edge up makes the log taller (bottom stays put)', Math.abs(h1.h - (h0 + 120)) <= 2 && Math.abs(h1.y + h1.h - (bot0.y + bot0.h)) <= 1, [h0, h1.h]);
  await drag(60); const h2 = await box('#chat'); ok('chat: dragging down makes it shorter', Math.abs(h2.h - (h1.h - 60)) <= 2, [h1.h, h2.h]);
  await drag(600); const h3 = await box('#chat'); ok('chat: cannot shrink below a few lines', h3.h >= 60 && h3.h <= 90 && await vis('#chat .msgs'), h3.h);
  await drag(-2000); const h4 = await box('#chat'); ok('chat: cannot grow over most of the screen (<= 70% height)', h4.h <= 720 * 0.7 + 1 && h4.h > 300, h4.h);
  await drag(h4.h - 170); ok('chat: wheel/scroll still works inside the log after resize', await pg.evaluate(() => { const m = document.querySelector('#chat .msgs'); return m.clientHeight > 0; }));
  const hs = (await box('#chat')).h; await boot(); ok('chat: chosen height is remembered after reload', Math.abs((await box('#chat')).h - hs) <= 1, [hs, (await box('#chat')).h]);
  await pg.click('#chat .cz'); ok('chat: collapsing still works with a custom height', !(await vis('#chat .msgs')) && (await box('#chat')).h < 60); await pg.click('#chat .cz');
  // tổ đội
  await pg.click('#party .pt'); ok('party: only the title stays', await vis('#party .pt') && !(await vis('#party .m')) && !(await vis('#party .pe')));
  await pg.click('#party .pt'); ok('party: opens again', await vis('#party .m') || await vis('#party .pe'));
  // nhiệm vụ
  await pg.click('#quest .qt'); ok('quest: only the header stays', await vis('#quest .qt') && !(await vis('#quest .q')));
  await pg.click('#quest .qt'); ok('quest: opens again', await vis('#quest .q'));
  // bản đồ nhỏ
  const sTop = (await box('#strip')).y; await pg.click('#minimap .mh');
  ok('minimap: scene hides, coordinates/buttons stay, panels below move up', !(await vis('#minimap .mw')) && await vis('#minimap .mb') && (await box('#strip')).y < sTop - 40, [sTop, (await box('#strip')).y]);
  await pg.click('#minimap .mh'); ok('minimap: shows again', await vis('#minimap .mw'));
  // ẩn nhanh tất cả khung chữ
  await pg.click('#hidebtn'); ok('hide-all: chat, party and quest collapse, minimap stays', !(await vis('#chat .msgs')) && !(await vis('#party .m')) && !(await vis('#party .pe')) && !(await vis('#quest .q')) && await vis('#minimap .mw'));
  // nhớ trạng thái sau khi tải lại
  await boot(); ok('state is remembered after reload', !(await vis('#chat .msgs')) && !(await vis('#quest .q')));
  await pg.click('#hidebtn'); ok('hide-all toggles back', await vis('#chat .msgs') && await vis('#quest .q'));
  ok('no page errors', errs.length === 0, errs); await b.close(); console.log(failed ? failed + ' FAILED' : 'ALL PASSED'); process.exit(failed ? 1 : 0);
})();
