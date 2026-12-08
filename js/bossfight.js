(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const B = G.Boss = { entity: null, state: { active: false, name: '', level: 0, hp: 0, maxHp: 0, contributions: {}, respawnIn: 0, killed: false } };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  let aoeTimer = 6;
  function sync() {
    const e = B.entity, s = B.state; if (!e) { s.active = false; return; }
    s.name = e.name; s.level = e.level; s.hp = e.hp; s.maxHp = e.maxHp; s.active = e.state !== 'dead';
  }
  B.spawn = function (mapId) {
    const m = G.Data.Maps[mapId], s = B.state;
    Object.assign(s, { contributions: {}, respawnIn: 0, killed: false });
    if (!m || !m.bossSpawn) { B.entity = null; s.active = false; return; }
    const def = Object.assign({}, G.Data.Bosses[m.boss || 'hac_phong'], { aggroRange: 8, speed: 1.5 });
    B.entity = new G.Entities.Monster(def, m.bossSpawn.x, m.bossSpawn.y); B.entity.isBoss = true; B.entity.mapId = mapId;
    sync(); say(`${def.name} xuất hiện tại ${m.name}!`, '#ff4a3a');
  };
  function handleKill() {
    const s = B.state; if (s.killed) return; s.killed = true; B.entity.respawnIn = 120; sync();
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
    const e = B.entity; if (!e) return;
    const s = B.state;
    if (e.state === 'dead') {
      if (!s.killed) handleKill();
      e.update(dt, null);
      if (e.state !== 'dead') { s.contributions = {}; s.killed = false; aoeTimer = 6; say(`${e.name} đã hồi sinh!`, '#ff4a3a'); }
      sync(); return;
    }
    sync();
    for (const b of ctx.bots || []) {
      if (cheb(b.tile, e.tile) > 8) continue;
      b.hitTimer = (b.hitTimer || 0) - dt;
      if (b.hitTimer <= 0) { b.hitTimer = 1; b.state = 'fight'; b.fx = 0.5; B.hit(b.name, b.level * 10 + U.randInt(0, 40)); }
    }
    aoeTimer -= dt;
    if (aoeTimer <= 0) {
      aoeTimer = 6; G.Events.emit('bossAoe', { tile: e.tile });
      if (ctx.player && cheb(ctx.player.tile, e.tile) <= 4) G.Combat.damagePlayer(ctx, e.def.dmg, e.element);
    }
  };
  G.Events.on('damage', ev => {
    if (B.entity && ev.target === B.entity && ev.hit && ev.source && ev.source.name) { const c = B.state.contributions; c[ev.source.name] = (c[ev.source.name] || 0) + ev.amount; }
  });
  G.Events.on('monsterKilled', ev => { if (B.entity && ev.monster === B.entity) handleKill(); });
})();
