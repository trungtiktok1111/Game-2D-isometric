/* Actual game engine + native Canvas integration test, no browser DOM or live
 * production claim. Requires @napi-rs/canvas. Run from the repository root. */
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{createCanvas,Image,DOMMatrix}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..');process.chdir(root);
let pending=[],errors=[],raf;
class LocalImage extends Image{
  set src(v){this._url=v;const f=path.resolve(root,v);if(fs.existsSync(f)){super.src=f;pending.push(this);}else {this.missing=true;}}
  get src(){return this._url;}
}
global.Image=LocalImage;global.DOMMatrix=DOMMatrix;
class Elem{constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.classList={toggle(){}};this.style={};this.value='';this.textContent='';this.clientWidth=1300;this.clientHeight=850;this.attrs={};}append(...c){this.children.push(...c);}appendChild(c){this.children.push(c);return c;}replaceChildren(...c){this.children=c;}setAttribute(k,v){this.attrs[k]=v;}addEventListener(){}getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight};}}
const canvas=()=>{const c=createCanvas(160,80);c.clientWidth=1200;c.clientHeight=800;c.addEventListener=()=>{};c.getBoundingClientRect=()=>({left:0,top:0});c.setPointerCapture=()=>{};return c;};
const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,k==='stage'?canvas():new Elem());return nodes.get(k);};get('group').value='sources';
global.document={getElementById:get,createElement:t=>t==='canvas'?canvas():new Elem(t),addEventListener(){},querySelector(){return null;},querySelectorAll(){return []},documentElement:new Elem(),body:new Elem(),head:new Elem()};
global.window=global;global.devicePixelRatio=1;global.addEventListener=()=>{};global.requestAnimationFrame=f=>raf=f;global.fetch=async p=>({ok:fs.existsSync(p),status:fs.existsSync(p)?200:404,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))});
const html=fs.readFileSync('thanh-long-asset-review.html','utf8'),scripts=[...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(m=>m[1]);
(async()=>{
 for(const s of scripts){try{require(path.join(root,s));}catch(e){throw Error('Script '+s+': '+e.stack);}}
 for(let i=0;i<300&&!global.ThanhLongReview;i++){if(get('error').textContent)throw Error(get('error').textContent);await new Promise(r=>setTimeout(r,30));}
 const QA=global.ThanhLongReview;assert.ok(QA);assert.equal(QA.state.sources,19);assert.equal(QA.state.tileCount,165);assert.equal(get('list').children.length,19);
 assert.ok(!QA.sourceIds.includes('tl_wall_x')&&!QA.sourceIds.includes('tl_wall_y'));
 const M=Game.Map;let t=0;const frame=()=>{assert.ok(raf);raf(t+=16);if(get('error').textContent)throw Error(get('error').textContent);};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));const results=[];
 for(const k of QA.sourceIds){QA.chooseSource(k);for(let z=1;z<=3;z++){get('z'+z).onclick();frame();await sleep(16);frame();}
  const o=QA.map.scenery[0];if(o){let im=M.sceneryImage(o);for(let i=0;i<100&&!im.naturalWidth;i++)await sleep(20);assert.ok(im.naturalWidth,k);frame();assert.ok(im.src.includes('/masters/'),k);const r=QA.state;results.push({id:k,image:[im.naturalWidth,im.naturalHeight],zoom:r.zoom});}else results.push({id:k,ground:true});
 }
 get('group').value='tiles';get('group').onchange();assert.equal(get('list').children.length,165);assert.equal(QA.state.tileCount,165);
 get('group').value='sources';get('group').onchange();QA.chooseSource('tl_rock_low');get('z1').onclick();get('place').onclick();QA.click({x:30,y:30});assert.equal(QA.state.props,2);get('undo').onclick();assert.equal(QA.state.props,1);
 QA.chooseSource('tl_ground_grass');get('place').onclick();QA.click({x:29,y:29});assert.equal(QA.state.tiles,1);get('undo').onclick();assert.equal(QA.state.tiles,0);
 get('walk').onclick();const before=QA.state.actor;QA.click({x:before.x+2,y:before.y});for(let i=0;i<100;i++)frame();assert.ok(Math.abs(QA.state.actor.x-before.x)>1);
 get('city').onclick();assert.ok(QA.state.props>30);frame();await sleep(500);frame();assert.equal(QA.state.panels,1);
 fs.mkdirSync('docs/assets',{recursive:true});fs.writeFileSync('docs/assets/thanh-long-review-canvas.png',get('stage').toBuffer('image/png'));
 console.log(JSON.stringify({sourceCount:results.length,tileCount:QA.state.tileCount,city:QA.state.props,renderZooms:[100,200,300],placementUndo:true,walk:true,results},null,2));
})().catch(e=>{console.error(e.stack);process.exit(1)});
