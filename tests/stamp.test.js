// Mọi js/css nội bộ trong index.html phải có ?v=<hash nội dung> đúng, để trình duyệt (GitHub Pages cache ~10 phút) luôn tải bản mới.
const { test, assert } = require('./harness');
const fs = require('fs'), path = require('path'), { stampHtml, hashOf } = require('../tools/stamp.js');
const root = path.resolve(__dirname, '..');
test('index.html: every local script/stylesheet carries the current content hash (run: node tools/stamp.js)', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), out = stampHtml(html, f => fs.readFileSync(path.join(root, f)));
  assert.ok(html === out, 'stale ?v= stamps in index.html: run `node tools/stamp.js`');
});
test('stamp: rewrites ?v= for changed content, leaves external urls alone', () => {
  const read = f => Buffer.from('content of ' + f), h = hashOf(read('js/a.js'));
  assert.ok(stampHtml('<script src="js/a.js"></script>', read) === `<script src="js/a.js?v=${h}"></script>`, 'adds stamp');
  assert.ok(stampHtml('<script src="js/a.js?v=old"></script>', read) === `<script src="js/a.js?v=${h}"></script>`, 'replaces old stamp');
  assert.ok(stampHtml('<script src="https://x.y/z.js"></script>', read) === '<script src="https://x.y/z.js"></script>', 'external untouched');
  assert.ok(stampHtml('<link rel="stylesheet" href="css/ui.css">', read).includes('css/ui.css?v='), 'stylesheets too');
});
