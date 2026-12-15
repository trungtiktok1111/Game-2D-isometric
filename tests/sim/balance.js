// Đo cân bằng chiến đấu bằng chính mã của game: một người chơi "điển hình" cấp L (trang bị chậm 5 cấp, cộng điểm theo phái, học kỹ năng phái) đánh liên tiếp quái cùng cấp.
// Trả về: giây/ con, % máu mất/ con, thuốc dùng/ con, số lần chết. Dùng cho tests/balance.test.js và tools/balance-report.js.
const { loadGame } = require('../load');
const SLOTS = [['weapon', 'weapon'], ['helmet', 'helmet'], ['armor', 'armor'], ['boots', 'boots'], ['necklace', 'necklace'], ['ring1', 'ring'], ['ring2', 'ring']];
function makePlayer(G, level, o) {
  o = Object.assign({ sect: 'vodang', gearLag: 5, wear: true }, o || {});
  const D = G.Data, p = new G.Entities.Player({ tile: { x: 10, y: 20 }, level });
  p.sect = o.sect; p.potential = 5 * level; p.skillPoints = level; G.Stats.suggest(p);
  const items = Object.values(D.Items), cap = Math.max(1, level - o.gearLag);
  // lộ tuyến: theo vũ khí ép (o.weapon) hoặc o.route, mặc định lộ tuyến đầu của phái; vũ khí mặc là loại của lộ tuyến đó
  const routes = (D.Sects[p.sect] && D.Sects[p.sect].routes) || [], route = routes.find(r => o.weapon ? r.weapon === D.Items[o.weapon].wtype : r.id === o.route) || routes[0];
  for (const [slot, type] of SLOTS) { const c = items.filter(i => i.type === type && (i.reqLevel || 1) <= cap && !i.set && (type !== 'weapon' || !route || i.wtype === route.weapon)).sort((a, b) => (b.reqLevel || 1) - (a.reqLevel || 1))[0]; if (c) p.equipment[slot] = { id: c.id, dur: c.durability }; }
  if (o.weapon) p.equipment.weapon = { id: o.weapon, dur: D.Items[o.weapon].durability };
  if (o.weaponDur != null && p.equipment.weapon) p.equipment.weapon.dur = o.weaponDur;   // vũ khí hỏng (dur 0)   // thử người chơi cầm vũ khí kém
  // học kỹ năng của phái: lần lượt các kỹ năng đủ cấp, dồn điểm vào kỹ năng tấn công mạnh nhất còn lại
  const sk = Object.values(D.Skills).filter(s => s.sect === p.sect && (!route || s.route === route.id || s.route === 'ht')).sort((a, b) => a.tier - b.tier);
  for (const s of sk) if (p.level >= Math.max(1, s.tier)) G.Skills.learn(p, s.id);
  for (let i = 0; i < 400 && p.skillPoints > 0; i++) { const best = sk.filter(s => G.Skills.canLearn(p, s.id).ok).sort((a, b) => b.dmgMult - a.dmgMult)[0]; if (!best || !G.Skills.learn(p, best.id)) break; }
  { const mine = Object.keys(p.learnedSkills).map(k => D.Skills[k]).filter(s => s && s.sect), atk = mine.filter(s => s.weapon !== 'chung').sort((a, b) => b.tier - a.tier), buf = mine.filter(s => s.weapon === 'chung').sort((a, b) => b.tier - a.tier);
    const bar = atk.slice(0, 5).concat(buf.slice(0, 2)).map(s => s.id); for (const k of ['quyen_0', 'dao_0', 'con_0', 'chung_0']) if (bar.length < 9) bar.push(k); p.skillBar = bar.concat(Array(9).fill(null)).slice(0, 9); }   // người chơi đặt chiêu mạnh nhất lên thanh kỹ năng
  if (o.ranks) { Object.assign(p.learnedSkills, o.ranks); p.skillBar = Object.keys(o.ranks).slice(0, 9); }   // ép bậc kỹ năng (thử người chơi cộng kỹ năng dở)
  p.hp = p.maxHp(); p.mp = p.maxMp(); return p;
}
// đánh `kills` con quái cấp `mlevel` (mặc định bằng cấp người chơi); pack = số con xúm lại cùng lúc
function duel(level, o) {
  o = Object.assign({ kills: 30, pack: 1, useSkills: true, mlevel: level, dt: 0.1, potions: 99, def: null, seed: 7, maxTime: 3600, warm: 0, warmKills: 8 }, o || {});
  const G = loadGame(), D = G.Data, U = G.Util, C = G.Combat, E = G.Entities; U.seed(o.seed);
  G.Map.load('huongthuy'); G.Skills.reset();
  const p = makePlayer(G, level, o), proto = o.def || Object.values(D.Monsters).filter(m => m.field).sort((a, b) => Math.abs(a.level - o.mlevel) - Math.abs(b.level - o.mlevel))[0];
  const def = Object.assign({}, proto, { level: o.mlevel }), ctx = { player: p, monsters: [], drops: [] };
  p.wallet.luong = 0; if (G.Inventory.add) G.Inventory.add(p, 'hp_potion', Math.min(99, o.potions));
  const saved = Object.assign({}, C.state);
  Object.assign(C.state, { auto: true, autoLoot: false, waypoints: [], wpIndex: 0, target: null, deadWait: 0, randomTarget: false, range: 500, useSkills: o.useSkills, autoBuff: true, hpPct: 0.5 });
  const spots = [[11, 20], [9, 20], [10, 21], [10, 19], [11, 21]];
  const spawn = () => { while (ctx.monsters.length < o.pack) { const s = spots[ctx.monsters.length % spots.length], m = new E.Monster(def, s[0], s[1]); m.state = 'idle'; ctx.monsters.push(m); } };
  const out = { level, mlevel: o.mlevel, kills: 0, time: 0, hpLost: 0, deaths: 0, potions: 0, exp: 0, luong: 0, drops: {}, hp: p.maxHp(), dmgHit: 0, player: p, def };
  let hp0 = p.hp; const pot0 = G.Inventory.count(p, 'hp_potion');
  const onKill = () => { out.kills++; if (out.kills === o.warmKills && !mark) mark = { t: out.time, hpLost: out.hpLost, pots: G.Inventory.count(p, 'hp_potion') }; }, onDie = () => { out.deaths++; }, onDmg = e => { if (e.target === p) out.hpLost += e.amount; else if (e.hit !== false) out.dealt += e.amount || 0; };
  G.Events.on('monsterKilled', onKill); G.Events.on('playerDied', onDie); out.dealt = 0; G.Events.on('damage', onDmg);
  let warmAt = null, mark = null; spawn();
  while (out.kills < o.kills + o.warmKills && out.time < o.maxTime && out.deaths < 3) {
    C.tick(o.dt, ctx); C.updateMonsters(o.dt, ctx); G.Skills.tick(o.dt, p); p.regen(o.dt); p.step(o.dt); out.time += o.dt; if (!warmAt && out.time >= o.warm) warmAt = { t: out.time, dealt: out.dealt };
    ctx.monsters = ctx.monsters.filter(m => m.state !== 'dead'); for (const m of ctx.monsters) { m.tile = { x: m.spawn.x, y: m.spawn.y }; m.pos = { x: m.spawn.x, y: m.spawn.y }; m.provoked = true; } spawn();
    if (p.hp <= 0) break;
  }
  G.Events.off('monsterKilled', onKill); G.Events.off('playerDied', onDie); G.Events.off('damage', onDmg); Object.assign(C.state, saved, { target: null }); G.Skills.reset(); U.unseed && U.unseed();
  out.potions = pot0 - G.Inventory.count(p, 'hp_potion'); const k0 = mark ? o.warmKills : 0, m0 = mark || { t: 0, hpLost: 0, pots: pot0 }, kk = Math.max(1, out.kills - k0); out.secPerKill = (out.time - m0.t) / kk; out.hpLostPct = (out.hpLost - m0.hpLost) / kk / p.maxHp(); out.potPerKill = (m0.pots - G.Inventory.count(p, 'hp_potion')) / kk; out.maxHp = p.maxHp(); out.expPerKill = def.exp; out.dps = out.dealt / Math.max(1, out.time); out.dpsLate = warmAt && out.time > warmAt.t ? (out.dealt - warmAt.dealt) / (out.time - warmAt.t) : out.dps; out.G = G;
  return out;
}
module.exports = { duel, makePlayer };
