// E2E: Hồi Thành Phù, Rương Chứa Đồ, Thông Thiên Lệnh chạy được trong game thật.  node tests/e2e/travel-chest.js
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html') + '#quick';
let failed = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x) : '')); if (!c) failed++; };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL); await pg.waitForFunction(() => Game.Main && Game.Main.frames > 5); await pg.waitForTimeout(500);
  const st = f => pg.evaluate(f), map = () => st(() => Game.Main.state.mapId), settle = async () => { await pg.waitForFunction(() => !Game.Main.loading, null, { timeout: 8000 }); await pg.waitForTimeout(150); };
  // Rương: NPC đứng trong Lạc Hà Thành, nói chuyện → mở bảng; đi xa thì không lấy ra được
  ok('chest NPC exists in town', await st(() => Game.Main.state.npcs.some(n => n.npcId === 'ruong_chua_do')));
  await st(() => { const p = Game.Main.state.player, n = Game.Main.state.npcs.find(n => n.npcId === 'ruong_chua_do'); p.teleport({ x: n.tile.x + 1, y: n.tile.y }); Game.Inventory.add(p, 'hp_potion', 7); });
  await st(() => Game.Events.emit('dialogueAction', { action: 'openChest' })); await pg.waitForTimeout(200);
  ok('chest + bag panels open', await st(() => Game.Panels.isOpen('chest') && Game.Panels.isOpen('inventory')));
  const bi = await st(() => Game.Inventory.findItem(Game.Main.state.player, 'hp_potion')); await pg.locator('#panels .panel:has(.ptitle:has-text("Vật phẩm")) .cell').nth(bi).click(); await pg.waitForTimeout(150);
  ok('clicking a bag item with the chest open deposits it', await st(() => Game.Main.state.player.chest.some(s => s && s.id === 'hp_potion' && s.qty >= 7) && Game.Inventory.count(Game.Main.state.player, 'hp_potion') === 0), await st(() => Game.Main.state.player.chest.filter(Boolean).map(s => s.id + s.qty)));
  await st(() => Game.Main.state.player.teleport({ x: 3, y: 3 })); await pg.waitForTimeout(100); await st(() => Game.Panels.refresh('chest'));
  await pg.locator('#panels .panel:has(.ptitle:has-text("Rương Chứa Đồ")) .cell').first().click({ force: true }); await pg.waitForTimeout(150);
  ok('far from the chest point nothing comes out', await st(() => Game.Inventory.count(Game.Main.state.player, 'hp_potion') === 0));
  // Hồi Thành Phù: ra ngoài đồng rồi dùng
  await st(() => { Game.Panels.closeAll(); Game.Travel.reset(); Game.Main.state.changeMap('huongthuy'); }); await settle(); ok('in the field', (await map()) === 'huongthuy');
  await st(() => Game.Inventory.add(Game.Main.state.player, 'hoi_thanh_phu', 2));
  await pg.keyboard.press('F3'); await settle(); ok('F3 uses the scroll and returns to the last town', (await map()) === 'duongchau' && await st(() => Game.Inventory.count(Game.Main.state.player, 'hoi_thanh_phu')) === 1);
  // Thông Thiên Lệnh
  await pg.keyboard.press('KeyL'); await pg.waitForTimeout(200); ok('L opens the teleport panel, but without a token nothing can be chosen', await st(() => Game.Panels.isOpen('tele')) && await pg.locator('#panels .panel:has(.ptitle:has-text("Thông Thiên Lệnh")) button:has-text("Đến"):not([disabled])').count() === 0);
  await st(() => { Game.Inventory.add(Game.Main.state.player, 'thong_thien_lenh', 1); Game.Travel.reset(); Game.Panels.refresh('tele'); });
  const dest = await pg.locator('#panels .panel:has(.ptitle:has-text("Thông Thiên Lệnh")) .trow').count(); ok('every non-battleground map is listed', dest >= 8, dest);
  await pg.locator('#panels .panel:has(.ptitle:has-text("Thông Thiên Lệnh")) .trow:has-text("Xích Viêm Cốc") button').click(); await settle();
  ok('token teleports straight to a far map', (await map()) === 'hoa_dia'); ok('token is not used up', await st(() => Game.Inventory.count(Game.Main.state.player, 'thong_thien_lenh')) === 1);
  await st(() => { Game.Travel.reset(); }); await pg.keyboard.press('KeyL'); await pg.waitForTimeout(150);
  await st(() => Game.Main.state.player.level = 5); await st(() => Game.Panels.refresh('tele'));
  ok('dungeon is locked for a level-5 player with the reason shown', await pg.locator('#panels .panel:has(.ptitle:has-text("Thông Thiên Lệnh")) .trow:has-text("Phó bản") button[disabled]').count() >= 1 && /Cần cấp/.test(await pg.locator('#panels .panel:has(.ptitle:has-text("Thông Thiên Lệnh"))').innerText()));
  ok('no page errors', errs.length === 0, errs);
  await b.close(); console.log(failed ? failed + ' FAILED' : 'ALL PASSED'); process.exit(failed ? 1 : 0);
})();
