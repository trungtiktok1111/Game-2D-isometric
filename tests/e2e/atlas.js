// node tests/e2e/atlas.js
const { chromium } = require('playwright'), path = require('path'), assert = require('assert/strict');
(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto('file://' + path.resolve(__dirname, '../../index.html') + '#quick');
    await page.waitForFunction(() => Game.Main && Game.Main.frames > 5);
    await page.keyboard.press('KeyM');
    const panel = page.locator('#panels .panel:has(.ptitle:has-text("Sơn Hà Xã Tắc"))');
    await panel.waitFor();
    await page.locator('.atlas-art').evaluate(img => img.decode());
    assert.equal(await panel.locator('.atlas-pin').count(), 22);
    assert.equal(await panel.locator('.atlas-line.capital').count(), 11);
    assert.equal(await panel.locator('.atlas-line.capital.open').count(), 9);
    assert.equal(await panel.locator('.atlas-line.capital.planned').count(), 2);
    await panel.locator('.atlas-pin[aria-label*="D09"]').click();
    assert.match(await panel.locator('.atlas-detail').innerText(), /Thanh Long Thành.*Quy hoạch/s);
    assert.equal(await panel.locator('.atlas-detail button').count(), 0);
    await panel.locator('.atlas-pin[aria-label*="D08"]').click();
    assert.match(await panel.locator('.atlas-detail').innerText(), /Huyền Vũ Thành.*Đã mở/s);
    await panel.locator('.atlas-detail button').click();
    assert.equal(await page.evaluate(() => Game.Nav.cur.mapId), 'bien_kinh');
    await panel.getByRole('button', { name: 'Gợi ý luyện cấp' }).click();
    assert.ok(await panel.locator('.grow').count() >= 5);
    assert.deepEqual(errors, []);
    console.log('Atlas panel, planned nodes, 11 roads, navigation and level guide: PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
