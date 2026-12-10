// Đóng dấu phiên bản (?v=<hash nội dung>) cho mọi js/css nội bộ trong index.html, để trình duyệt/GitHub Pages không giữ file cũ.
// Chạy: node tools/stamp.js   (nên chạy trước mỗi lần commit; tests/stamp.test.js sẽ báo nếu quên)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const hashOf = buf => crypto.createHash('md5').update(buf).digest('hex').slice(0, 8);
function stampHtml(html, read) {
  return html.replace(/(<script[^>]*\ssrc="|<link[^>]*\shref=")([^"?#:]+\.(?:js|css))(?:\?v=[^"]*)?"/g, (m, pre, file) => `${pre}${file}?v=${hashOf(read(file))}"`);
}
module.exports = { stampHtml, hashOf };
if (require.main === module) {
  const root = path.resolve(__dirname, '..'), p = path.join(root, 'index.html'), html = fs.readFileSync(p, 'utf8'), out = stampHtml(html, f => fs.readFileSync(path.join(root, f)));
  if (out !== html) { fs.writeFileSync(p, out); console.log('index.html: đã cập nhật dấu phiên bản'); } else console.log('index.html: dấu phiên bản đã đúng');
}
