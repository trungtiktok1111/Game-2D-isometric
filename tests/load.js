const path = require('path');
const ORDER = ['core','data/items','data/sprites','data/skills','art-icons','data/sects','data/skillfx','data/field-monsters','data/balance','data/monsters','data/maps','data/props','data/places','data/fields','data/world','data/wild','data/thanh-thach-plan','data/thanh-thach','data/lam-giang','data/village-kit','data/thanh-khe','data/thanh-van','data/lac-nhat','data/atlas','data/quests','map','entities','move','stats','combat','status','skills','sects','inventory','forge','pets','achievements','rank','input','create','dungeon','economy','quests','daily','save','chat','guild','dialogue','bossfight','pvp','auto','nav','charinfo','forge','party','chest','travel','net','online','anim','sprites','creature-art','animal-sprites','spriteequip','figure','render','fx','audio'];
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
