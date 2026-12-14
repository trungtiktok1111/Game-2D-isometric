// New geometry-locked 2:1 source art. No existing game image is read or modified.
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const out = path.resolve(__dirname, '../assets/maps/thanh-thach/sample');
fs.mkdirSync(out, { recursive: true });
const S = 3;
const meta = { projection: { tileWidth: 64, tileHeight: 32, sourceScale: S, axisX: [32,16], axisY: [-32,16] }, status: 'sample-unapproved', assets: {} };
function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}};
function canvas(w,h){const c=createCanvas(w*S,h*S),g=c.getContext('2d');g.scale(S,S);return {c,g}};
function save(name,obj,anchor,footprint,layer){const file=name+'.png';fs.writeFileSync(path.join(out,file),obj.c.toBuffer('image/png'));meta.assets[name]={file,sourceSize:[obj.c.width,obj.c.height],anchor:anchor.map(v=>v*S),footprint,layer};}
function shape(g,pts,fill,stroke){g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.8;g.stroke()}}
function line(g,a,b,col,w=1){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
function iso(x,y){return [(x-y)*32,(x+y)*16]}
function tile(kind,n){const {c,g}=canvas(64,32),rng=seed(200+kind.charCodeAt(0)*31+n*97);const colors={grass:['#6c8154','#748a5b','#687d51'],dirt:['#a58a68','#ad916e','#9e8260'],stone:['#8e908a','#969790','#858982'],water:['#4a8086','#518a91','#447a82']}, base=colors[kind][n%3];shape(g,[[32,0],[64,16],[32,32],[0,16]],base);
 g.save();g.beginPath();g.moveTo(32,0);g.lineTo(64,16);g.lineTo(32,32);g.lineTo(0,16);g.closePath();g.clip();
 if(kind==='stone'){
   // Joint lines align with the 2:1 grid; each tile has a distinct cut-stone layout.
   const x=12+(n%3)*7;
   line(g,[x,10],[x+29,25],'#696b66',.85);line(g,[x+1,9],[x+30,24],'#abb0a8',.65);
   line(g,[45,6],[16,21],'#6f726c',.75);line(g,[45,5],[16,20],'#bcc0b8',.5);
   for(let i=0;i<38;i++){let x=rng()*64,y=rng()*32;g.fillStyle=rng()>.5?'#b1b4ac55':'#575b5740';g.fillRect(x,y,1+rng()*2,.4+rng())}
 }else if(kind==='water'){
   for(let i=0;i<7;i++){let x=rng()*64,y=rng()*32;line(g,[x,y],[x+5+rng()*8,y-1-rng()*2],'#a8d0be55',.6)}
 }else{
   for(let i=0;i<85;i++){let x=rng()*64,y=rng()*32;g.fillStyle=rng()>.5?'#d0be8a22':'#233f2424';g.fillRect(x,y,.5+rng()*2,.4+rng())}
   if(kind==='grass')for(let i=0;i<5;i++){let x=6+rng()*52,y=5+rng()*21;line(g,[x,y+1],[x-1,y-1],'#394e32',.7);line(g,[x,y+1],[x+1,y-2],'#9bb575',.7)}
 }
 g.restore();return {c,g};
}
for(const [kind,id,count] of [['grass','TT_G01',4],['dirt','TT_G06',4],['stone','TT_G08',6],['water','TT_W01',3]])for(let n=0;n<count;n++)save(`${id}_${String(n).padStart(2,'0')}`,tile(kind,n),[32,16],[1,1],'ground');
// Four physical edges, plus every combination including convex and concave joins.
// Bit order is -x, -y, +x, +y. Masks are translucent overlays, never a stretched road image.
function edge(kind,mask){const o=canvas(64,32),g=o.g;const corners=[[32,0],[64,16],[32,32],[0,16]];
 const pair=[[3,0],[0,1],[1,2],[2,3]],dark=kind==='road'?'#6d6144':'#666a63',light=kind==='road'?'#b8a17a':'#b9b9ad';
 g.save();g.beginPath();for(let i=0;i<4;i++){if(i)g.lineTo(...corners[i]);else g.moveTo(...corners[i])}g.closePath();g.clip();
 for(let i=0;i<4;i++)if(mask&(1<<i)){const [a,b]=pair[i];line(g,corners[a],corners[b],dark,4);line(g,corners[a],corners[b],light,1.2)}g.restore();return o}
for(const [kind,id] of [['road','TT_G09_grass_road'],['plaza','TT_G11_plaza_road']])for(let mask=0;mask<16;mask++)save(`${id}_${String(mask).padStart(2,'0')}`,edge(kind,mask),[32,16],[1,1],'ground-edge');

// Same 4×3 tile footprint and anchor for body and roof. The two layers can be
// independently depth sorted or faded when a player is behind the building.
const houseW=360,houseH=300,OX=160,OY=150, houseAnchor=[OX+32,OY+112];
const P=(x,y,z=0)=>{const p=iso(x,y);return [p[0]+OX,p[1]+OY-z]};
function houseBody(){let o=canvas(houseW,houseH),g=o.g;const A=P(0,0),B=P(4,0),D=P(0,3),E=P(4,3),At=P(0,0,68),Bt=P(4,0,68),Dt=P(0,3,68),Et=P(4,3,68);
 shape(g,[Bt,Et,E,B],'#a18d73','#5c4a36');shape(g,[Dt,Et,E,D],'#c0aa88','#61513e');
 // muted plaster grain, clipped to the two visible walls
 const rng=seed(601);g.save();g.beginPath();for(const poly of [[Bt,Et,E,B],[Dt,Et,E,D]]){g.moveTo(...poly[0]);for(const p of poly.slice(1))g.lineTo(...p);g.closePath()}g.clip();
 for(let i=0;i<850;i++){g.fillStyle=rng()>.5?'#e4cba225':'#5e4d3520';g.fillRect(45+rng()*265,90+rng()*155,.3+rng()*1.8,.3+rng()*1.2)}g.restore();
 // timber posts and lower stone foundation
 for(const [u,v] of [[D,Dt],[E,Et],[B,Bt]])line(g,u,v,'#56432f',5);
 for(let k=1;k<4;k++){const t=k/4,u=[Dt[0]*(1-t)+Et[0]*t,Dt[1]*(1-t)+Et[1]*t],v=[D[0]*(1-t)+E[0]*t,D[1]*(1-t)+E[1]*t];line(g,u,v,'#72543a',2.4)}
 line(g,Dt,Et,'#735638',4);line(g,Bt,Et,'#6d4f36',3);
 line(g,D,E,'#645e51',7);line(g,B,E,'#6c6253',6);
 // door is centred on the accessible southern wall
 const d=[(D[0]+E[0])/2,(D[1]+E[1])/2];shape(g,[[d[0]-12,d[1]-38],[d[0]+12,d[1]-26],[d[0]+12,d[1]+1],[d[0]-12,d[1]-11]],'#4b3429','#2b211a');line(g,[d[0]+6,d[1]-13],[d[0]+7,d[1]-12],'#dbba70',2);line(g,[d[0]-14,d[1]-40],[d[0]+14,d[1]-26],'#473522',3);
 // narrow lattice window on right wall
 const v=[(B[0]+E[0])/2,(B[1]+E[1])/2-36];shape(g,[[v[0]-9,v[1]-9],[v[0]+9,v[1]],[v[0]+9,v[1]+14],[v[0]-9,v[1]+5]],'#3c3029','#6b4b2d');line(g,[v[0],v[1]-5],[v[0],v[1]+10],'#c1a276',2);
 return o}
function houseRoof(){let o=canvas(houseW,houseH),g=o.g;const A=P(0,0,74),B=P(4,0,74),D=P(0,3,74),E=P(4,3,74),R0=P(0,1.5,102),R1=P(4,1.5,102);
 shape(g,[B,R1,E],'#aa967b','#5e5143');shape(g,[A,B,R1,R0],'#404747','#292d2d');shape(g,[R0,R1,E,D],'#545b5a','#2b3131');
 // roof courses follow the same projected axes, no vanishing point
 for(let row=1;row<6;row++){const f=row/6;let u=[R0[0]*(1-f)+D[0]*f,R0[1]*(1-f)+D[1]*f],v=[R1[0]*(1-f)+E[0]*f,R1[1]*(1-f)+E[1]*f];line(g,u,v,row%2?'#737e7b':'#303a39',2.2);for(let k=1;k<9;k++){const t=(k+(row%2)*.5)/9,x=u[0]+(v[0]-u[0])*t,y=u[1]+(v[1]-u[1])*t;line(g,[x,y-1],[x-2,y+5],'#303a39',.8)}}
 line(g,R0,R1,'#242a2a',4);line(g,D,E,'#303636',3);return o}
save('TT_A01_body',houseBody(),houseAnchor,[4,3],'body');save('TT_A01_roof',houseRoof(),houseAnchor,[4,3],'overhead');

// Bridge is split into walkable deck and independent rear/front rails.
const BW=380,BH=260,BO=[210,40],bridgeAnchor=[BO[0]+iso(3,6)[0],BO[1]+iso(3,6)[1]];
const Q=(x,y,z=0)=>{const p=iso(x,y);return [BO[0]+p[0],BO[1]+p[1]-z]};
function deck(){const o=canvas(BW,BH),g=o.g;for(let x=0;x<3;x++)for(let y=0;y<6;y++){const p=Q(x,y),a=[[p[0],p[1]-16],[p[0]+32,p[1]],[p[0],p[1]+16],[p[0]-32,p[1]]];shape(g,a,(x+y)%3?'#987850':'#ab8b60','#6a5235');line(g,[p[0]-18,p[1]-7],[p[0]+15,p[1]+8],'#5f492f',.8)}return o}
function rail(which){const o=canvas(BW,BH),g=o.g;const yy=which==='rear'?0:6;for(let x=0;x<=3;x++){const p=Q(x,yy);line(g,p,[p[0],p[1]-22],'#4b3627',4)}for(const z of [14,19])line(g,Q(0,yy,z),Q(3,yy,z),'#6c4b30',3);return o}
save('TT_B01_deck',deck(),bridgeAnchor,[3,6],'walkable');save('TT_B01_rail_rear',rail('rear'),bridgeAnchor,[3,6],'back-occluder');save('TT_B01_rail_front',rail('front'),bridgeAnchor,[3,6],'front-occluder');
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(meta,null,2)+'\n');
console.log(`Wrote ${Object.keys(meta.assets).length} source PNGs to ${out}`);
