const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const S = G.Save, E = G.Entities;
const mem = () => { const s = {}; return { setItem: (k, v) => { s[k] = String(v); }, getItem: k => (k in s ? s[k] : null), removeItem: k => { delete s[k]; }, raw: s }; };

test("save: current version is 4 and serialize stamps it", () => { assert.equal(S.VERSION, 4); assert.equal(JSON.parse(S.serialize(new E.Player())).v, S.VERSION); });
test('save: a v1 file from before the new systems still loads, gaining safe defaults', () => {
  const st = mem(), old = JSON.parse(S.serialize(new E.Player({ level: 12, name: 'Cũ' }))); old.v = 1; for (const k of ['look', 'created', 'dungeon', 'pet', 'stats', 'ach', 'sect', 'quests']) delete old[k];
  st.setItem(S.KEY, JSON.stringify(old)); const p = S.load(st); assert.ok(p); assert.equal(p.level, 12); assert.equal(p.name, 'Cũ'); assert.ok(G.Create.validateLook(p.look)); assert.equal(p.pet, null); assert.deepEqual(p.ach, {}); assert.equal(p.stats.kills, 0); assert.equal(p.dungeon.entries, 0);
});
test('save: unknown future versions and non-objects are rejected, not guessed at', () => {
  const st = mem(), f = JSON.parse(S.serialize(new E.Player())); f.v = 99; st.setItem(S.KEY, JSON.stringify(f)); assert.equal(S.load(st), null);
  for (const raw of ['null', '[]', '"x"', '5', '{}', '{"v":"2"}']) { st.setItem(S.KEY, raw); assert.equal(S.load(st), null, raw); }
});
test('save: migrate is a pure step chain: v1 object walks up to the current version', () => {
  const o = S.migrate({ v: 1, level: 3 }); assert.equal(o.v, S.VERSION); assert.equal(S.migrate({ v: 2, level: 3 }).v, S.VERSION); assert.equal(S.migrate({ v: 3, level: 3 }).v, S.VERSION); assert.equal(S.migrate({ v: S.VERSION, level: 3 }).v, S.VERSION); assert.equal(S.migrate({ v: 7 }), null); assert.equal(S.migrate(null), null);
});
test('save: export string round-trips through import, and bad strings are refused', () => {
  const p = new E.Player({ level: 21, name: 'Xuất Nhập' }); p.wallet.luong = 777; const s = S.exportString(p); assert.equal(typeof s, 'string'); assert.ok(!/[\s]/.test(s));
  const q = S.importString(s); assert.ok(q); assert.equal(q.level, 21); assert.equal(q.wallet.luong, 777); assert.equal(q.name, 'Xuất Nhập');
  for (const bad of ['', 'abc', '%%%', S.exportString(p).slice(0, 30), null, 12]) assert.equal(S.importString(bad), null);
  assert.equal(S.importString('  ' + s + '\n').level, 21, 'whitespace from copy/paste tolerated');
});
test('save: applyImport writes the imported player to storage so load returns it', () => {
  const st = mem(), p = new E.Player({ level: 33, name: 'Nhập Vào' }); assert.equal(S.applyImport(S.exportString(p), st), true); assert.equal(S.load(st).level, 33); assert.equal(S.applyImport('garbage', st), false); assert.equal(S.load(st).level, 33, 'bad import leaves the old save');
});
