const {test,assert}=require('./harness');
const G=require('./load').loadGame(), ME=G.MapEdit;
const report=require('../docs/assets/audit-407-v3/review.json');
test('V3 audit: 407 ID registry entries, exact classifications, no silent asset deletion',()=>{
  const all=ME.fullCatalog(), reviewed=new Set(report.map(r=>r.asset_id));
  assert.equal(all.length,407);assert.equal(reviewed.size,407);
  assert.deepEqual(new Set(all.map(c=>c.kind)),reviewed);
  assert.equal(ME.availableCatalog().length,252);assert.equal(ME.catalog().length,252);
  for(const r of report){
    assert.equal(ME.reviewStatus(r.asset_id),r.classification_A_B_C_D_or_NOT_CHECKED);
    assert.ok(ME.template(r.asset_id),r.asset_id);
    assert.equal(r.approved_for_runtime,'false');
    if(r.classification_A_B_C_D_or_NOT_CHECKED==='C'){
      assert.equal(ME.place({},r.asset_id,20,20).reason,'quarantined');
      assert.ok(!ME.availableCatalog().some(c=>c.kind===r.asset_id));
    }
  }
});
test('V3 quarantine preserves existing props, compatibility and undo; no cloning C assets',()=>{
  const m={id:'review_v3_fixture',w:20,h:20,tiles:Array.from({length:20},()=>Array(20).fill(0)),npcs:[],portals:[],scenery:[{kind:'tl_den_da',prop:true,x:3,y:3,fp:0}],spawn:{x:10,y:10}};
  ME.reset({storage:null});G.Map.current=m;ME.apply(m);
  const e=m.scenery.find(o=>o.kind==='tl_den_da');assert.ok(e);assert.equal(ME.copy(m,e.eid,{shape:'ngang',n:2}).reason,'quarantined');
  ME.del(m,e.eid);assert.ok(!m.scenery.some(o=>o.kind==='tl_den_da'));ME.undo(m);assert.ok(m.scenery.some(o=>o.kind==='tl_den_da'));
});
