(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const B = G.Boss = { entity: null, state: { active: false, name: '', level: 0, hp: 0, maxHp: 0, contributions: {}, respawnIn: 0, killed: false } };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  let aoeTimer = 6;
  // Boss nhớ trận đánh: chết hoặc rời bản đồ rồi quay lại trong FORGET giây thì còn nguyên phần máu đã đánh (hồi dần REGEN/giây)
  B.clock = 0; B.FORGET = 600; B.RESPAWN = G.Balance.RESPAWN_BOSS; B.REGEN = 0.001; B.CREW = 4; B.JOIN_RANGE = 24;
  const memory = {}, backAt = {};   // backAt: giờ (B.clock) trùm đã chết sẽ hồi sinh — vào lại bản đồ không làm trùm sống lại sớm
  B.forgetAll = () => { for (const k of Object.keys(memory)) delete memory[k]; for (const k of Object.keys(backAt)) delete backAt[k]; };
  function remember() {
    const e = B.entity; if (!e || !e.def || e.state === 'dead' || e.hp >= e.maxHp) return;
    memory[e.def.id] = { hp: e.hp, contributions: Object.assign({}, B.state.contributions), t: B.clock };
  }
  // chỗ ngẫu nhiên cho trùm: ô đi được, ngoài khu an toàn, cách cổng và điểm đến, và có đường tới từ điểm đến
  B.pickSpot = function (m) {
    const w = m.w, h = m.h, away = Math.min(20, Math.floor(Math.min(w, h) * 0.25)), cur = G.Map.current === m, inSafe = (x, y) => { const z = m.safeZone; return z ? x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1 : !!m.safe; };
    for (let i = 0; i < 120; i++) {
      const x = U.randInt(4, w - 5), y = U.randInt(4, h - 5);
      if (m.tiles[y][x] === 3 || inSafe(x, y) || m.spawn && Math.hypot(x - m.spawn.x, y - m.spawn.y) < away || (m.portals || []).some(q => Math.hypot(x - q.x, y - q.y) < 8)) continue;
      if (cur && !(G.Map.findPath(m.spawn, { x, y }).length > 1)) continue;
      return { x, y };
    }
    return { x: m.bossSpawn.x, y: m.bossSpawn.y };
  };
  const compass = (m, t) => { const dx = t.x - m.w / 2, dy = t.y - m.h / 2, f = (a, b, n1, n2) => Math.abs(a) < b * 0.18 ? '' : a < 0 ? n1 : n2; const ns = f(dy, m.h, 'Bắc', 'Nam'), ew = f(dx, m.w, 'Tây', 'Đông'); return ns || ew ? 'phía ' + [ns, ew].filter(Boolean).join(' ') : 'giữa bản đồ'; };
  B.botDamage = b => Math.round(b.level * 1.2 + U.randInt(0, 8));
  function sync() {
    const e = B.entity, s = B.state; if (!e) { s.active = false; return; }
    s.name = e.name; s.level = e.level; s.hp = e.hp; s.maxHp = e.maxHp; s.active = e.state !== 'dead';
  }
  function make(m, mapId, at) {
    const def = Object.assign({}, G.Data.Bosses[m.boss || 'hac_phong'], { aggroRange: 8, speed: 1.5 });
    const e = B.entity = new G.Entities.Monster(def, at.x, at.y); e.isBoss = true; e.mapId = mapId; e.noRespawn = true; return e;   // noRespawn: chỉ B.tick lo việc hồi sinh (không để updateMonsters đếm trùng)
  }
  B.spawn = function (mapId, restore) {
    const m = G.Data.Maps[mapId], s = B.state;
    if (restore) remember();
    Object.assign(s, { contributions: {}, respawnIn: 0, killed: false });
    if (!m || !m.bossSpawn) { B.entity = null; s.active = false; return; }
    const id = m.boss || 'hac_phong', wait = restore ? (backAt[id] || 0) - B.clock : 0;
    if (wait > 0) { const e = make(m, mapId, m.bossSpawn); e.hp = 0; e.state = 'dead'; e.respawnIn = wait; s.killed = true; sync(); return; }   // vẫn đang chờ hồi sinh
    delete backAt[id];
    const at = restore ? B.pickSpot(m) : m.bossSpawn, e = make(m, mapId, at), def = e.def;
    const mem = restore && memory[def.id];
    if (mem && B.clock - mem.t <= B.FORGET) {
      e.hp = Math.min(e.maxHp, mem.hp + B.REGEN * e.maxHp * (B.clock - mem.t)); s.contributions = Object.assign({}, mem.contributions);
      sync(); say(`${def.name} vẫn đang bị thương: còn ${Math.round(e.hp / e.maxHp * 100)}% sinh lực.`, '#ff4a3a');
    } else { if (mem) delete memory[def.id]; sync(); say(`${def.name} xuất hiện tại ${m.name}, ${restore ? compass(m, at) : 'giữa bản đồ'}!`, '#ff4a3a'); }
  };
  // hồi sinh: máu đầy, ở một chỗ ngẫu nhiên khác
  function revive() {
    const e = B.entity, m = G.Data.Maps[e.mapId], at = B.pickSpot(m);
    e.hp = e.maxHp; e.state = 'idle'; e.provoked = false; e.poison = null; e.stunned = 0; e.st = {}; e.enraged = false; e.healed = false; e.summons = 0; e.path = []; e.spawn = { x: at.x, y: at.y }; e.teleport(at);
    B.state.contributions = {}; B.state.killed = false; aoeTimer = 6; sync(); say(`${e.name} đã hồi sinh ở ${compass(m, at)} ${m.name}!`, '#ff4a3a');
  }
  function handleKill() {
    const s = B.state; if (s.killed) return; s.killed = true; if (B.entity.def) delete memory[B.entity.def.id]; B.entity.respawnIn = B.RESPAWN; if (B.entity.def) backAt[B.entity.def.id] = B.clock + B.RESPAWN; sync();
    say(`${B.entity.name} đã bị hạ gục!`, '#ffd24a');
    G.Events.emit('bossKilled', { contributions: Object.assign({}, s.contributions), boss: B.entity });
  }
  B.hit = function (who, dmg) {
    const e = B.entity; if (!e || e.state === 'dead' || !(dmg > 0)) return;
    const c = B.state.contributions; c[who] = (c[who] || 0) + dmg;
    const died = e.takeDamage(dmg); sync(); if (died) handleKill();
  };
  B.reward = function (p, ctx) {
    const def = (B.entity && B.entity.def) || G.Data.Boss, s = B.state, share = (s.contributions[p.name] || 0) / (s.maxHp || def.hp);
    if (share < 0.03) return { exp: 0, luong: 0, items: [] };
    const f = U.clamp(share * 4, 0.2, 1), exp = Math.round(def.exp * f), luong = Math.round(def.luong * f), items = [];
    p.gainExp(exp); G.Economy.earn(p, 'luong', luong);
    for (const d of def.drops) if (U.rand() < (d.rate >= 1 ? 1 : d.rate * f)) {
      items.push(d.item);
      if (!G.Inventory.add(p, d.item, 1) && ctx) ctx.drops.push({ id: Math.random().toString(36).slice(2), item: d.item, qty: 1, tile: { x: p.tile.x, y: p.tile.y }, ttl: 120 });
    }
    say(`Bạn nhận được ${exp} EXP và ${luong} lượng từ ${def.name}.`, '#ffd24a');
    return { exp, luong, items };
  };
  B.tick = function (dt, ctx) {
    B.clock += dt; const e = B.entity; if (!e) return;
    const s = B.state;
    if (e.state === 'dead') {
      if (ctx.monsters) for (let i = ctx.monsters.length - 1; i >= 0; i--) if (ctx.monsters[i].minion) ctx.monsters.splice(i, 1);   // trùm chết thì tay sai tan biến
      if (!s.killed) handleKill();
      e.respawnIn -= dt; if (e.respawnIn <= 0) revive();
      sync(); return;
    }
    sync();
    // đồng đội (bang hội / cùng phe) kéo tới đánh cùng khi người chơi đang ở gần boss
    const pl = ctx.player, crew = pl && ctx.bots && cheb(pl.tile, e.tile) <= B.JOIN_RANGE ? G.Guild.party(pl, ctx.bots).slice(0, B.CREW) : [];
    for (const b of crew) {
      b.joinCd = (b.joinCd || 0) - dt;
      if (cheb(b.tile, e.tile) > 5 && b.joinCd <= 0) { b.joinCd = 3; const path = G.Map.findPath(b.tile, { x: e.tile.x - 2 + U.randInt(-1, 1), y: e.tile.y + U.randInt(-2, 2) }); if (path.length) { b.setPath(path.slice(0, 20)); b.state = 'walk'; } }
    }
    for (const b of ctx.bots || []) {
      if (cheb(b.tile, e.tile) > 8) continue;
      b.hitTimer = (b.hitTimer || 0) - dt;
      if (b.hitTimer <= 0) { b.hitTimer = 1; b.state = 'fight'; b.fx = 0.5; b.facing = Math.atan2(e.tile.y - b.tile.y, e.tile.x - b.tile.x); B.hit(b.name, B.botDamage(b)); }
    }
    specials(e, ctx, dt);
  };
  // ---- chiêu đặc biệt của trùm (bị Câm Lặng thì không dùng được) ----
  const SUMMON_AT = [0.7, 0.35], SLAM_FX = { kim: ['bleed'], moc: ['poison', 'silence'], thuy: ['freeze'], hoa: ['burn'], tho: ['stun'] };
  function summon(e, ctx) {
    const D = G.Data, near = Object.values(D.Monsters).filter(m => m.field).sort((a, b) => Math.abs(a.level - (e.level - 8)) - Math.abs(b.level - (e.level - 8)))[0]; if (!near || !ctx.monsters) return;
    const def = Object.assign({}, near, { drops: [], exp: Math.round(near.exp * 0.3), luong: 0, aggroRange: 14 });
    for (let k = 0, made = 0; k < 40 && made < 2; k++) {
      const x = e.tile.x + U.randInt(-3, 3), y = e.tile.y + U.randInt(-3, 3); if (!G.Map.isWalkable(x, y)) continue;
      const m = new G.Entities.Monster(def, x, y); m.minion = true; m.noRespawn = true; m.provoked = true; ctx.monsters.push(m); made++;
    }
    say(`${e.name} gọi đàn tay sai!`, '#ff9a5a');
  }
  function specials(e, ctx, dt) {
    const ST = G.Status, p = ctx.player, r = e.hp / e.maxHp, mute = ST && ST.silenced(e);
    if (!e.enraged && r < 0.3) { e.enraged = true; say(`${e.name} nổi cuồng nộ! Đánh mạnh và nhanh hơn.`, '#ff4a3a'); }
    if (!mute) {
      e.summons = e.summons || 0; SUMMON_AT.forEach((th, i) => { if (r <= th && !(e.summons & (1 << i))) { e.summons |= 1 << i; summon(e, ctx); } });
      if ((e.element === 'thuy' || e.element === 'moc') && !e.healed && r < 0.5) { e.healed = true; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.1); say(`${e.name} vận công hồi phục!`, '#7be0c8'); }
    }
    aoeTimer -= dt;
    if (aoeTimer <= 0) {
      aoeTimer = 6; if (mute) return;   // chiêu đập đất theo hệ: gây sát thương và chắc chắn kèm hiệu ứng của hệ
      G.Events.emit('bossAoe', { tile: e.tile });
      if (p && cheb(p.tile, e.tile) <= 4) { G.Combat.damagePlayer(ctx, e.def.dmg * (e.enraged ? 1.25 : 1) * (ST ? ST.dmgDealtMul(e) : 1), e.element, e.level, e); if (ST) for (const id of SLAM_FX[e.element] || []) ST.inflict(p, id, e.def.dmg * 0.3, true); }
    }
  }
  G.Events.on('damage', ev => {
    if (B.entity && ev.target === B.entity && ev.hit && ev.source && ev.source.name) { const c = B.state.contributions; c[ev.source.name] = (c[ev.source.name] || 0) + ev.amount; }
  });
  G.Events.on('monsterKilled', ev => { if (B.entity && ev.monster === B.entity) handleKill(); });
})();
