// Lưu tài khoản + nhân vật. Hai bản cài: trong bộ nhớ (test) và tệp JSON (ghi nguyên tử: ghi tệp tạm rồi đổi tên).
const fs = require('fs'), path = require('path');
const blank = () => ({ v: 1, nextId: 1, accounts: {}, chars: {} });
function createMemoryStore(initial) { const db = initial || blank(); return { db, dirty() {}, flush() {}, close() {} }; }
function createFileStore(file, opts = {}) {
  let db = blank(), timer = null, pending = false;
  try { const raw = JSON.parse(fs.readFileSync(file, 'utf8')); if (raw && raw.v === 1 && raw.accounts && raw.chars) db = raw; } catch (e) { /* tệp chưa có: bắt đầu trống */ }
  const write = () => { pending = false; fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, file); };
  return {
    db,
    dirty() { if (pending) return; pending = true; timer = setTimeout(() => { try { write(); } catch (e) { if (opts.log) opts.log('lỗi ghi db: ' + e.message); } }, opts.delay == null ? 500 : opts.delay); if (timer.unref) timer.unref(); },
    flush() { if (timer) clearTimeout(timer); if (pending) write(); },
    close() { this.flush(); },
  };
}
module.exports = { createMemoryStore, createFileStore };
