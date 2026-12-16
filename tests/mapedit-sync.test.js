// Chỉnh sửa bản đồ: chỉnh cỡ vật (25%–400%), nhập file chỉnh sửa, đưa chỉnh sửa vào game cho mọi người (ghi thẳng lên GitHub).
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const ME = G.MapEdit, Map = G.Map;
const crypto = require('crypto');
function mk(id = 'smap') {
  const w = 40, h = 40, tiles = Array.from({ length: h }, () => Array(w).fill(0));
  const m = { id, w, h, tiles, npcs: [], portals: [], scenery: [] }; Map.current = m; return m;
}
const fresh = () => ME.reset({ storage: null });
const HOUSE = 'm20_nha_tho_gom';

test('chỉnh cỡ: vật to lên thì mặt đế (ô chặn đường) to theo, nhỏ lại thì nhả ô; hoàn tác được', () => {
  fresh(); const m = mk(); ME.apply(m); const id = ME.place(m, HOUSE, 10, 10).id, o0 = ME.get(m, id), n0 = ME.cells(o0).length, fp0 = o0.fp;
  assert.equal(ME.scale(m, id, 2).ok, true); const o = ME.get(m, id);
  assert.equal(o.s, 2); assert.equal(o.fp, Math.max(1, Math.round(fp0 * 2))); assert.ok(ME.cells(o).length > n0 * 2, 'mặt đế rộng ra');
  for (const [x, y] of ME.cells(o)) assert.equal(Map.isWalkable(x, y), false);
  ME.undo(m); assert.equal(ME.get(m, id).s || 1, 1); assert.equal(ME.cells(ME.get(m, id)).length, n0);
});
test('chỉnh cỡ: giới hạn 25%–400%, kéo thanh nhiều lần một vật chỉ là một bước hoàn tác, không cho to đè lên vật khác', () => {
  fresh(); const m = mk(); ME.apply(m); const id = ME.place(m, HOUSE, 10, 10).id, n = ME.ops(m.id).length;
  ME.scale(m, id, 1.2); ME.scale(m, id, 1.5); ME.scale(m, id, 9); assert.equal(ME.ops(m.id).length, n + 1); assert.equal(ME.get(m, id).s, 4);
  ME.scale(m, id, 0.01); assert.equal(ME.get(m, id).s, 0.25);
  ME.scale(m, id, 1); const o = ME.get(m, id), far = ME.cells(o).reduce((a, c) => Math.max(a, c[0]), 0);
  assert.ok(ME.place(m, HOUSE, far + 2, 10).ok); assert.equal(ME.scale(m, id, 4).ok, false, 'to ra sẽ đè lên nhà bên cạnh');
});
test('chỉnh cỡ: vật cầm từ kho đặt theo cỡ đã chọn; sao chép giữ cỡ', () => {
  fresh(); const m = mk(); ME.apply(m); const r = ME.place(m, HOUSE, 15, 15, { s: 1.5 }); assert.ok(r.ok);
  const o = ME.get(m, r.id); assert.equal(o.s, 1.5);
  const c = ME.copy(m, r.id, { shape: 'ngang', n: 1, gap: 2 }); assert.equal(c.placed, 1);
  assert.ok(m.scenery.filter(x => x.kind === HOUSE).every(x => x.s === 1.5));
});
test('nhập file chỉnh sửa: áp ngay, bỏ qua bản cũ hơn bản trong game, báo lỗi file hỏng', () => {
  fresh(); const m = mk('imap'); ME.apply(m); const id = ME.place(m, HOUSE, 5, 5).id; const txt = ME.exportJSON();
  fresh(); let m2 = mk('imap'); ME.apply(m2); assert.equal(m2.scenery.length, 0);
  const r = ME.importJSON(txt); assert.equal(r.ok, true); assert.deepEqual(r.maps, ['imap']);
  m2 = mk('imap'); ME.apply(m2); assert.ok(ME.get(m2, id), 'vật trong file đã hiện');
  assert.equal(ME.importJSON('không phải json').ok, false); assert.equal(ME.importJSON('{"imap": 5}').ok, false);
  fresh(); G.Data.MapEdits.imap = JSON.parse(txt).imap.concat([{ t: 'del', id }]);
  const r2 = ME.importJSON(txt); assert.deepEqual(r2.maps, []); assert.deepEqual(r2.old, ['imap'], 'bản trong game mới hơn');
  delete G.Data.MapEdits.imap;
});
test('md5 trong trình duyệt khớp dấu phiên bản của tools/stamp.js', () => {
  for (const s of ['', 'abc', 'Sơn Hà Đế Đô ✓', 'x'.repeat(1000)]) assert.equal(ME.md5(new TextEncoder().encode(s)), crypto.createHash('md5').update(s).digest('hex'));
});
// GitHub giả: lưu cây file trong bộ nhớ, trả lời đúng các API git mà nút "Đưa vào game" gọi
function fakeGitHub(files, opt = {}) {
  let head = 'c1', commits = { c1: { tree: 't1' } }, trees = { t1: Object.assign({}, files) }, blobs = {}, n = 0; const calls = [];
  const json = (status, body) => Promise.resolve({ ok: status < 300, status, json: () => Promise.resolve(body) });
  const fetch = (url, init = {}) => {
    const u = new URL(url), p = u.pathname.replace('/repos/chu/game/', ''), body = init.body ? JSON.parse(init.body) : null; calls.push([init.method || 'GET', p, init.headers && init.headers.Authorization]);
    if (opt.status) return json(opt.status, { message: 'x' });
    if (p === 'git/ref/heads/main') return json(200, { object: { sha: head } });
    if (p.startsWith('git/commits/')) return json(200, { tree: { sha: commits[p.split('/')[2]].tree } });
    if (p === 'contents/index.html') { const t = trees[commits[head].tree]; return json(200, { content: Buffer.from(t['index.html']).toString('base64'), encoding: 'base64' }); }
    if (p === 'git/blobs') { const k = 'b' + (++n); blobs[k] = Buffer.from(body.content, 'base64').toString('utf8'); return json(201, { sha: k }); }
    if (p === 'git/trees') { const t = Object.assign({}, trees[body.base_tree]); for (const e of body.tree) t[e.path] = blobs[e.sha]; const k = 't' + (++n); trees[k] = t; return json(201, { sha: k }); }
    if (p === 'git/commits') { const k = 'c' + (++n); commits[k] = { tree: body.tree, parents: body.parents, message: body.message }; return json(201, { sha: k }); }
    if (p === 'git/refs/heads/main') { if (body.sha && commits[body.sha].parents[0] === head) { head = body.sha; return json(200, {}); } return json(422, { message: 'not fast forward' }); }
    return json(404, { message: 'no' });
  };
  return { fetch, calls, files: () => trees[commits[head].tree], head: () => head };
}
test('đưa vào game: một commit ghi js/data/map-edits.js và cập nhật dấu phiên bản trong index.html', async () => {
  fresh(); const m = mk('pmap'); ME.apply(m); ME.place(m, HOUSE, 5, 5);
  const html = '<script src="js/data/map-edits.js?v=00000000"></script><script src="js/core.js?v=11111111"></script>';
  const gh = fakeGitHub({ 'index.html': html, 'js/data/map-edits.js': 'cũ' });
  const r = await ME.publish({ token: 'tk', repo: 'chu/game', branch: 'main', fetch: gh.fetch }); assert.equal(r.ok, true, r.error);
  const f = gh.files(), js = f['js/data/map-edits.js'];
  assert.ok(js.includes('globalThis.Game.Data.MapEdits = ') && js.includes('"pmap"'));
  const h = crypto.createHash('md5').update(js).digest('hex').slice(0, 8); assert.ok(f['index.html'].includes(`map-edits.js?v=${h}"`)); assert.ok(f['index.html'].includes('core.js?v=11111111'));
  assert.ok(gh.calls.every(c => c[2] === 'Bearer tk')); assert.equal(gh.calls.filter(c => c[0] === 'PATCH').length, 1);
  assert.deepEqual(G.Data.MapEdits.pmap, ME.ops('pmap'), 'game đang chạy cũng coi phần này là đã đưa vào game');
  // file JS ghi lên nạp lại được: đúng nội dung chỉnh sửa
  const g = { Game: { Data: {} } }; new Function('globalThis', js)(g); assert.deepEqual(g.Game.Data.MapEdits.pmap, ME.ops('pmap'));
  delete G.Data.MapEdits.pmap;
});
test('đưa vào game: báo rõ khi mã sai / không có quyền, không đụng tới chỉnh sửa trong trình duyệt', async () => {
  fresh(); const m = mk('qmap'); ME.apply(m); ME.place(m, HOUSE, 5, 5); const before = ME.exportJSON();
  for (const [st, word] of [[401, 'Mã'], [403, 'quyền'], [404, 'quyền']]) {
    const r = await ME.publish({ token: 'x', repo: 'chu/game', branch: 'main', fetch: fakeGitHub({}, { status: st }).fetch });
    assert.equal(r.ok, false); assert.ok(r.error.includes(word), r.error);
  }
  assert.equal(ME.exportJSON(), before); assert.equal((await ME.publish({ token: '', repo: 'chu/game', fetch: () => null })).ok, false);
});
