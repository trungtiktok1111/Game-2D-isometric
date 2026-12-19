/* QA browser entry only. Never loaded by index.html, never writes map storage,
 * never promotes HOLD to released catalog; all collision here is provisional. */
(function(){
  'use strict';
  const G=globalThis.Game,M=G.Map,ME=G.MapEdit,R=G.Render;
  const DIR='draft-art/thanh-long-20261219/', id=k=>'qa_thanh_long_'+k, $=k=>document.getElementById(k);
  const stage=$('stage'), ctx=stage.getContext('2d'), C=24, byId=new Map(), tileById=new Map(), atlases=new Map(), byKey=new Map();
  let manifest,plan,map,actor,selected,mode='look',zoom=1,grid=false,coll=false,drag=null,sample=false,terrainRev=0,groundCache=null,overrides=new Map(),panels=[],undo=[],last=0,ready=false;
  const cam={x:0,y:0,w:1,h:1}, toggle=(k,v)=>$(k).setAttribute('aria-pressed',String(v));
  function status(t){$('status').textContent=t;}
  function err(e){$('error').textContent=(e?.message||String(e));status('Không thể tải hoặc kiểm thử.');console.error(e);}
  function getJSON(path){return fetch(DIR+path).then(r=>{if(!r.ok)throw Error(path+': HTTP '+r.status);return r.json()});}
  function loadImage(path){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Không tải được ảnh: '+path));im.src=DIR+path;});}
  function drawTile(g,key,x,y,w,h){
    const t=tileById.get(key);if(!t)return;
    const im=atlases.get(t.atlas);if(!im)return;
    g.drawImage(im,...t.rect,x,y,w,h);
  }
  function tileName(k){
    if(k==='plaza_dragon_6x6')return 'Hoa văn rồng 6 × 6 ô';
    if(k.startsWith('grass_'))return 'Cỏ nền '+k.slice(6).replaceAll('_','.');
    if(k.startsWith('paving_'))return 'Nền đá '+k.slice(7).replaceAll('_','.');
    if(k.startsWith('plaza_'))return 'Hoa văn rồng '+k.slice(6).replaceAll('_','.');
    return 'Viền đá '+k.replace('trim_','').replaceAll('_',' ');
  }
  function register(data,atlas){
    for(const r of data.sources){
      byId.set(r.id,r);
      if(r.role==='walkable-ground')continue;
      const key=id(r.id), [w,h]=r.renderCanvasPx1x;
      if(G.Data.Props[key])throw Error('ID kiểm duyệt trùng: '+key);
      G.Data.Props[key]={tag:'qa',w,h,anchor:r.anchorNormalized,src:DIR+r.path,qaOnly:true};
      // The engine accepts only status verified for explicit collision models;
      // this field is internal to this isolated page, not asset release approval.
      (G.Data.PropCollision??={})[key]={status:'verified',previewOnly:true,shapes:r.colliderPreview||[]};
      byKey.set(key,r);
    }
    for(const [k,t] of Object.entries(atlas.tiles)){if(t.rect.some(n=>!Number.isInteger(n)))throw Error('Atlas rect không hợp lệ: '+k);tileById.set(k,t);}
    // Draft depth estimate by projected footprint; do not affect production render.
    const old=M.propSlices;
    M.propSlices=o=>{
      const r=byKey.get(o.kind);if(!r)return old?.(o)||null;
      const f=r.footprintLocal;if(!Array.isArray(f)||f.length<3)return null;
      const b=M.propBox({...o,x:0,y:0},{x:0,y:0,w:0,h:0}),n=Math.max(1,Math.ceil(b.w/16)),xs=f.map(p=>p[0]),ys=f.map(p=>p[1]);
      const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),ox=(o.x-o.y)*32,out=[];
      for(let i=0;i<n;i++){const a=b.x+b.w*i/n,c=b.x+b.w*(i+1)/n,ray=(a+c)/64,at=Math.max(x0-y1,Math.min(x1-y0,ray)),u=Math.min(x1,y1+at);out.push({i0:i,i1:i+1,n,x0:a+ox,x1:c+ox,depth:o.x+o.y+2*u-at});}
      return out;
    };
  }
  const groundRep=r=>r.id==='tl_ground_grass'?'grass_0_0':r.id==='tl_ground_paving'?'paving_0_0':'plaza_dragon_6x6';
  function fill(){
    const q=$('search').value.trim().toLowerCase(),isTile=$('group').value==='tiles';
    const entries=isTile?[...tileById.keys()].map(k=>({key:k,name:tileName(k),tile:k})): [...byId.values()].map(r=>({key:r.id,name:r.name,source:r,tile:r.role==='walkable-ground'?groundRep(r):null}));
    const filtered=entries.filter(e=>(e.key+' '+e.name).toLowerCase().includes(q));
    $('list').replaceChildren();$('count').textContent=filtered.length+' / '+entries.length+(isTile?' mảnh nền':' tài nguyên nguồn');
    for(const a of filtered){
      const b=document.createElement('button');b.className='asset'+(selected?.key===a.key?' active':'');b.dataset.key=a.key;b.title=a.name+' · HOLD';
      if(a.tile){const cv=document.createElement('canvas');cv.width=160;cv.height=80;drawTile(cv.getContext('2d'),a.tile,0,0,160,80);b.append(cv);}
      else {const im=new Image();im.loading='lazy';im.src=DIR+a.source.path;im.alt=a.name;b.append(im);}
      const label=document.createElement('span');label.textContent=a.name;b.append(label);b.onclick=()=>choose(a);$('list').append(b);
    }
  }
  function choose(a){selected=a;for(const b of $('list').children)b.classList.toggle('active',b.dataset.key===a.key);if(mode==='look')build(false);info();status(mode==='place'?'Nhấp nền để đặt thử '+a.name:mode==='walk'?'Chọn Di chuyển và nhấp vào nền.':'Đang xem '+a.name);}
  function put(k,x,y){return {kind:id(k),x,y,prop:true,fp:0,pass:!(byId.get(k)?.colliderPreview||[]).length,s:1};}
  function inRect(x,y,a){return x>=a[0]&&x<=a[2]&&y>=a[1]&&y<=a[3];}
  function isPaved(x,y){return sample?inRect(x,y,plan.plaza)||plan.routes.some(q=>q.from[0]===q.to[0]?Math.abs(x-q.from[0])<=q.width/2&&y>=q.from[1]&&y<=q.to[1]:Math.abs(y-q.from[1])<=q.width/2&&x>=q.from[0]&&x<=q.to[0]):selected?.source?.id==='tl_ground_grass'?false: Math.abs(x-C)<=10&&Math.abs(y-C)<=10;}
  function build(city){
    sample=city;overrides=new Map();panels=[];undo=[];terrainRev++;groundCache=null;
    const N=city?68:48,tiles=Array.from({length:N},(_,y)=>Array.from({length:N},(_,x)=>isPaved(x,y)?2:0)),scenery=[];
    if(city){for(const p of plan.placements)if(byKey.has(id(p.id)))scenery.push(put(p.id,p.x,p.y));const p=plan.centerPanel;panels.push({x:(p[0]+p[2])/2,y:(p[1]+p[3])/2,key:'plaza_dragon_6x6'});}
    else if(selected?.source&&selected.source.role!=='walkable-ground')scenery.push(put(selected.key,C,C));
    else if(selected?.tile){if(selected.tile==='plaza_dragon_6x6')panels.push({x:C+.5,y:C+.5,key:selected.tile});else if(!selected.source)overrides.set(C+','+C,selected.tile);}
    const spawn=city?{x:34,y:34}:{x:C+6,y:C};
    map={id:'thanh-long-qa-sandbox',w:N,h:N,theme:'grass',tiles,ground:tiles.map(a=>a.slice()),scenery,spawn,npcs:[],portals:[]};
    ME.reset({storage:null});M.current=map;ME.apply(map);
    actor=new G.Entities.Player({tile:spawn,name:'Kiểm thử',level:99,sect:'vodang',created:true,gender:'nam'});actor.equipment.mount={id:'ngua_xich_tho',count:1};actor.speed=5;toggle('mount',false);
    // Focus on a clear centered area; city plan uses camera center only, not a map mutation.
    const f=city?{x:34,y:34}:{x:C,y:C};cam.x=(f.x-f.y)*32;
    const r=selected?.source;cam.y=(f.x+f.y+1)*16-(city?90:r?.renderCanvasPx1x?Math.min(160,r.renderCanvasPx1x[1]*r.anchorNormalized[1]*.5):20);
    info();
  }
  function info(){const r=selected?.source, a=selected?.tile;
    $('info').textContent=(sample?'Cảnh ráp thử · không dùng hai tường bị loại':selected?.name||'Sân kiểm thử')+' · '+zoom+'00% · '+(r?.native3xTargetPass===false?'Thiếu độ phân giải 3× · ': '')+'HOLD / chưa duyệt'+(a?' · nền đi được':'');
  }
  function setMode(m){mode=m;for(const k of ['look','place','walk'])toggle(k,k===m);if(m==='look'&&selected)build(false);status(m==='place'?'Chọn tài nguyên rồi nhấp sân thử để đặt.':m==='walk'?'Nhấp nền để nhân vật tự tìm đường.':'Chọn hình để xem riêng.');}
  function setZoom(z){zoom=z;for(let i=1;i<=3;i++)toggle('z'+i,i===z);groundCache=null;info();}
  function tileAt(x,y){const v=overrides.get(x+','+y);if(v)return v;return map.tiles[y][x]===2?'paving_'+x%10+'_'+y%10:'grass_'+x%4+'_'+y%4;}
  function drawGround(){
    // Assemble the native 3× art at integer pixel positions; scale the assembled layer once.
    const k=[cam.x,cam.y,cam.w,cam.h,terrainRev].join('|');
    if(!groundCache||groundCache.key!==k){
      const W=Math.ceil(cam.w*3)+6,H=Math.ceil(cam.h*3)+6,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
      const project=(x,y)=>{const p=M.toScreen(x,y,cam);return [Math.round(p.x*3)+3,Math.round(p.y*3)+3]};
      const paved=(x,y)=>x>=0&&y>=0&&x<map.w&&y<map.h&&tileAt(x,y).startsWith('paving_');
      for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){
        const [px,py]=project(x,y);if(px < -96||px>W+96||py < -48||py>H+48)continue;
        const key=tileAt(x,y);
        if(key.startsWith('trim_')){drawTile(g,map.tiles[y][x]===2?'paving_'+x%10+'_'+y%10:'grass_'+x%4+'_'+y%4,px-96,py-48,192,96);drawTile(g,key,px-96,py-48,192,96);}
        else {drawTile(g,key,px-96,py-48,192,96);if(paved(x,y))for(const [side,dx,dy] of [['xp',1,0],['xn',-1,0],['yp',0,1],['yn',0,-1]])if(!paved(x+dx,y+dy))drawTile(g,'trim_'+side,px-96,py-48,192,96);}
      }
      for(const p of panels){const [px,py]=project(p.x,p.y);drawTile(g,p.key,px-576,py-288,1152,576);}
      groundCache={key:k,canvas:c,w:W/3,h:H/3};
    }
    ctx.drawImage(groundCache.canvas,-1,-1,groundCache.w,groundCache.h);
  }
  function diamond(x,y,s,fill,stroke){const r=s/2,ps=[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]];ctx.beginPath();for(let i=0;i<4;i++){const p=M.toScreen(...ps[i],cam);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
  function overlays(){if(grid){ctx.lineWidth=.6/zoom;for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){const p=M.toScreen(x,y,cam);if(p.x>=-32&&p.y>=-16&&p.x<=cam.w+32&&p.y<=cam.h+16)diamond(x,y,1,null,'#fff8c744');}}if(coll){ctx.lineWidth=.6/zoom;for(const o of map.scenery)for(const [i,j] of ME.micro(o))diamond(i/4-.375,j/4-.375,.25,'#ef3c3755','#ff5149aa');}}
  function frame(t){
    if(!ready)return;try{
      const W=stage.clientWidth,H=stage.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);if(stage.width!==Math.round(W*dpr)||stage.height!==Math.round(H*dpr)){stage.width=Math.round(W*dpr);stage.height=Math.round(H*dpr);}
      cam.w=W/zoom;cam.h=H/zoom;actor.step(Math.min(.05,(t-(last||t))/1000));last=t;
      ctx.setTransform(dpr*zoom,0,0,dpr*zoom,0,0);ctx.fillStyle='#617448';ctx.fillRect(0,0,cam.w,cam.h);drawGround();
      const visible=M.visibleScenery(cam),near=[M.toScreen(actor.pos.x,actor.pos.y,cam)],items=visible.flatMap(o=>M.drawItems(o,near,cam)).concat([actor]).sort((a,b)=>(a.depth??R.depth(a))-(b.depth??R.depth(b)));
      for(const e of items){if(e.scenery)M.drawScenery(ctx,e.scenery,cam,e.slice);else R.drawEntity(ctx,e,cam);}overlays();
      requestAnimationFrame(frame);
    }catch(e){ready=false;err(e);}
  }
  function click(p){
    const x=Math.round(p.x),y=Math.round(p.y);if(x<0||y<0||x>=map.w||y>=map.h)return status('Ngoài sân kiểm thử.');
    if(mode==='walk'){
      if(!M.positionFreeOnMap(map,p))return status('Ô chặn; chọn nền trống.');
      const path=M.findPath(actor.tile,{x,y});actor.setPath(path,p);return status(path.length?'Đang tìm đường đến '+x+', '+y:'Đã ở ô này hoặc chưa tìm được đường.');
    }
    if(mode!=='place'||!selected)return status('Chọn Đặt thử hoặc Di chuyển.');
    if(selected.tile){
      const key=selected.source?.id==='tl_ground_grass'?'grass_'+x%4+'_'+y%4:selected.source?.id==='tl_ground_paving'?'paving_'+x%10+'_'+y%10:selected.tile;
      if(key==='plaza_dragon_6x6'){if(x<2||y<2||x>=map.w-3||y>=map.h-3)return status('Không đủ nền 6×6 ô.');panels.push({x:x+.5,y:y+.5,key});undo.push({type:'panel'});}
      else {const pos=x+','+y;undo.push({type:'tile',pos,before:overrides.get(pos)});overrides.set(pos,key);}
      terrainRev++;return status('Đã đặt thử '+selected.name+' tại '+x+', '+y+'.');
    }
    const key=id(selected.key),result=ME.place(map,key,x,y,{s:1});
    if(!result.ok)return status('Không đặt được: chồng vật hoặc ô chặn.');
    if(!M.positionFreeOnMap(map,actor.pos)){ME.undo(map);return status('Không đặt lên chân nhân vật.');}
    undo.push({type:'prop'});status('Đã đặt thử '+selected.name+' tại '+x+', '+y+'.');
  }
  $('search').oninput=fill;$('group').onchange=()=>{$('search').value='';fill();};
  for(const z of [1,2,3])$('z'+z).onclick=()=>setZoom(z);
  $('grid').onclick=()=>{grid=!grid;toggle('grid',grid);};$('collision').onclick=()=>{coll=!coll;toggle('collision',coll);};
  for(const m of ['look','place','walk'])$(m).onclick=()=>setMode(m);
  $('city').onclick=()=>{if(!ready)return;build(true);mode='walk';for(const m of ['look','place','walk'])toggle(m,m===mode);status('Cảnh ráp thử đã nạp. Nhấp nền để đi.');};
  $('reset').onclick=()=>{if(ready){build(sample);status('Đặt lại sân thử, bản đồ chính không thay đổi.');}};
  $('mount').onclick=()=>{if(actor){actor.mounted=!actor.mounted;toggle('mount',actor.mounted);}};
  $('undo').onclick=()=>{const a=undo.pop();if(!a)return status('Chưa có thao tác đặt thử.');if(a.type==='prop')ME.undo(map);else if(a.type==='panel')panels.pop();else if(a.before!=null)overrides.set(a.pos,a.before);else overrides.delete(a.pos);terrainRev++;status('Đã hoàn tác.');};
  stage.addEventListener('pointerdown',e=>{if(!ready)return;drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:false};stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){cam.x=drag.cx-dx/zoom;cam.y=drag.cy-dy/zoom;}});
  stage.addEventListener('pointerup',e=>{if(!drag)return;if(!drag.moved){const b=stage.getBoundingClientRect();click(M.toTileF((e.clientX-b.left)/zoom,(e.clientY-b.top)/zoom,cam));}drag=null;});
  stage.addEventListener('pointercancel',()=>{drag=null;});
  stage.addEventListener('wheel',e=>{e.preventDefault();setZoom(Math.min(3,Math.max(1,zoom+(e.deltaY<0?1:-1))));},{passive:false});
  async function start(){
    [manifest,plan]=await Promise.all([getJSON('manifest.json'),getJSON('map-plan-reuse-walls.json')]);const atlas=await getJSON('atlas-manifest.json');
    register(manifest,atlas);
    const files=[...new Set([...tileById.values()].map(t=>t.atlas))];await Promise.all(files.map(async f=>atlases.set(f,await loadImage(f))));
    for(const [k,t] of tileById){const im=atlases.get(t.atlas),[x,y,w,h]=t.rect;if(x<0||y<0||x+w>im.naturalWidth||y+h>im.naturalHeight)throw Error('Atlas ngoài ảnh: '+k);}
    const r=byId.get('tl_v4_tiep_dan_dien')||[...byId.values()][0];selected={key:r.id,name:r.name,source:r,tile:r.role==='walkable-ground'?groundRep(r):null};
    fill();build(false);ready=true;status('Đã nạp '+byId.size+' nguồn và '+tileById.size+' mảnh nền. Kéo để lia camera.');
    // Test hooks expose only sandbox state and exact source paths, not saved game state.
    globalThis.ThanhLongReview={get state(){return {ready,selected:selected.key,mode,zoom,props:map.scenery.length,tiles:overrides.size,panels:panels.length,actor:{...actor.pos},sources:byId.size,tileCount:tileById.size};},get map(){return map;},get cam(){return cam;},chooseSource(k){const r=byId.get(k);choose({key:k,name:r.name,source:r,tile:r.role==='walkable-ground'?groundRep(r):null});},click,sourceIds:[...byId.keys()]};
    requestAnimationFrame(frame);
  }
  start().catch(err);
})();
