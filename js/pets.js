(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const P = G.Pets = { pos: null, cd: 0, owner: null };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  P.MAXLV = 60; P.COOLDOWN = 2.4; P.RANGE = 7;
  // dmg/hp: % cộng cho chủ mỗi cấp thú; weight: độ hiếm khi ấp trứng
  G.Data.Pets = {
    heo_con: { id: 'heo_con', name: 'Heo Con', species: 'heo_trang', element: 'tho', dmg: 0.002, hp: 0.004, weight: 40, icon: '🐷', desc: 'Hiền lành, thiên về sinh lực.' },
    gau_con: { id: 'gau_con', name: 'Gấu Con', species: 'gau_den', element: 'moc', dmg: 0.003, hp: 0.0035, weight: 30, icon: '🐻', desc: 'Khỏe và bền.' },
    soi_con: { id: 'soi_con', name: 'Sói Con', species: 'soi_den', element: 'thuy', dmg: 0.0045, hp: 0.002, weight: 20, icon: '🐺', desc: 'Nhanh nhẹn, thiên về sát thương.' },
    ran_con: { id: 'ran_con', name: 'Xà Tử', species: 'mang_xa', element: 'moc', dmg: 0.0055, hp: 0.0015, weight: 7, icon: '🐍', desc: 'Nọc độc, sát thương cao.' },
    ho_con: { id: 'ho_con', name: 'Bạch Hổ Con', species: 'ho_tuyet', element: 'thuy', dmg: 0.006, hp: 0.0035, weight: 3, icon: '🐯', desc: 'Thần thú hiếm, cân bằng công thủ.' },
  };
  const D = () => G.Data.Pets;
  P.expToNext = lv => 40 + lv * 25;
  P.give = (p, id) => { if (!D()[id]) return false; p.pet = { id, level: 1, exp: 0 }; P.pos = null; P.cd = P.COOLDOWN; G.Events.emit('petChanged', {}); return true; };
  P.release = p => { if (!p.pet) return false; p.pet = null; P.pos = null; G.Events.emit('petChanged', {}); return true; };
  P.hatch = function (p) {
    if (p.pet) return { ok: false, reason: 'pet' };
    const ids = Object.keys(D()), total = ids.reduce((a, k) => a + D()[k].weight, 0); let r = U.rand() * total, id = ids[ids.length - 1];
    for (const k of ids) { r -= D()[k].weight; if (r < 0) { id = k; break; } }
    P.give(p, id); say(`Trứng nở ra ${D()[id].name}!`, '#ffd24a'); return { ok: true, pet: id };
  };
  P.gainExp = function (p, n) {
    const pet = p.pet; if (!pet || !(n > 0)) return 0; let ups = 0;
    pet.exp += Math.floor(n);
    while (pet.level < Math.min(P.MAXLV, p.level) && pet.exp >= P.expToNext(pet.level)) { pet.exp -= P.expToNext(pet.level); pet.level++; ups++; }
    if (pet.level >= Math.min(P.MAXLV, p.level)) pet.exp = 0;
    if (ups) { say(`${D()[pet.id].name} lên cấp ${pet.level}!`, '#7be07b'); G.Events.emit('petChanged', {}); }
    return ups;
  };
  P.bonus = function (p) {
    const pet = p && p.pet, d = pet && D()[pet.id]; if (!d) return { dmgPct: 0, hpPct: 0 };
    return { dmgPct: d.dmg * pet.level, hpPct: d.hp * pet.level };
  };
  P.attach = p => { P.owner = p; P.pos = null; };
  P.clean = function (pet) {
    if (!pet || typeof pet !== 'object' || !D()[pet.id]) return null;
    return { id: pet.id, level: U.clamp(Number.isInteger(pet.level) ? pet.level : 1, 1, P.MAXLV), exp: pet.exp >= 0 ? Math.floor(pet.exp) : 0 };
  };
  // thú đi theo chủ: lùi sau lưng một chút, dịch chuyển khi bị bỏ xa
  P.follow = function (dt, p) {
    if (!p.pet) { P.pos = null; return; }
    if (!P.pos || Math.hypot(P.pos.x - p.pos.x, P.pos.y - p.pos.y) > 12) { P.pos = { x: p.pos.x - 1, y: p.pos.y + 1 }; P.facing = p.facing || 0; return; }
    const dx = p.pos.x - 0.9 - P.pos.x, dy = p.pos.y + 0.9 - P.pos.y, d = Math.hypot(dx, dy); P.moving = d > 0.25;
    if (!P.moving) return;
    const sp = Math.min(d, Math.max(2.5, d * 3) * dt); P.pos.x += dx / d * sp; P.pos.y += dy / d * sp; P.facing = Math.atan2(dy, dx);
  };
  P.tick = function (dt, ctx) {
    const p = ctx.player; P.follow(dt, p);
    if (!p.pet || p.dead) return; P.cd -= dt; if (P.cd > 0) return;
    const t = G.Combat.state.target; if (!t || t.state === 'dead' || t.hp <= 0 || !t.tile) return;
    if (Math.hypot(t.tile.x - p.tile.x, t.tile.y - p.tile.y) > P.RANGE) return;
    P.cd = P.COOLDOWN; const d = D()[p.pet.id];
    const amount = Math.max(1, Math.round((6 + p.pet.level * 3) * G.Combat.elementMultiplier(d.element, t.element)));
    if (G.FX && G.FX.burst) G.FX.burst(d.element, t.pos ? t.pos.x : t.tile.x, t.pos ? t.pos.y : t.tile.y, 8, 0.8);
    if (P.pos) P.facing = Math.atan2((t.pos ? t.pos.y : t.tile.y) - P.pos.y, (t.pos ? t.pos.x : t.tile.x) - P.pos.x);
    G.Combat.dealDamage(ctx, t, { hit: true, crit: false, amount }, null);
  };
  P.entity = function (p) {
    if (!p.pet || !P.pos) return null; const d = D()[p.pet.id];
    return { isPet: true, name: d.name, level: p.pet.level, def: d, pos: P.pos, facing: P.facing || 0, moving: !!P.moving, path: [] };
  };
  G.Events.on('monsterKilled', e => {
    const p = P.owner; if (!p || !p.pet || !e.monster) return;
    P.gainExp(p, e.monster.isBoss ? 400 : Math.max(1, Math.floor((e.exp || 0) * 0.5)));
  });
})();
