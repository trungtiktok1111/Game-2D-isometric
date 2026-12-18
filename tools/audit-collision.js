// Offline exact V2 route audit. Non-mutating. Reports reachable interaction points.
const {loadGame}=require('../tests/load');
const G=loadGame();require('../js/environment');const M=G.Map,ME=G.MapEdit;
ME.reset({storage:null});
let maps=0,blocked=0,unconnected=0,failures=[];
for(const id of Object.keys(G.Data.Maps)){
  if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
  const m=M.load(id); ME.apply(m); if(!m.spawn)continue;maps++;const c=m.collisionConflicts||[],a={unconnected:ME.auditConnectivity(m)};
  blocked+=c.length;unconnected+=a.unconnected.length;
  if(c.length||a.unconnected.length){failures.push({map:id,blocked:c,unconnected:a.unconnected});console.log(id,'blocked',c.length,'unconnected',a.unconnected.length,JSON.stringify(a.unconnected.filter(p=>p.kind!=='camp')));}
}
console.log(JSON.stringify({maps,blocked,unconnected,failures}));
