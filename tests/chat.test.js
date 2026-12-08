const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const C = G.Chat;
test('six channels with labels', () => { assert.deepEqual(C.CHANNELS.map(c => c.id), ['tonghop', 'mat', 'ten', 'banghoi', 'monphai', 'khac']); assert.equal(C.CHANNELS[0].label, 'Tổng Hợp'); });
test('cap 200 messages, oldest dropped', () => {
  C.reset(); for (let i = 1; i <= 250; i++) C.post('tonghop', 'X', 'm' + i);
  const m = C.get('tonghop'); assert.equal(m.length, 200); assert.equal(m[0].text, 'm51'); assert.equal(m[199].text, 'm250');
});
test('guild channel is separate from general', () => {
  C.reset(); C.post('banghoi', 'A', 'hello bang'); assert.equal(C.get('banghoi').length, 1); assert.equal(C.get('tonghop').length, 0);
});
test('system messages land in tonghop and flagged', () => { C.reset(); C.system('Thông báo'); const m = C.get('tonghop')[0]; assert.equal(m.system, true); });
test('unknown channel falls back to khac without throwing', () => { C.reset(); C.post('zzz', 'A', 'x'); assert.equal(C.get('khac').length, 1); });
test('chat event fires per post', () => { let n = 0; const f = () => n++; G.Events.on('chat', f); C.post('tonghop', 'A', 'x'); G.Events.off('chat', f); assert.equal(n, 1); });
test('tick produces bot chatter and never throws', () => {
  C.reset(); G.Guild.spawnBots(22, 'duongchau'); for (let i = 0; i < 200; i++) C.tick(3);
  assert.ok(C.get('tonghop').length >= 1); assert.ok(C.get('tonghop').length <= 200);
});
