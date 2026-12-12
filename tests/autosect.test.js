// Tự Động Hành Trình chỉ vào đúng môn phái đã chọn lúc tạo nhân vật (không có ô chọn phái khác).
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame(), A = G.Auto, E = G.Entities;
const mk = outfit => { const p = new E.Player(); p.look = Object.assign({}, p.look, { outfit }); return p; };
test('ownSect: the sect follows the creation look (every family maps to a real sect)', () => {
  for (const f of G.Sprites.FAMILIES) { const s = A.ownSect(mk(G.Sprites.skinId(f.id, f.genders.find(Boolean)))); assert.ok(s && G.Data.Sects[s], f.id + ' -> ' + s); }
  assert.equal(A.ownSect(mk('ngamy_nu')), 'nga_mi'); assert.equal(A.ownSect(mk('vodang_nam')), 'vodang');
});
test('ownSect: an old free-look character falls back to the saved choice', () => { A.cfg.sect = 'caibang'; assert.equal(A.ownSect(mk('basic')), 'caibang'); });
test('the auto panel has no "which sect to join" selector', () => {
  const src = require('fs').readFileSync(__dirname + '/../js/panels-world.js', 'utf8'); assert.ok(!/Môn phái sẽ vào/.test(src));
});
