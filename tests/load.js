const path = require('path');
const ORDER = ['core','data/items','data/sprites','data/skills','art-icons','data/sects','data/skillfx','data/field-monsters','data/balance','data/monsters','data/maps','data/props','data/prop-feet','data/kit-props','data/places','data/fields','data/world','data/wild','data/village-kit','data/thanh-khe','data/thanh-van','data/lac-nhat','data/thanh-thach','data/lam-giang','data/city-kit','data/beast-plans','data/beast-city','data/huyen-vu','data/chu-tuoc','data/phuong-hoang','data/bach-ho','data/thanh-long','data/atlas','data/quests','map','data/map-edits','data/collision-repairs','data/asset-review-v3','mapedit','asset-quarantine-v3','entities','move','stats','combat','status','skills','sects','inventory','nguhanh','forge','pets','achievements','rank','input','create','dungeon','economy','quests','daily','save','chat','guild','dialogue','bossfight','mobtier','pvp','auto','nav','charinfo','forge','party','chest','travel','net','online','anim','sprites','creature-art','animal-sprites','figure','render','fx','audio'];
function loadGame(upTo) {
  if (typeof globalThis.Image === 'undefined') globalThis.Image = class { set src(v) { this._src = v; } get src() { return this._src; } }; // render.js tạo ảnh lúc nạp
  const fs = require('fs');
  for (const m of ORDER) {
    const p = path.join(__dirname, '..', 'js', m + '.js');
    if (fs.existsSync(p)) require(p);
    if (m === upTo) break;
  }
  return globalThis.Game;
}
module.exports = { loadGame };
