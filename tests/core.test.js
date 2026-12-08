const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
test('clamp', () => { assert.equal(G.Util.clamp(5,0,3),3); assert.equal(G.Util.clamp(-1,0,3),0); assert.equal(G.Util.clamp(2,0,3),2); });
test('seeded randInt repeatable', () => {
  G.Util.seed(1); const a=[G.Util.randInt(1,100),G.Util.randInt(1,100)];
  G.Util.seed(1); const b=[G.Util.randInt(1,100),G.Util.randInt(1,100)];
  assert.deepEqual(a,b);
});
test('randInt inclusive bounds', () => { G.Util.seed(7); for (let i=0;i<500;i++){const v=G.Util.randInt(1,3); assert.ok(v>=1&&v<=3);} });
test('events on/emit/off', () => {
  let n=0; const f=()=>n++; G.Events.on('x',f); G.Events.emit('x'); G.Events.emit('x'); G.Events.off('x',f); G.Events.emit('x'); assert.equal(n,2);
});
