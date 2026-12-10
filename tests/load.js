const path = require('path');
const ORDER = ['core','data/items','data/sprites','data/skills','data/sects','data/monsters','data/maps','data/props','data/places','data/world','data/quests','map','entities','combat','skills','sects','inventory','forge','pets','achievements','rank','input','create','dungeon','economy','quests','save','chat','guild','dialogue','bossfight','pvp','auto','nav','charinfo','forge','party','chest','travel','net','online','anim','sprites','spriteequip','figure','render','fx','audio'];
function loadGame(upTo) {
  const fs = require('fs');
  for (const m of ORDER) {
    const p = path.join(__dirname, '..', 'js', m + '.js');
    if (fs.existsSync(p)) require(p);
    if (m === upTo) break;
  }
  return globalThis.Game;
}
module.exports = { loadGame };
