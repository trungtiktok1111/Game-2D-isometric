const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const Gd = G.Guild;
test('ranks list', () => { assert.deepEqual(Gd.RANKS, ['Chủ Bang', 'Phó Bang', 'Trưởng Lão', 'Đường Chủ', 'Bang Chúng']); });
test('spawnBots returns 22 walkable bots, unique names, one leader per guild', () => {
  G.Map.load('duongchau'); const bots = Gd.spawnBots(22, 'duongchau');
  assert.equal(bots.length, 22); assert.equal(new Set(bots.map(b => b.name)).size, 22);
  for (const b of bots) assert.ok(G.Map.isWalkable(b.tile.x, b.tile.y));
  const guilds = new Set(bots.filter(b => b.guild).map(b => b.guild)); assert.ok(guilds.size >= 2);
  for (const g of guilds) assert.ok(bots.filter(b => b.guild === g && b.rank === 'Chủ Bang').length <= 1);
  assert.ok(bots.some(b => b.faction === 'Tong') && bots.some(b => b.faction === 'Kim'));
});
test('titleFor', () => {
  assert.equal(Gd.titleFor({ guild: null }), ''); assert.equal(Gd.titleFor({}), '');
  assert.ok(Gd.titleFor({ guild: 'Thiên Địa Hội', rank: 'Phó Bang' }).includes('Phó Bang'));
});
test('party is at most 5 and from same guild when player has one', () => {
  G.Map.load('duongchau'); const bots = Gd.spawnBots(22, 'duongchau'); const g = bots.find(b => b.guild).guild;
  const party = Gd.party({ guild: g, faction: 'Tong' }, bots); assert.ok(party.length <= 5); assert.ok(party.every(b => b.guild === g));
  assert.ok(Gd.party({ guild: null, faction: 'Tong' }, bots).length <= 5);
});
