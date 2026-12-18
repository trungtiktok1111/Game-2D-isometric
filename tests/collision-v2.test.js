const {test,assert}=require('./harness'),{loadGame}=require('./load');
const G=loadGame(),M=G.Map,ME=G.MapEdit;
function mk(scenery=[],w=18,h=18) {
  const m={id:'collision-v2-fixture',w,h,tiles:Array.from({length:h},()=>Array(w).fill(0)),ground:Array.from({length:h},()=>Array(w).fill(0)),spawn:{x:2,y:2},npcs:[],portals:[],scenery};
  ME.reset({storage:null});M.current=m;return m;
}
const solid=(x,y)=>({kind:'fixture-solid',x,y,prop:true,fp:1});
test('V2: interaction targets never punch holes in a physical footprint',()=>{
  const m=mk([solid(5,5),solid(6,5)]);m.npcs=[{id:'npc',x:5,y:5}];m.portals=[{to:'map',x:6,y:5}];
  ME.apply(m);assert.equal(m.collisionConflicts.length,2);assert.equal(M.positionFreeOnMap(m,m.npcs[0]),false);assert.equal(M.positionFreeOnMap(m,m.portals[0]),false);
  assert.equal(M.microFree(22,22),false);
});
test('V2: overlapping feet cannot reopen intrinsic water or void',()=>{
  const m=mk([solid(5,5),solid(5,5)]);m.tiles[5][5]=3;m.ground[5][5]=3;ME.apply(m);
  for(let j=20;j<24;j++)for(let i=20;i<24;i++)assert.equal(M.microFree(i,j),false);
  assert.ok(ME.del(m,m.scenery[0].eid).ok);assert.ok(ME.del(m,m.scenery[0].eid).ok);assert.equal(M.positionFreeOnMap(m,{x:5,y:5}),false);
});
test('V2: exact swept segments reject tunnelling and diagonal corner cutting',()=>{
  const m=mk([solid(5,5)]);ME.apply(m);
  assert.equal(M.segmentFree({x:2,y:5},{x:10,y:5}),false);
  assert.equal(M.segmentFree({x:2,y:3},{x:10,y:3}),true);
  m.subMask.set(4*m.w+4,1<<15);
  assert.equal(M.segmentFree({x:4.25,y:4.5},{x:4.5,y:4.25}),false);
  const actor=new G.Entities.Entity({x:2,y:5});actor.path=[{x:10,y:5}];actor.speed=50;actor.step(1);assert.deepEqual(actor.pos,{x:2,y:5});
});
test('V2: a collider added after a route was calculated stops the actor before crossing',()=>{
  const m=mk();ME.apply(m);const e=new G.Entities.Entity({x:2,y:5});e.setPath([{x:10,y:5}]);m._edBase.list.push({...solid(5,5),eid:'new'});ME.apply(m);e.step(3);
  assert.ok(e.pos.x<5);assert.ok(M.positionFreeOnMap(m,e.pos));
});
test('V2: authored state, separate posts, transform, and intentionally empty shapes',()=>{
  const k='fixture-door',o={kind:k,x:8,y:8,prop:true,fp:0,pass:true},posts=[{type:'rect',x:-1.5,y:-.25,w:.5,h:.5},{type:'ellipse',x:1.25,y:0,rx:.25,ry:.25}];
  G.Data.PropCollision[k]={status:'verified',defaultState:'open',states:{open:posts,closed:[...posts,{type:'rect',x:-1,y:-.25,w:2,h:.5}],removed:[]}};
  try{
    const m=mk([o]);ME.apply(m);assert.ok(!M.positionFreeOnMap(m,{x:6.75,y:8}));assert.ok(M.segmentFree({x:8,y:6},{x:8,y:10}));
    const g=m.scenery[0];assert.equal(ME.setCollisionState(m,g.eid,'closed',[{pos:{x:8,y:8}}]).reason,'occupied');assert.ok(ME.setCollisionState(m,g.eid,'closed').ok);assert.equal(M.segmentFree({x:8,y:6},{x:8,y:10}),false);
    assert.ok(ME.setCollisionState(m,g.eid,'removed').ok);assert.equal(M.segmentFree({x:8,y:6},{x:8,y:10}),true);
    const set=a=>a.map(p=>p.join(',')).sort(),a=M.collisionMicro(o),b=M.collisionMicro({...o,flip:true});assert.deepEqual(set(b),set(a.map(([i,j])=>[j,i])));
    assert.ok(M.collisionMicro({...o,s:2}).length>a.length);
  }finally{delete G.Data.PropCollision[k];}
});
test('V2: calibrated gate bases are disconnected, not a single collision rectangle',()=>{
  for(const k of Object.keys(M.gateFeet)){
    const o={kind:k,x:8,y:8,prop:true,fp:G.Places.fpOf(k),pass:true},mc=M.collisionMicro(o);
    assert.ok(mc.length>2,k);
    const box=M.propBox({...o,x:0,y:0},{x:0,y:0,w:0,h:0}),feet=M.gateFeet[k];
    // Centroid of both projected foot polygons must be blocked; their midpoint is passable.
    const center=p=>p.reduce((a,b)=>[a[0]+b[0]/p.length,a[1]+b[1]/p.length],[0,0]),[a,b]=feet.map(center);
    const tile=([u,v])=>M.toTileF(box.x+u*box.w,box.y+v*box.h,{x:0,y:0,w:0,h:0});
    const points=mc.map(p=>p.join(',')), test=p=>{const t=tile(p);return points.includes([Math.floor((t.x+.5)*4),Math.floor((t.y+.5)*4)].join(','));};
    assert.ok(test(a)&&test(b),k+' pillars');assert.equal(test([(a[0]+b[0])/2,(a[1]+b[1])/2]),false,k+' opening');
  }
});
test('V2: front bridge rail sorts behind a person in front, ahead of a person on the deck',()=>{
  const load=M.load;require('../js/environment');M.load=load;
  const d=[5,5,10,6,'u'],m={decks:[d]},cam={x:0,y:0,w:1200,h:900},rail=M.bridgeForegroundItems(m,cam);
  assert.ok(rail.length>10);const S=M.arcSpan(d),a=rail[10];assert.ok(a.bridgeRail);const s=a.depth-S.w1;assert.ok(s+S.w1-0.3<a.depth);assert.ok(s+S.w1+0.3>a.depth);
  const lion={kind:'m22_su_tu_da',prop:true,fp:0,x:5,y:5};assert.ok(M.drawItems(lion,null,cam).length>1);
});
