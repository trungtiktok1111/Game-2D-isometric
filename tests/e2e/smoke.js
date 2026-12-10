// Smoke test e2e: node tests/e2e/smoke.js  (cần Playwright + Chromium)
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html') + '#quick';
const SHOT = path.resolve(__dirname, '../../docs/screenshots');
let failed = 0;
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!cond) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL); await page.waitForFunction(() => Game.Main && Game.Main.frames > 5);
  const shot = n => page.screenshot({ path: path.join(SHOT, n + '.png') });

  // canvas không trống
  const colors = await page.evaluate(() => { const c = document.getElementById('game'), g = c.getContext('2d'), set = new Set(); for (let x = 0; x < c.width; x += 40) for (let y = 0; y < c.height; y += 40) set.add(Array.from(g.getImageData(x, y, 1, 1).data).join(',')); return set.size; });
  ok('canvas has varied pixels', colors > 8, colors);
  await sleep(500); await shot('01-town');

  // click-to-move
  const before = await page.evaluate(() => ({ x: Game.Main.state.player.tile.x, y: Game.Main.state.player.tile.y }));
  await page.mouse.click(640 + 220, 360 + 60); await sleep(2000);
  const after = await page.evaluate(() => ({ x: Game.Main.state.player.tile.x, y: Game.Main.state.player.tile.y }));
  ok('click-to-move changes tile', before.x !== after.x || before.y !== after.y, [before, after]);

  // click vào ô tường không crash
  const wall = await page.evaluate(() => { const m = Game.Map.current, p = Game.Main.state.player; for (let r = 1; r < 30; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = p.tile.x + dx, y = p.tile.y + dy; if (x >= 0 && y >= 0 && x < m.w && y < m.h && m.tiles[y][x] === 3) { const s = Game.Map.toScreen(x, y, Game.Camera); if (s.x > 20 && s.x < innerWidth - 20 && s.y > 120 && s.y < innerHeight - 160) return s; } } return null; });
  const f0 = await page.evaluate(() => Game.Main.frames);
  if (wall) await page.mouse.click(wall.x, wall.y); await sleep(500);
  const f1 = await page.evaluate(() => Game.Main.frames);
  ok('wall click safe (loop still running)', f1 > f0 + 5, { wall, f0, f1 });

  // auto đánh ở Hương Thủy
  await page.evaluate(() => Game.Debug.teleport('huongthuy')); await page.keyboard.press('KeyH');
  const autoOn = await page.evaluate(() => Game.Combat.state.auto); ok('H toggles auto', autoOn === true);
  let exp = 0; for (let i = 0; i < 30 && !exp; i++) { await sleep(1000); exp = await page.evaluate(() => Game.Main.state.player.exp + Game.Main.state.player.level * 1e6 - 1e6); }
  ok('auto-fight gains exp within 30s', exp > 0, exp); await shot('02-farm');
  await page.keyboard.press('KeyH');

  // Trợ Thủ + shop + skills screenshots
  await page.evaluate(() => { Game.Debug.setLevel(40); Game.Panels.open('assist'); }); await sleep(300); await shot('06-assist');
  await page.evaluate(() => { Game.Panels.closeAll(); Game.Panels.open('skills'); Game.Panels.open('inventory'); }); await sleep(300); await shot('05-skills');
  await page.evaluate(() => { Game.Panels.closeAll(); Game.Panels.open('shop'); }); await sleep(300); await shot('07-shop');
  await page.evaluate(() => Game.Panels.closeAll());

  // Lễ Quan mốc 60
  await page.evaluate(() => Game.Debug.teleport('duongchau'));
  const claimed = await page.evaluate(() => { Game.Debug.setLevel(60); const P = Game.Panels; P.open('dialogue', 'le_quan'); P.dialoguePick(5); P.dialoguePick(0); const p = Game.Main.state.player; return { claimed: p.milestonesClaimed.includes(60), mount: Game.Inventory.count(p, 'ngua_xich_tho') }; });
  ok('milestone Lv60 claim works', claimed.claimed && claimed.mount >= 1, claimed);
  await page.evaluate(() => Game.Panels.closeAll());

  // công thành
  await page.evaluate(() => Game.Debug.startSiege()); await sleep(800);
  const siege = await page.evaluate(() => ({ active: Game.PvP.state.active, banners: Game.PvP.state.banners.length, hud: document.getElementById('siege').textContent, shown: getComputedStyle(document.getElementById('siege')).display }));
  const bgm = await page.evaluate(() => ({ map: Game.Main.state.mapId, safe: !!Game.Map.current.safe, bg: !!Game.Map.current.battleground }));
  ok('the siege is fought on its own battleground map (not the safe town, so skills work)', bgm.map === 'chientruong' && !bgm.safe && bgm.bg, bgm);
  ok('siege shows banners and score', siege.active && siege.banners === 2 && /Tống/.test(siege.hud) && /Kim/.test(siege.hud) && siege.shown !== 'none', siege);
  await sleep(1500); await shot('04-siege');

  // boss
  await page.evaluate(() => Game.Debug.spawnBoss()); await sleep(800);
  const boss = await page.evaluate(() => ({ shown: getComputedStyle(document.getElementById('bossbar')).display, txt: document.getElementById('bossbar').textContent }));
  ok('boss bar shows cur/max', boss.shown !== 'none' && /\d[\d.,]*\s*\/\s*\d/.test(boss.txt), boss); await shot('03-boss');

  // FPS
  const fa = await page.evaluate(() => Game.Main.frames); await sleep(3000); const fb = await page.evaluate(() => Game.Main.frames);
  ok('fps >= 30 with 22 bots', (fb - fa) / 3 >= 30, (fb - fa) / 3);
  const bots = await page.evaluate(() => Game.Main.state.bots.filter(b => !b.isParty).length); ok('22 bots', bots === 22, bots);

  // 800x600: panel không tràn viewport
  await page.setViewportSize({ width: 800, height: 600 }); await sleep(400);
  const over = await page.evaluate(() => { const P = Game.Panels, bad = []; for (const n of Object.keys(P.defs)) { P.closeAll(); if (n === 'dialogue') P.open(n, 'le_quan'); else P.open(n); const b = P.openPanels[n] && P.openPanels[n].box.getBoundingClientRect(); if (b && (b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1)) bad.push([n, Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]); } P.closeAll(); return bad; });
  ok('no panel overflows 800x600', over.length === 0, over);
  await page.setViewportSize({ width: 1280, height: 720 });

  ok('no console errors / page errors (main session)', errors.length === 0, errors.slice(0, 5));

  // dữ liệu lưu hỏng vẫn khởi động
  const p2 = await ctx.newPage(); const err2 = []; p2.on('pageerror', e => err2.push(e.message)); p2.on('console', m => { if (m.type() === 'error') err2.push(m.text()); });
  await p2.addInitScript(() => { localStorage.setItem('vltk_demo_save_v1', '{x'); });
  await p2.goto(URL); await p2.waitForFunction(() => Game.Main && Game.Main.frames > 5, null, { timeout: 8000 }).catch(() => {});
  const survived = await p2.evaluate(() => !!(Game.Main && Game.Main.state.player && Game.Main.frames > 5));
  ok('corrupt save still boots', survived && err2.length === 0, err2.slice(0, 3));

  // tạo nhân vật (không có #quick), WASD, cần cảm ứng, phím tùy chỉnh, phó bản
  const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: true }); const p3 = await ctx3.newPage(); const err3 = [];
  p3.on('pageerror', e => err3.push(e.message)); p3.on('console', m => { if (m.type() === 'error') err3.push(m.text()); });
  await p3.goto(URL.replace('#quick', '')); await p3.waitForSelector('#create', { timeout: 8000 }).catch(() => {});
  ok('new game shows character creation', await p3.isVisible('#create').catch(() => false));
  ok('create button disabled until a valid name', await p3.isDisabled('#cgo').catch(() => false));
  await p3.fill('#cname', 'Kiếm Khách'); await p3.click('[data-k=hairStyle][data-v="1"]'); await p3.click('#cgo');
  await p3.waitForFunction(() => Game.Main && Game.Main.frames > 5, null, { timeout: 8000 }).catch(() => {});
  const me = await p3.evaluate(() => { const p = Game.Main.state.player; return p && { n: p.name, h: p.look.hairStyle, c: p.created }; });
  ok('created character is in game with chosen name/look', me && me.n === 'Kiếm Khách' && me.h === 1 && me.c === true, me);
  const w0 = await p3.evaluate(() => ({ ...Game.Main.state.player.tile })); await p3.keyboard.down('KeyD'); await sleep(900); await p3.keyboard.up('KeyD'); await sleep(400);
  const w1 = await p3.evaluate(() => ({ ...Game.Main.state.player.tile })); ok('hold D walks the character right on screen', w1.x > w0.x && w1.y < w0.y, [w0, w1]);
  ok('touch joystick is shown on touch devices', await p3.isVisible('#joy').catch(() => false));
  const jb = await p3.locator('#joy').boundingBox(); const jx = jb.x + jb.width / 2, jy = jb.y + jb.height / 2;
  await p3.evaluate(([x, y]) => { const j = document.getElementById('joy'); const ev = (t, dx, dy) => j.dispatchEvent(new PointerEvent(t, { pointerId: 5, clientX: x + dx, clientY: y + dy, bubbles: true, pointerType: 'touch' })); ev('pointerdown', 0, 0); ev('pointermove', 0, -50); }, [jx, jy]);
  const j0 = await p3.evaluate(() => ({ ...Game.Main.state.player.tile })); await sleep(900);
  await p3.evaluate(([x, y]) => document.getElementById('joy').dispatchEvent(new PointerEvent('pointerup', { pointerId: 5, clientX: x, clientY: y, bubbles: true })), [jx, jy]);
  const j1 = await p3.evaluate(() => ({ ...Game.Main.state.player.tile })); ok('stick up walks up the screen', j1.x < j0.x || j1.y < j0.y, [j0, j1]);
  await p3.evaluate(() => { Game.Input.rebind('inventory', 'KeyN'); }); await p3.keyboard.press('KeyN'); await sleep(200);
  ok('remapped hotkey opens the inventory', await p3.evaluate(() => Game.Panels.isOpen('inventory')));
  await p3.evaluate(() => { Game.Panels.closeAll(); Game.Input.reset(); Game.Main.state.player.level = 30; Game.Events.emit('dialogueAction', { action: 'enterDungeon', npc: 'quan_phoban' }); });
  await p3.waitForFunction(() => Game.Main.state.mapId === 'phoban_hang', null, { timeout: 8000 }).catch(() => {}); await sleep(1200);
  const dg = await p3.evaluate(() => ({ map: Game.Main.state.mapId, phase: Game.Dungeon.state && Game.Dungeon.state.phase, n: Game.Main.state.monsters.filter(m => m.noRespawn).length, hud: document.getElementById('dungeonhud').textContent }));
  ok('dungeon entered with first wave and HUD', dg.map === 'phoban_hang' && dg.phase === 'wave' && dg.n === 5 && /Đợt 1\/3/.test(dg.hud), dg);
  // nhân vật sprite: chọn hình tượng → ảnh idle/attack/death tải được và được vẽ; bot trong thành cũng có sprite
  await p3.evaluate(() => { const pl = Game.Main.state.player; pl.look = Object.assign({}, pl.look, { outfit: 'vodang_nu', gender: 'nu' }); Game.Sprites.preload('vodang_nu'); });
  await p3.waitForFunction(() => ['idle', 'attack', 'death'].every(s => Game.Sprites.ready('vodang_nu', s)), null, { timeout: 8000 }).catch(() => {});
  ok('sprite atlases (idle/attack/death) load for the chosen outfit', await p3.evaluate(() => ['idle', 'attack', 'death'].every(s => Game.Sprites.ready('vodang_nu', s))));
  const nSprite = await p3.evaluate(() => { let n = 0; const c = document.getElementById('game').getContext('2d'), o = c.drawImage; c.drawImage = function () { n++; return o.apply(this, arguments); }; return new Promise(r => setTimeout(() => { c.drawImage = o; r(n); }, 400)); });
  ok('canvas draws sprite frames', nSprite > 0, nSprite);
  ok('no errors in new-game session', err3.length === 0, err3.slice(0, 5));

  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
