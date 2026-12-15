// Mọi file JS của trò chơi (kể cả giao diện mà các test khác không nạp) phải đúng cú pháp: một lỗi gõ ở panels.js làm cả game không chạy.
const { test, assert } = require('./harness');
const fs = require('fs'), path = require('path'), vm = require('vm');
test('every js file under js/ parses', () => {
  const root = path.join(__dirname, '..', 'js'), bad = [];
  const walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js')) { try { new vm.Script(fs.readFileSync(p, 'utf8'), { filename: p }); } catch (e) { bad.push(path.relative(root, p) + ': ' + e.message); } } } };
  walk(root); assert.deepEqual(bad, []);
});
