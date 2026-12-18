// Nạp phần dùng chung của game (dữ liệu bản đồ, tìm đường, luật tên/diện mạo) vào một ngữ cảnh vm riêng,
// để máy chủ và client dùng CÙNG MỘT luật (cùng một bản đồ, cùng một cách kiểm tra tên) mà không đụng biến toàn cục của tiến trình.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ORDER = ['core', 'data/sprites', 'data/skills', 'data/sects', 'data/maps', 'data/props', 'data/prop-feet', 'data/kit-props', 'data/places', 'data/fields', 'data/world', 'data/wild', 'data/village-kit', 'data/thanh-khe', 'data/thanh-van', 'data/lac-nhat', 'data/thanh-thach', 'data/lam-giang', 'data/city-kit', 'data/beast-plans', 'data/beast-city', 'data/huyen-vu', 'data/chu-tuoc', 'data/phuong-hoang', 'data/bach-ho', 'data/thanh-long', 'map', 'data/map-edits', 'environment', 'data/collision-repairs', 'mapedit', 'create'];
function load() {
  const ctx = vm.createContext({ console, Math, JSON, Date, Object, Array, Number, String, Set, Map, Promise, setTimeout, clearTimeout, Image: class Image {} });
  ctx.globalThis = ctx; // các tệp dùng globalThis.Game
  for (const m of ORDER) { const f = path.join(ROOT, 'js', m + '.js'); vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }); }
  // ô đi lại như ở client: vật chặn đúng mặt đế theo hình (không phải ô vuông cũ), kèm chỉnh sửa bản đồ đã duyệt (js/data/map-edits.js)
  const G = ctx.Game; for (const id of Object.keys(G.Data.Maps)) { const m = G.Data.Maps[id]; if (m) G.Map.load(id); }
  G.Map.current=null; return G;
}
// đi được không: lớp chỉnh sửa / mặt đế (edWalk: 0 chặn, 1 đi được, 2 theo nền gốc) trước, rồi nền gốc
function walkable(G, mapId, x, y) {
  const m = G.Data.Maps[mapId]; if (!m || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
  const v = m.edWalk ? m.edWalk[y * m.w + x] : 2; return v === 2 ? m.tiles[y][x] !== 3 : v === 1;
}
function positionFree(G,mapId,x,y){return G.Map.positionFreeOnMap(G.Data.Maps[mapId],{x,y});}
function nearestFree(G,mapId,x,y){if(positionFree(G,mapId,x,y))return{x,y};for(let r=1;r<=16;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if((Math.abs(i)===r||Math.abs(j)===r)&&positionFree(G,mapId,Math.round(x)+i,Math.round(y)+j))return{x:Math.round(x)+i,y:Math.round(y)+j};return null;}
module.exports = { load, walkable, positionFree, nearestFree };
