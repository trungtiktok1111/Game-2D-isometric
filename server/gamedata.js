// Nạp phần dùng chung của game (dữ liệu bản đồ, tìm đường, luật tên/diện mạo) vào một ngữ cảnh vm riêng,
// để máy chủ và client dùng CÙNG MỘT luật (cùng một bản đồ, cùng một cách kiểm tra tên) mà không đụng biến toàn cục của tiến trình.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ORDER = ['core', 'data/sprites', 'data/skills', 'data/sects', 'data/maps', 'data/props', 'data/kit-props', 'data/places', 'data/fields', 'data/world', 'data/wild', 'data/village-kit', 'data/thanh-khe', 'data/thanh-van', 'data/lac-nhat', 'data/thanh-thach', 'data/lam-giang', 'data/city-kit', 'data/beast-plans', 'data/beast-city', 'data/huyen-vu', 'data/chu-tuoc', 'data/phuong-hoang', 'data/bach-ho', 'data/thanh-long', 'map', 'create'];
function load() {
  const ctx = vm.createContext({ console, Math, JSON, Date, Object, Array, Number, String, Set, Map, Promise, setTimeout, clearTimeout });
  ctx.globalThis = ctx; // các tệp dùng globalThis.Game
  for (const m of ORDER) { const f = path.join(ROOT, 'js', m + '.js'); vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }); }
  return ctx.Game;
}
module.exports = { load };
