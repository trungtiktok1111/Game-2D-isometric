// Các thôn phải khác nhau rõ: mỗi thôn mới có kiểu quy hoạch riêng, loại nhà chủ đạo riêng, và bộ công trình ít trùng với mọi thôn khác.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const V = require('./village-check');
const G = loadGame(), Maps = G.Data.Maps, ALL = ['lang_hoa_binh', 'lang_ngu_ben', 'lang_truc_lam', 'lang_tuyet_linh', 'lang_oc_dao'], NEW = ALL.slice(2);
const kinds = id => V.buildingKinds(G, Maps[id]), top = id => Object.entries(kinds(id)).sort((a, b) => b[1] - a[1])[0][0];
const jac = (a, b) => { const A = new Set(Object.keys(kinds(a))), B = new Set(Object.keys(kinds(b))); let i = 0; for (const k of A) if (B.has(k)) i++; return i / (A.size + B.size - i); };
test('each new village has its own layout kind', () => { const l = NEW.map(id => Maps[id].layout); assert.ok(l.every(Boolean), l.join()); assert.strictEqual(new Set(l).size, NEW.length); });
test('each new village has its own dominant house, not the dominant house of any other village', () => { for (const id of NEW) for (const o of ALL) if (o !== id) assert.notStrictEqual(top(id), top(o), id + ' and ' + o + ' both built mostly of ' + top(id)); });
test('each new village shares at most half of its building kinds with any other village', () => { for (const id of NEW) for (const o of ALL) if (o !== id) assert.ok(jac(id, o) < 0.5, id + ' ~ ' + o + ' ' + jac(id, o).toFixed(2)); });
test('the three new villages have different silhouettes: no two land masks overlap by more than 60%', () => {
  const land = id => { const m = Maps[id], s = new Set(); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.ground[y][x] !== 5) s.add(y * 1000 + x); return s; };
  const L = NEW.map(land); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { let n = 0; for (const k of L[i]) if (L[j].has(k)) n++; const iou = n / (L[i].size + L[j].size - n); assert.ok(iou < 0.6, NEW[i] + ' ~ ' + NEW[j] + ' ' + iou.toFixed(2)); }
});
