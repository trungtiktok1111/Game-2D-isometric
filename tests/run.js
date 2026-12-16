const fs = require('fs');
const path = require('path');
const h = require('./harness');
const only = process.argv.slice(2);   // `node tests/run.js balance` chỉ chạy các tệp có tên chứa 'balance'
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && (!only.length || only.some(o => f.includes(o)))).sort()) require(path.join(__dirname, f));
let pass = 0, fail = 0;
(async () => {
  for (const t of h.tests) {
    try { const r = t.fn(); if (r && typeof r.then === 'function') await r; pass++; }   // bài kiểm thử bất đồng bộ (async) được chờ xong
    catch (e) { fail++; console.log('FAIL', t.name, '\n   ', e.message.split('\n')[0]); }
  }
  console.log(`${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})();
