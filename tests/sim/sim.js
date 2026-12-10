// Mô phỏng một người chơi "biết chơi" đi hết hành trình (không giao diện) để đo nhịp lên cấp, độ chết, nhiệm vụ, trang bị.
// Dùng đúng các module của game; chỉ thay vòng lặp chính (js/main.js) bằng một vòng lặp tối giản và thêm "bộ não" bot.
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
  Object.assign(C.state, { auto: true, autoLoot: true, useSkills: true, skipJunk: false, autoDismantle: false, autoBuff: true });

  const HOP = { duongchau: ['huongthuy'], huongthuy: ['duongchau', 'bacthaonguyen'], bacthaonguyen: ['huongthuy', 'thanhthanh'], thanhthanh: ['bacthaonguyen', 'tuyetson'], tuyetson: ['thanhthanh', 'sa_mac'], sa_mac: ['tuyetson', 'hoa_dia'], hoa_dia: ['sa_mac'] };
  const hops = (a, b) => { if (a === b) return 0; const q = [[a, 0]], seen = new Set([a]); while (q.length) { const [m, d] = q.shift(); for (const n of HOP[m] || []) { if (n === b) return d + 1; if (!seen.has(n)) { seen.add(n); q.push([n, d + 1]); } } } return 4; };
  const HOPSEC = 14;  // đi bộ tới cổng + chờ tải
  const mapsOf = mid => Object.values(D.Maps).filter(m => (m.monsterSpawns || []).some(s => s.monster === mid)).map(m => m.id);
  let busy = 0;       // giây còn lại của việc "đi lại / mua sắm" (thời gian trôi, nhân vật đứng yên)

  function goTo(id) {
    if (S.mapId === id) return; const h = hops(S.mapId, id); stat.travel += h; busy += h * HOPSEC; stat.time += 0; loadMap(id); stat.lastMap = id;
  }
  const score = (it, e) => it.type === 'weapon' ? (it.dmgMin + it.dmgMax) / 2 * I.plusMul(e && e.plus) : (it.def || 0) + (it.hpBonus || 0) / 8;
  function equipBest() {
    let changed = false;
    for (let i = 0; i < p.inventory.length; i++) {
      const s = p.inventory[i]; if (!s) continue; const it = D.Items[s.id]; if (!it || !['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'].includes(it.type) || p.level < (it.reqLevel || 1)) continue;
      const slots = it.type === 'ring' ? ['ring1', 'ring2'] : [it.type], cur = slots.map(k => p.equipment[k]);
      const worst = cur.map((e, j) => ({ j, v: e && e.dur > 0 ? score(D.Items[e.id], e) : -1 })).sort((a, b) => a.v - b.v)[0];
      if (score(it, s) > worst.v + 1e-9) { const r = I.equip(p, i); if (r.ok) { changed = true; stat.gearAt[s.id] = Math.round(stat.time); } }
    }
    return changed;
  }
  function learn() {
    const line = ['dao_0', 'dao_10', 'dao_20', 'dao_30', 'dao_40', 'dao_50', 'dao_60', 'chung_20', 'chung_10'];
    const sect = p.sect ? D.Sects[p.sect].skills : [];
    for (let guard = 0; guard < 80 && p.skillPoints > 0; guard++) {
      const ids = sect.concat(line).filter(id => G.Skills.canLearn(p, id).ok);
      if (!ids.length) break;
      const fresh = ids.filter(id => !p.learnedSkills[id]); const pick = (fresh.length ? fresh : ids).sort((a, b) => D.Skills[b].tier - D.Skills[a].tier)[0];
      G.Skills.learn(p, pick);
    }
  }
  // bán đồ không dùng tới và mở rương, như người chơi dọn túi
  function declutter() {
    for (let i = 0; i < p.inventory.length; i++) { const sl = p.inventory[i]; if (sl && D.Items[sl.id].type === 'chest' && p.inventory.indexOf(null) >= 0) I.useItem(p, i); }
    for (let i = p.inventory.length - 1; i >= 0; i--) {
      const sl = p.inventory[i]; if (!sl) continue; const it = D.Items[sl.id];
      if (['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'].includes(it.type)) G.Economy.sell(p, i, 1);
    }
  }
  function town() { // việc vặt trong thành: mua thuốc, mua đồ, nhận / trả nhiệm vụ, gia nhập phái
    const from = S.mapId; goTo('duongchau'); busy += 25; stat.errands++;
    if (p.level >= 10 && !p.sect) G.Sects.join(p, opts.sect);
    const Q = G.Quests;
    for (let guard = 0; guard < 6; guard++) {
      let moved = false;
      for (const id of Object.keys(p.quests.active)) if (Q.status(p, id) === 'ready' && Q.turnIn(p, id).ok) moved = true;
      for (const id of Q.offered(p, 'quan_su')) if (Q.status(p, id) === 'available' && p.level >= D.Quests[id].minLevel && Q.accept(p, id).ok) moved = true;
      if (!moved) break;
    }
    const shop = D.Shops.tapHoa, afford = e => G.Economy.balance(p, e.cur) >= G.Economy.priceOf(e);
    const hp = I.count(p, 'hp_potion'); if (hp < 90) G.Economy.buy(p, 'tapHoa', 'hp_potion', Math.min(90 - hp, Math.floor(G.Economy.balance(p, 'luong') / 30)));
    const mp = I.count(p, 'mp_potion'); if (mp < 10) G.Economy.buy(p, 'tapHoa', 'mp_potion', Math.min(10 - mp, Math.floor(G.Economy.balance(p, 'luong') / 30)));
    // mua trang bị tốt nhất mỗi ô trong khả năng (chừa tiền thuốc)
    for (const slotType of ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring']) {
      const cand = shop.stock.filter(e => e.cur === 'luong' && D.Items[e.item] && D.Items[e.item].type === slotType && D.Items[e.item].reqLevel <= p.level && G.Economy.priceOf(e) <= G.Economy.balance(p, 'luong') - 2000);
      const best = cand.sort((a, b) => score(D.Items[b.item]) - score(D.Items[a.item]))[0];
      if (best) { const eq = (slotType === 'ring' ? [p.equipment.ring1, p.equipment.ring2] : [p.equipment[slotType]]).filter(Boolean); const have = Math.min(...eq.map(e => score(D.Items[e.id], e)), slotType === 'ring' && eq.length < 2 ? -1 : Infinity); if (!eq.length || score(D.Items[best.item]) > have) { if (G.Economy.buy(p, 'tapHoa', best.item, 1).ok) stat.gearAt['buy:' + best.item] = Math.round(stat.time); } }
    }
    equipBest(); declutter(); learn();
    if (from !== 'duongchau') goTo(from);
  }
  // ---- chọn việc ----
  function bandMap() { // bản đồ có quái hợp cấp nhất
    let best = null;
    for (const m of Object.values(D.Maps)) { if (m.safe || m.dungeon) continue; const lv = (m.monsterSpawns || []).map(s => D.Monsters[s.monster].level); if (!lv.length) continue; const top = Math.max(...lv); if (Math.min(...lv) <= p.level + 3 && (!best || top > best.top) && Math.min(...lv) >= p.level - 40) best = { id: m.id, top }; }
    return best ? best.id : 'huongthuy';
  }
  function setIgnore(mapId, only) { // chỉ đánh các loài trong `only` (nếu có); không thì bỏ qua quái quá mạnh hoặc quá yếu (exp ×0.3 khi chênh >10 cấp)
    const ign = {}; for (const sp of D.Maps[mapId].monsterSpawns || []) { const m = D.Monsters[sp.monster]; if (only ? !only.includes(sp.monster) : (m.level > p.level + 4 || m.level < p.level - 9)) ign[sp.monster] = true; } C.state.ignore = ign;
  }
  function plan() {
    const Q = G.Quests, active = Object.keys(p.quests.active);
    for (const id of active) {
      if (Q.status(p, id) === 'ready') return { kind: 'town' };
      for (const o of D.Quests[id].objectives) {
        const pr = Q.progress(p, id)[D.Quests[id].objectives.indexOf(o)]; if (pr.done) continue;
        if (o.type === 'kill' || o.type === 'collect') { const mid = o.type === 'kill' ? o.monster : 'gau_meo'; if (!mid) return { kind: 'grind', map: bandMap(), why: id }; const ms = mapsOf(mid); if (ms.length) return { kind: 'hunt', map: ms[0], only: [mid], why: id }; }
        if (o.type === 'visit') return { kind: 'visit', map: o.map, why: id };
        if (o.type === 'boss') { const m = Object.values(D.Maps).find(x => x.boss === o.boss); return { kind: 'boss', map: m.id, boss: o.boss, why: id }; }
        if (o.type === 'sect') return { kind: 'town', why: id };
      }
    }
    if (p.quests.done.length < Object.values(D.Quests).filter(q => !q.daily).length) { // quest kế còn khoá cấp → cày
      const next = Object.values(D.Quests).find(q => !q.daily && !p.quests.done.includes(q.id) && !p.quests.active[q.id]);
      if (next && Q.status(p, next.id) === 'available' && p.level >= next.minLevel) return { kind: 'town', why: next.id };
    }
    return { kind: 'grind', map: bandMap() };
  }
  let cur = null, lastExp = [0, 0], lastExpT = 0, think = 0, dayT = 0, dungeonTry = 0;
  const expTotal = () => { let t = p.exp; for (let l = 1; l < p.level; l++) t += G.Entities.expToNext(l); return t; };
  function decide() {
    equipBest(); learn();
    const hpn = I.count(p, 'hp_potion');
    if (hpn < 12 && G.Economy.balance(p, 'luong') >= 200) return town();
    const pl = plan(); cur = pl;
    if (pl.kind === 'town') return town();
    if (!opts.skipDungeon && p.level >= G.Dungeon.MIN_LEVEL && G.Dungeon.remaining(p) > 0 && p.hp > p.maxHp() * 0.8 && !G.Dungeon.state && dungeonTry <= 0) return dungeon();
    if (S.mapId !== pl.map) { goTo(pl.map); stat.lastMap = pl.map; }
    if (pl.kind === 'boss') { setIgnore(pl.map, [pl.boss && '']); const b = G.Boss.entity; C.state.ignore = Object.fromEntries((D.Maps[pl.map].monsterSpawns || []).map(s => [s.monster, true])); if (b && b.state !== 'dead') C.state.target = b; }
    else setIgnore(pl.map, pl.only);
    C.state.auto = true;
  }
  function dungeon() {
    const r = G.Dungeon.enter(p); if (!r.ok) { dungeonTry = 600; return; }
    stat.dungeons++; busy += 40; loadMap(G.Dungeon.MAP); stat.lastMap = G.Dungeon.MAP; C.state.ignore = {}; dungeonRun = { t: 0 };
  }
  let dungeonRun = null;
  function leaveDungeon(ok) { dungeonRun = null; if (!ok) stat.dungeonFails++; G.Dungeon.state = null; loadMap('duongchau'); stat.lastMap = 'duongchau'; busy += 20; dungeonTry = 0; }
  function tick(dt) {
    stat.time += dt; dayT += dt; dungeonTry -= dt;
    if (dayT > 86400) { dayT = 0; G.Dungeon.reset(); p.dungeon = null; }
    if (busy > 0) { busy -= dt; p.regen(dt * 1); G.Skills.tick(dt, p); return; }
    think -= dt; if (think <= 0) { think = 4; if (!dungeonRun) decide(); }
    if (cur && cur.kind === 'boss' && S.mapId === cur.map && !dungeonRun) { // người chơi phải tự đi tới boss thế giới và bấm đánh
      const b = G.Boss.entity; if (b && b.state !== 'dead') { C.state.target = b; if (Math.hypot(b.tile.x - p.tile.x, b.tile.y - p.tile.y) > 1.5 && (!p.path.length || Math.round(stat.time * 5) % 10 === 0)) p.setPath(G.Map.findPath(p.tile, b.tile).slice(0, -1)); }
    }
    if (p.hp < p.maxHp() * 0.5) { stat.lastNear = S.monsters.filter(m => m.state !== 'dead' && Math.hypot(m.tile.x - p.tile.x, m.tile.y - p.tile.y) <= 6).map(m => m.name.split(' ').pop() + m.level); stat.lastPot = I.count(p, 'hp_potion'); stat.lastMax = p.maxHp(); }
    C.tick(dt, S); p.step(dt); C.updateMonsters(dt, S); for (const b of S.bots) b.update(dt); G.Boss.tick(dt, S); G.Skills.tick(dt, p); G.Dungeon.tick(dt, S); p.regen(dt);
    if (dungeonRun) { dungeonRun.t += dt; const st = G.Dungeon.state; if (!st) leaveDungeon(false); else if (st.phase === 'clear') { if (!dungeonRun.fin) dungeonRun.fin = 3; dungeonRun.fin -= dt; if (dungeonRun.fin <= 0) leaveDungeon(true); } else if (st.phase === 'fail') { stat.notes.push(`t=${Math.round(stat.time)}s phó bản thất bại ở Lv${p.level} (đợt ${st.wave}, ${Math.round(st.t)}s, hp ${Math.round(p.hp)}/${p.maxHp()})`); leaveDungeon(false); } }
    const et = expTotal(); if (et > lastExp[0]) { lastExp[0] = et; lastExpT = stat.time; }
    if (stat.time - lastExpT > 420 && !dungeonRun) { stat.stuck.push({ t: Math.round(stat.time), lv: p.level, map: S.mapId, plan: cur && cur.kind + ':' + (cur.why || cur.map), hp: Math.round(p.hp), pot: I.count(p, 'hp_potion') }); lastExpT = stat.time; if (stat.stuck.length > 12) return 'stuck'; }
  }
  const snapshot = () => ({ lv: p.level, t: Math.round(stat.time), deaths: stat.deaths, kills: stat.kills, luong: p.wallet.luong, quests: p.quests.done.length });
  return { G, S, p, stat, tick, snapshot, run(maxSec, stopLevel) { let n = 0; while (stat.time < maxSec && p.level < (stopLevel || 99)) { if (tick(opts.dt) === 'stuck') break; if (++n % 200000 === 0 && opts.verbose) console.log(JSON.stringify(snapshot())); } return stat; } };
}
module.exports = { createSim };
