const fs=require('fs'),path=require('path');
const base=__dirname,root=path.resolve(process.env.GAME_ROOT||path.resolve(base,'../../game-wall-v4-production')); process.chdir(root);
const {Image:NativeImage,createCanvas,DOMMatrix}=require('@napi-rs/canvas');
const aliases=new Map(),pending=[];
class GameImage extends NativeImage{set src(v){this._url=v;const file=aliases.get(v)||path.resolve(root,v);if(!fs.existsSync(file))return;super.src=file;pending.push(this);}get src(){return this._url;}}
globalThis.Image=GameImage;
const G=require(path.join(root,'tests/load')).loadGame(),M=G.Map,ME=G.MapEdit,R=G.Render;
globalThis.document={createElement:t=>{if(t!=='canvas')throw Error(t);return createCanvas(1,1);}};globalThis.DOMMatrix=DOMMatrix;
require(path.join(root,'js/environment'));
const records=JSON.parse(fs.readFileSync(path.join(base,'evidence/asset-review.json'))),plan=JSON.parse(fs.readFileSync(path.join(base,'map-plan.json')));
const get=id=>records.find(r=>r.id===id), out=path.join(base,'evidence');
for(const r of records){
 aliases.set('assets/town/'+r.id+'.webp',path.join(base,r.source));
 const sc=G.Places.scaleOf(r.id);
 G.Data.Props[r.id]={tag:'w',w:r.renderCanvasPx1x[0]/sc,h:r.renderCanvasPx1x[1]/sc,anchor:r.anchorNormalized};
 G.Data.PropCollision[r.id]={status:'verified',shapes:r.collider};
 G.Data.PropOcclusion[r.id]={status:'verified',envelopes:[[-r.w/2,-r.d/2,r.w/2,r.d/2]]};
}
const settle=async()=>{for(let i=0;i<100;i++){if(pending.every(im=>im.width>0))return;await new Promise(r=>setTimeout(r,25));}};
function map(name,W,H,placements,paved,spawn={x:W/2,y:H/2},npcs=[]){
 const tiles=Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>paved(x,y)?2:0));
 const m={id:name,w:W,h:H,theme:'grass',tiles,ground:tiles.map(a=>a.slice()),scenery:placements.map((p,i)=>({kind:p.id,x:p.x,y:p.y,prop:true,fp:0,s:1,pass:true,eid:'local'+i})),spawn,npcs,portals:[]};
 M.current=m;ME.apply(m);return m;
}
const p=(x,y)=>({x,y});
function poly(ctx,cam,coords,fill,stroke){ctx.beginPath();coords.forEach(([x,y],i)=>{let q=M.toScreen(x,y,cam);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function overlay(ctx,cam,m,grid){
 if(grid){const o=m.scenery[0];for(let x=o.x-9;x<=o.x+9;x++)for(let y=o.y-9;y<=o.y+9;y++){ctx.lineWidth=.7;poly(ctx,cam,[[x-.5,y-.5],[x+.5,y-.5],[x+.5,y+.5],[x-.5,y+.5]],null,'#dee2c341')}}
 for(const o of m.scenery){const r=get(o.kind);
 for(const [i,j] of ME.micro(o)){const x=i/4-.5,y=j/4-.5;ctx.lineWidth=.55;poly(ctx,cam,[[x,y],[x+.25,y],[x+.25,y+.25],[x,y+.25]],'rgba(210,30,30,.2)','#f85850a0')}
 ctx.lineWidth=1.5;poly(ctx,cam,r.footprintLocal.map(([x,y])=>[o.x+x,o.y+y]),null,'#f7d653')
 }
}
const tileImages=new Map();
function tile(name){if(!tileImages.has(name)){const im=new NativeImage();im.src=path.join(base,'tiles',name+'.png');tileImages.set(name,im)}return tileImages.get(name)}
async function loadTiles(){for(const f of fs.readdirSync(path.join(base,'tiles')))tile(f.slice(0,-4)); for(let i=0;i<250;i++){if([...tileImages.values()].every(im=>im.width>0))return;await new Promise(r=>setTimeout(r,20))}throw Error('tile load failed')}
function drawNewGround(ctx,cam,m){
 // Compose at 3x on a pixel-aligned scratch canvas before scaling to view: no seam from per-tile resampling.
 const W=Math.ceil(cam.w*3)+6,H=Math.ceil(cam.h*3)+6,c=createCanvas(W,H),t=c.getContext('2d');
 const project=(x,y)=>{let p=M.toScreen(x,y,cam);return [Math.round(p.x*3)+3,Math.round(p.y*3)+3]};
 const paved=(x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h&&m.tiles[y][x]===2;
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
  let [px,py]=project(x,y);if(px<-96||py<-48||px>W+96||py>H+48)continue;
  let p=paved(x,y);
  // independent source tile indices; always integer world cells
  t.drawImage(tile(p?'paving_'+x%10+'_'+y%10:'grass_'+x%4+'_'+y%4),px-96,py-48);
  if(p){for(const [k,dx,dy] of [['xp',1,0],['xn',-1,0],['yp',0,1],['yn',0,-1]])if(!paved(x+dx,y+dy))t.drawImage(tile('trim_'+k),px-96,py-48)}
 }
 if(m.id==='tl-city-draft'||m.id==='tl-ground-test'){const [x,y]=m.id==='tl-city-draft'?[33.5,33.5]:[20.5,20.5];let [px,py]=project(x,y);t.drawImage(tile('plaza_dragon_6x6'),px-576,py-288)}
 ctx.drawImage(c,-1,-1,W/3,H/3);
}
async function render(m,cam,z,file,over,actors,header,W=1600,H=1250){
 M.current=m;let c=createCanvas(W,H),ctx=c.getContext('2d');ctx.fillStyle='#75865a';ctx.fillRect(0,0,W,H);ctx.setTransform(z,0,0,z,0,0);
 const visible=M.visibleScenery(cam);for(const o of visible){const img=M.sceneryImage(o);if(!img)throw Error('Missing sprite '+o.kind)}await settle();
 M.draw(ctx,cam,true);drawNewGround(ctx,cam,m);
 const es=actors.filter(q=>M.positionFreeOnMap(m,q)).map(q=>new G.Entities.Player({tile:q,name:'QA'}));
 const near=es.map(e=>M.toScreen(e.pos.x,e.pos.y,cam)),items=visible.flatMap(o=>M.drawItems(o,near,cam)).concat(es).sort((a,b)=>(a.depth??R.depth(a))-(b.depth??R.depth(b)));
 for(const e of items){if(e.scenery)M.drawScenery(ctx,e.scenery,cam,e.slice);else R.drawEntity(ctx,e,cam)}
 if(over)overlay(ctx,cam,m,m.scenery.length===1);
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#141c1add';ctx.fillRect(0,0,W,52);ctx.fillStyle='#fff';ctx.font='20px sans-serif';ctx.fillText(header,15,30);fs.writeFileSync(path.join(out,file),c.toBuffer('image/jpeg',91));return visible.length;
}
function route(m,a,b){M.current=m;const path=M.findPath(a,b);const pathLength=path.length;const e=new G.Entities.Player({tile:a,name:'QA'});e.setPath(path,b);for(let j=0;j<1600&&e.path.length;j++)e.step(.1);return {freeStart:M.positionFreeOnMap(m,a),freeEnd:M.positionFreeOnMap(m,b),start:a,goal:b,final:{x:e.pos.x,y:e.pos.y},pathLength,reached:Math.hypot(e.pos.x-b.x,e.pos.y-b.y)<.6};}
(async()=>{
 await loadTiles();const overviewOnly=process.argv.includes("--overview-only");const report=overviewOnly?JSON.parse(fs.readFileSync(path.join(out,"runtime-report.json"))).individual:[];
 for(const r of overviewOnly?[]:records){
  const o={id:r.id,x:20,y:20},m=map('tl-draft-'+r.id,48,48,[o],(x,y)=>x>=14&&x<=26&&y>=14&&y<=26);
  const obj=m.scenery[0],im=M.sceneryImage(obj);await settle();if(!im.width)throw Error('PNG not loaded '+r.id);
  const c={x:0+(0.5-r.anchorNormalized[0])*r.renderCanvasPx1x[0],y:41*16+(0.5-r.anchorNormalized[1])*r.renderCanvasPx1x[1]};
  const actors=[p(20+r.w/2+.8,20),p(20-r.w/2-.8,20),p(20,20+r.d/2+.8),p(20,20-r.d/2-.8)];
  for(const z of [1,2,3]){const W=1600,H=1250;const cam={...c,w:W/z,h:H/z};await render(m,cam,z,r.id+'-'+z+'x-grid.jpg',true,actors,r.id+' | '+z+'x | DRAFT — game Canvas + proposed collision',W,H)}
  const a=p(20-Math.ceil(r.w/2+2),20),b=p(20+Math.ceil(r.w/2+2),20);
  const result={id:r.id,actualImagePx:[im.width,im.height],centerBlocked:!M.positionFreeOnMap(m,p(20,20)),straightCrossBlocked:!M.segmentFree(a,b),routeAround:route(m,a,b),microCells:ME.micro(obj).length};
  report.push(result);console.log(JSON.stringify(result));
 }
 const gm=map('tl-ground-test',48,48,[],(x,y)=>x>=17&&x<=23||y>=17&&y<=23,p(20,20)); 
 for(const z of overviewOnly?[]:[1,2,3])await render(gm,{x:0,y:41*16,w:1500/z,h:1150/z},z,'ground-'+z+'x.jpg',false,[p(20,20)],'GROUND | '+z+'x | new texture adapter | actual engine walkability',1500,1150);
 const inRect=(x,y,a)=>x>=a[0]&&x<=a[2]&&y>=a[1]&&y<=a[3];
 const paved=(x,y)=>inRect(x,y,plan.plaza)||plan.routes.some(q=>q.from[0]===q.to[0]?Math.abs(x-q.from[0])<=q.width/2&&y>=q.from[1]&&y<=q.to[1]:Math.abs(y-q.from[1])<=q.width/2&&x>=q.from[0]&&x<=q.to[0]);
 const city=map('tl-city-draft',68,68,plan.placements,paved,p(34,34),plan.interactionPoints);
 const W=2700,H=1750,z=1;let cam={x:0,y:69*16-125,w:W/z,h:H/z};
 const actors=plan.interactionPoints.map(q=>p(q.x,q.y)).concat([p(34,34),p(39,35),p(30,37)]);
 const visible=process.argv.includes("--nav-only")?M.visibleScenery(cam).length:await render(city,cam,z,'city-engine-overview.jpg',false,actors,'THANH LONG THANH | draft district | actual game renderer | 100% overview | temporary ground adapter',W,H);
 if(!process.argv.includes('--nav-only'))await render(city,cam,z,'city-engine-grid.jpg',true,actors,'THANH LONG THANH | proposed collision, not approved',W,H);
 const results=plan.interactionPoints.map(q=>({name:q.name,...route(city,p(34,34),p(q.x,q.y))}));
 fs.writeFileSync(path.join(out,'runtime-report.json'),JSON.stringify({scope:'Private synthetic map via real Game.Map, MapEdit, Render, entity movement in native Canvas host, not browser or deployed game. Proposed collider geometry only; no final approval.',individual:report,ground:{centerWalkable:M.positionFreeOnMap(gm,p(20,20)),grassWalkable:M.positionFreeOnMap(gm,p(15,15)),route:route(gm,p(15,15),p(24,24))},city:{placements:city.scenery.length,visible,results,conflicts:city.collisionConflicts}},null,2));console.log('CITY',visible,results)
})().catch(e=>{console.error(e.stack);process.exit(1)});
