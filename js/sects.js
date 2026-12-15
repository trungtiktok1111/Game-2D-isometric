(function () {
  const G = globalThis.Game;
  const S = G.Sects = { MINLV: 10, CHANGE_COST: 10000 };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  S.passive = p => { const s = p && p.sect && G.Data.Sects[p.sect]; return Object.assign({ hpPct: 0, mpPct: 0, dmgPct: 0 }, (s && s.passive) || {}); };
  S.applyHeal = (p, frac) => { p.hp = Math.min(p.maxHp(), p.hp + p.maxHp() * frac); };
  // Xóa kỹ năng của môn phái cũ, hoàn lại điểm kỹ năng và gỡ khỏi thanh kỹ năng.
  function dropSectSkills(p) {
    for (const id of Object.keys(p.learnedSkills)) { const s = G.Data.Skills[id]; if (s && s.sect) { p.skillPoints += p.learnedSkills[id]; delete p.learnedSkills[id]; } }
    p.skillBar = p.skillBar.map(id => (id && G.Data.Skills[id] && G.Data.Skills[id].sect ? null : id));
  }
  // vào phái: tặng một binh khí tập võ cho mỗi lộ tuyến (nếu chưa có loại đó), tay không / cầm binh khí phái không dùng thì cầm luôn món của lộ tuyến đầu
  S.giveStarters = function (p, sd) {
    const I = G.Data.Items, owned = new Set(p.inventory.filter(Boolean).concat(p.equipment.weapon ? [p.equipment.weapon] : []).map(x => I[x.id] && I[x.id].wtype));
    for (const r of sd.routes || []) {
      if (r.kind !== 'weapon' || owned.has(r.weapon)) continue; owned.add(r.weapon);
      const it = Object.values(I).find(i => i.type === 'weapon' && i.wtype === r.weapon && i.reqLevel <= 1); if (!it || !G.Inventory.add(p, it.id, 1)) continue;
      const held = p.equipment.weapon && I[p.equipment.weapon.id], fits = held && sd.routes.some(x => x.weapon === held.wtype);
      if (!fits) G.Inventory.equip(p, G.Inventory.findItem(p, it.id));   // tay không hoặc đang cầm binh khí phái này không dùng: cầm luôn món tập võ
    }
  };
  S.join = function (p, id) {
    const sd = G.Data.Sects[id]; if (!sd) return { ok: false, reason: 'unknown' };
    if (p.level < S.MINLV) return { ok: false, reason: 'level' };
    if (p.sect === id) return { ok: false, reason: 'already' };
    const changed = !!p.sect;
    if (changed) { if (!G.Economy.spend(p, 'luong', S.CHANGE_COST)) return { ok: false, reason: 'money' }; dropSectSkills(p); }
    p.sect = id; S.giveStarters(p, sd); p.hp = Math.min(p.hp, p.maxHp()); say(`Bạn đã ${changed ? 'đổi sang' : 'gia nhập'} môn phái ${sd.name}.`, '#ffcf5a');
    G.Events.emit('sectJoined', { sect: id, changed }); return { ok: true, changed };
  };
})();
