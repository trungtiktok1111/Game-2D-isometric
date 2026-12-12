const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const m = G.Data.Maps.lang_hoa_binh;
const plan = require('../design/maps/an-hoa-thon-layout.json');

test('An Hòa uses the planned 240×240 map in the actual client runtime', () => {
  G.Map.load(m.id);
  assert.equal(m.w, 240); assert.equal(m.h, 240);
  assert.equal(m.monsterSpawns.length, 68);
  assert.equal(m.npcs.length, plan.npcs.length);
  assert.equal(m.safe, false);
  assert.equal(G.Map.safeAt({x:120,y:120}), true);
  assert.equal(G.Map.safeAt({x:200,y:120}), false);
  assert.deepEqual([m.portals[0].x,m.portals[0].y], plan.portal.at);
});

test('Three bridges cross blocked water, with dry approaches on both sides', () => {
  G.Map.load(m.id);
  for (const [x,y,w,h] of plan.terrain.bridges) {
    const cy = y + Math.floor(h/2);
    assert.equal(m.tiles[cy][x+Math.floor(w/2)], 4);
    assert.ok(G.Map.isWalkable(x-1,cy) && G.Map.isWalkable(x+w,cy));
  }
  assert.equal(m.tiles[75][173], 3, 'river outside bridge is blocked');
});

test('Gate, hall, central bridge and reed field connect through runtime A*', () => {
  G.Map.load(m.id);
  const points = [m.spawn, {x:111,y:106}, {x:151,y:119}, {x:175,y:100}];
  for (let i=1;i<points.length;i++) {
    const p = G.Map.findPath(points[i-1],points[i]);
    assert.ok(p.length > 0, `segment ${i} is navigable`);
    let prev=points[i-1];
    for(const step of p) {
      assert.ok(G.Map.isWalkable(step.x,step.y));
      if(step.x!==prev.x && step.y!==prev.y)
        assert.ok(G.Map.isWalkable(step.x,prev.y) && G.Map.isWalkable(prev.x,step.y));
      prev=step;
    }
    assert.deepEqual(prev,points[i]);
  }
});

test('All monster pack centers and house entrances are reachable in map collision data', () => {
  G.Map.load(m.id);
  for (const b of plan.buildings) {
    const [x,y]=b.entrance;
    assert.ok(G.Map.isWalkable(x,y),b.id);
  }
  for (const sp of m.monsterSpawns) {
    assert.ok(G.Map.isWalkable(sp.x,sp.y),sp.monster);
  }
});

test('Server and client load identical terrain and reverse portal arrival', () => {
  const server = require('../server/gamedata').load();
  const sm = server.Data.Maps.lang_hoa_binh;
  assert.deepEqual(JSON.stringify(sm.tiles),JSON.stringify(m.tiles));
  assert.deepEqual(JSON.stringify(sm.ground),JSON.stringify(m.ground));
  const back=server.Data.Maps.huongthuy.portals.find(p=>p.to==='lang_hoa_binh');
  assert.deepEqual([back.toX,back.toY],plan.spawn);
});
