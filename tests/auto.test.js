const { test, assert } = require('./harness');
const { execFileSync } = require('child_process');
const path = require('path');
// Các kịch bản Tự Động Hành Trình chạy trong tiến trình riêng (mỗi thế giới mô phỏng nạp lại toàn bộ module); mỗi kịch bản thành một test ở đây.
let results = [];
try { results = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'sim', 'auto.cases.js')], { encoding: 'utf8', timeout: 280000, maxBuffer: 1 << 24 }).trim().split('\n').pop()); }
catch (e) { test('auto: scenarios run', () => { throw new Error('scenario runner crashed: ' + String(e.stderr || e.message).split('\n').slice(0, 4).join(' | ')); }); }
for (const r of results) test(r.name, () => { assert.ok(r.ok, r.msg); });
