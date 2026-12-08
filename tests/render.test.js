const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const R = G.Render, E = G.Entities;
const bot = (o = {}) => new E.Bot(Object.assign({ name: 'B', level: 10, faction: 'Tong', tile: { x: 25, y: 25 } }, o));
test('same-faction bot nameplate is green', () => { G.PvP.reset(); assert.equal(R.nameplate(bot()).color, '#7be07b'); });
test('enemy faction bot is red during siege', () => {
  G.PvP.reset(); G.PvP.state.active = true; G.PvP.state.playerFaction = 'Tong'; assert.equal(R.nameplate(bot({ faction: 'Kim' })).color, '#ff5a4a'); G.PvP.reset();
});
test('guild rank appears in sub line', () => { const n = R.nameplate(bot({ guild: 'Thiên Địa Hội', rank: 'Chủ Bang' })); assert.ok(n.sub.includes('Chủ Bang')); assert.ok(n.sub.includes('Lv:10')); assert.equal(n.text, 'B'); });
test('player nameplate is purple', () => { assert.equal(R.nameplate(new E.Player({ name: 'Me' })).color, '#d98bff'); });
test('monster and boss plates', () => {
  const m = new E.Monster(G.Data.Monsters.heo_trang, 5, 5); assert.ok(R.nameplate(m).sub.includes('Lv:1'));
  const b = new E.Monster(G.Data.Boss, 5, 5); b.isBoss = true; assert.equal(R.nameplate(b).color, '#ff6a5a');
});
test('hpRatio clamped to [0,1]', () => {
  const b = bot(); b.hp = b.maxHp * 3; assert.equal(R.nameplate(b).hpRatio, 1); b.hp = -50; assert.equal(R.nameplate(b).hpRatio, 0);
  const p = new E.Player(); p.hp = 1e9; assert.equal(R.nameplate(p).hpRatio, 1);
});
test('floatText queues and expires in drawFx bookkeeping', () => {
  R.clearFx(); R.floatText(5, 5, '-12', '#f00'); assert.equal(R.fxCount(), 1); R.stepFx(5); assert.equal(R.fxCount(), 0);
});
test('depth key orders by tile sum', () => { assert.ok(R.depth({ pos: { x: 5, y: 5 } }) < R.depth({ pos: { x: 6, y: 6 } })); });
