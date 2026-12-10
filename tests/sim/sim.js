// Mô phỏng một người chơi "biết chơi" đi hết hành trình (không giao diện) để đo nhịp lên cấp, độ chết, nhiệm vụ, trang bị.
// Dùng đúng các module của game; chỉ thay vòng lặp chính (js/main.js) bằng một vòng lặp tối giản. "Bộ não" là G.Auto (Tự Động Hành Trình) — đúng cái người chơi bật trong game.
const { loadGame } = require('../load');

function createSim(opts) {
  opts = Object.assign({ seed: 1, dt: 0.2, sect: 'vodang', skipDungeon: false, verbose: false }, opts || {});
  const G = loadGame(), U = G.Util, D = G.Data, C = G.Combat, I = G.Inventory;
  U.seed(opts.seed);
  // thế giới tối giản giống main.js
  const S = { player: null, monsters: [], drops: [], bots: [], npcs: [], mapId: 'duongchau' };
  G.Main = { state: S };
  const walkableNear = (x, y) => { for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (G.Map.isWalkable(x + dx, y + dy)) return { x: x + dx, y: y + dy }; return { x, y }; };
  const spawnMonsters = md => { const out = []; for (const sp of md.monsterSpawns || []) { const def = D.Monsters[sp.monster]; for (let i = 0; i < sp.count; i++) { const t = walkableNear(sp.x + U.randInt(-4, 4), sp.y + U.randInt(-4, 4)); out.push(new G.Entities.Monster(def, t.x, t.y)); } } return out; };
  const loadMap = (id, tile) => {
    const md = D.Maps[id], p = S.player; G.Map.load(id); S.mapId = id; p.mapId = id; p.teleport(tile || md.spawn); p.path = [];
    S.drops = []; S.monsters = spawnMonsters(md); S.bots = md.dungeon ? [] : G.Guild.spawnBots(22, id); G.Boss.spawn(id, true); if (G.Boss.entity && G.Boss.entity.mapId === id) S.monsters.push(G.Boss.entity);
    Object.assign(C.state, { target: null, wpIndex: 0, waypoints: [], deadWait: 0 }); C.ctx = S; G.Events.emit('mapEntered', { map: id });
  };
  S.changeMap = id => loadMap(id);
  G.Map.load('duongchau');
  const p = S.player = G.Create.make({ name: 'BotKiem', look: G.Create.defaults() });
  const stat = { time: 0, kills: 0, deaths: 0, potions: 0, levelAt: {}, questAt: {}, travel: 0, errands: 0, dungeons: 0, dungeonFails: 0, bossKills: {}, stuck: [], gearAt: {}, notes: [], dmgTaken: 0, byMap: {} };
  G.Events.on('monsterKilled', e => { stat.kills++; const m = S.mapId; stat.byMap[m] = (stat.byMap[m] || 0) + 1; });
  G.Events.on('playerDied', () => { stat.deaths++; const near = (stat.lastNear || []); stat.notes.push(`t=${Math.round(stat.time)}s chết ở Lv${p.level} (${stat.lastMap}) quanh: ${near.join(',')} thuốc ${stat.lastPot} hp tối đa ${stat.lastMax}`); });
  G.Events.on('levelup', () => { stat.levelAt[p.level] = Math.round(stat.time); });
  G.Events.on('damage', e => { if (e.target === p) stat.dmgTaken += e.amount; });
  G.Events.on('questChanged', e => { if (e && e.done) stat.questAt[e.id] = Math.round(stat.time); });
  G.Events.on('bossKilled', e => { const id = e.boss && e.boss.def && e.boss.def.id; if (id) stat.bossKills[id] = Math.round(stat.time); });

  G.Events.on('dungeonCleared', () => { stat.dungeons++; }); G.Events.on('dungeonFailed', () => { stat.dungeons++; stat.dungeonFails++; });
  // ---- bộ não: G.Auto ----
  const A = G.Auto, TOWN = 'duongchau', HOPSEC = 14;  // 14 giây mỗi chặng đi bộ tới cổng + chờ tải (chế độ nhảy thẳng)
  A.cfg = A.sanitize({ sect: opts.sect, jobs: { dungeon: !opts.skipDungeon } }); A.cfg.on = true; if (opts.cfg) Object.assign(A.cfg, opts.cfg); A.cfg.on = true; A.reset();
  C.state.autoLoot = true; C.state.useSkills = true; C.state.skipJunk = false; C.state.autoDismantle = false; C.state.autoBuff = true;
  let dayT = 0, portalCd = 0, loadingT = 0;
  const countErrand = A.town; A.town = S_ => { stat.errands++; return countErrand(S_); };
  // chế độ nhảy thẳng (mặc định): tính thời gian đi lại rồi chuyển map ngay. Chế độ walk: nhân vật tự đi bộ tới cổng như trong game thật.
  A.host = {
    loading: () => loadingT > 0,
    claimDaily: () => false,
    startSiege: () => { if (G.PvP.state.active) return false; if (S.mapId !== 'chientruong') loadMap('chientruong'); return G.PvP.start(p, S.bots); },
    travel: id => { stat.travel++; loadingT = 0.9; loadMap(id); stat.lastMap = id; },
  };
  if (!opts.walk) A.host.warp = id => { const h = id === G.Dungeon.MAP ? 1 : Math.max(1, A.distance(S.mapId, id)); stat.travel += h; A.st.busy += h * HOPSEC; loadMap(id); stat.lastMap = id; };
  let gearSeen = {};
  const trackGear = () => { for (const [slot, e] of Object.entries(p.equipment)) if (e && gearSeen[slot] !== e.id) { gearSeen[slot] = e.id; stat.gearAt[e.id] = Math.round(stat.time); } };
  function tick(dt) {
    stat.time += dt; dayT += dt; portalCd -= dt; loadingT -= dt;
    if (dayT > 86400) { dayT = 0; G.Dungeon.reset(); p.dungeon = null; }
    A.tick(dt, S);
    if (A.st.busy > 0) { G.Skills.tick(dt, p); return; }
    if (loadingT > 0) return;
    if (p.hp < p.maxHp() * 0.5) { stat.lastNear = S.monsters.filter(m => m.state !== 'dead' && Math.hypot(m.tile.x - p.tile.x, m.tile.y - p.tile.y) <= 6).map(m => m.name.split(' ').pop() + m.level); stat.lastPot = I.count(p, 'hp_potion'); stat.lastMax = p.maxHp(); }
    C.tick(dt, S); p.step(dt); C.updateMonsters(dt, S); if (G.PvP.state.active) G.PvP.tick(dt, S.bots, p); else for (const b of S.bots) b.update(dt); G.Boss.tick(dt, S); G.Skills.tick(dt, p); G.Dungeon.tick(dt, S); p.regen(dt);
    if (opts.walk && portalCd <= 0 && G.Map.current.portals && !(G.Map.current.dungeon && C.state.auto)) for (const pt of G.Map.current.portals) if (Math.max(Math.abs(p.tile.x - pt.x), Math.abs(p.tile.y - pt.y)) <= 1) { loadingT = 0.9; stat.travel++; loadMap(pt.to, { x: pt.toX, y: pt.toY }); stat.lastMap = pt.to; portalCd = 1.5; break; }
    if ((Math.round(stat.time) % 5) === 0) trackGear();
    if (A.st.stuckFlag) { stat.stuck.push(A.st.stuckFlag); A.st.stuckFlag = null; }
    if (!A.cfg.on) return 'off';
  }
  const snapshot = () => ({ lv: p.level, t: Math.round(stat.time), deaths: stat.deaths, kills: stat.kills, luong: p.wallet.luong, quests: p.quests.done.length });
  return { G, S, p, stat, tick, snapshot, run(maxSec, stopLevel) { let n = 0; while (stat.time < maxSec && p.level < (stopLevel || 99)) { if (tick(opts.dt) === 'off') break; if (++n % 200000 === 0 && opts.verbose) console.log(JSON.stringify(snapshot())); } return stat; } };
}
module.exports = { createSim };

