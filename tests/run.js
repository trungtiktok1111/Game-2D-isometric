const fs = require('fs');
const path = require('path');
const h = require('./harness');
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort()) require(path.join(__dirname, f));
let pass = 0, fail = 0;
for (const t of h.tests) {
  try { t.fn(); pass++; }
  catch (e) { fail++; console.log('FAIL', t.name, '\n   ', e.message.split('\n')[0]); }
}
console.log(`${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
