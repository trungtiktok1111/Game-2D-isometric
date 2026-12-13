// NPC vẽ đúng tỉ lệ ô ảnh (128×256), không kéo ngang làm người béo; cao ngang người chơi (~59px), đứng trên mốc chân.
const { test, assert } = require('./harness');
const vm = require('vm'), fs = require('fs');
function load() {
  const G = {}; class Img { constructor() { this.complete = true; this.naturalWidth = 1024; this.naturalHeight = 256; } }
  vm.runInNewContext(fs.readFileSync(__dirname + '/../js/npc-sprites.js', 'utf8'), { globalThis: { Game: G }, Image: Img }); return G.NpcSprites;
}
test('NPC sprite keeps the 1:2 cell aspect instead of stretching it', () => {
  const calls = [], ctx = { drawImage: (...a) => calls.push(a) }; assert.ok(load().draw(ctx, 'tho_ren', 2));
  const [, sx, sy, sw, sh, dx, dy, dw, dh] = calls[0]; assert.strictEqual(sw / sh, 0.5);
  assert.ok(Math.abs(dw / dh - sw / sh) < 0.01, 'drawn aspect ' + (dw / dh).toFixed(2) + ' must equal source ' + (sw / sh));
  assert.ok(dh >= 60 && dh <= 70, 'height ' + dh); assert.ok(Math.abs(dx + dw / 2) < 0.01, 'centred on the foot anchor');
});
