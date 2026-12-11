(function () {
  const G = globalThis.Game, D = G.Data;
  const Q = G.Quests = { today: () => new Date().toISOString().slice(0, 10) };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const def = id => D.Quests[id];
  const fresh = () => ({ done: [], active: {}, daily: {} });
  Q.fresh = fresh;
  const st = p => { const s = p.quests || (p.quests = fresh()); if (G.Daily) G.Daily.sync(p, s); return s; };
  const doneToday = (p, id) => st(p).daily[id] === Q.today();

  Q.status = function (p, id) {
    const q = def(id); if (!q) return 'unknown'; const s = st(p);
    if (s.active[id]) return objectives(p, id).every(o => o.done) ? 'ready' : 'active';
    if (q.daily) { if (doneToday(p, id)) return 'done'; } else if (s.done.includes(id)) return 'done';
    if (q.after && !s.done.includes(q.after)) return 'locked';
    if (q.sect && p.sect !== q.sect) return 'locked';
    return 'available';
  };
  const label = (o) => o.type === 'kill' ? `Tiêu diệt ${o.monster ? D.Monsters[o.monster].name : 'quái bất kỳ'}` : o.type === 'collect' ? `Có ${D.Items[o.item].name}` : o.type === 'visit' ? `Đến ${D.Maps[o.map].name}` : o.type === 'sect' ? 'Gia nhập môn phái' : o.type === 'boss' ? `Hạ ${D.Bosses[o.boss].name}` : `Đạt cấp ${o.n}`;
  function objectives(p, id) {
    const q = def(id), rec = st(p).active[id];
    return q.objectives.map((o, i) => {
      let cur = 0, need = o.n || 1;
      if (o.type === 'kill' || o.type === 'visit' || o.type === 'boss') cur = Math.min(need, rec ? (rec.progress[i] || 0) : 0);
      else if (o.type === 'collect') cur = Math.min(need, G.Inventory ? G.Inventory.count(p, o.item) : 0);
      else if (o.type === 'level') cur = Math.min(need, p.level);
      else if (o.type === 'sect') cur = p.sect ? 1 : 0;
      return { label: label(o), cur, need, done: cur >= need };
    });
  }
  Q.progress = objectives;
  Q.accept = function (p, id) {
    const q = def(id); if (!q) return { ok: false, reason: 'unknown' }; const s = st(p), cur = Q.status(p, id);
    if (cur === 'active' || cur === 'ready') return { ok: false, reason: 'active' };
    if (cur === 'done') return { ok: false, reason: q.daily ? 'doneToday' : 'done' };
    if (cur === 'locked') return { ok: false, reason: 'locked' };
    if (p.level < q.minLevel) return { ok: false, reason: 'level' };
    if (q.needSect && !p.sect) return { ok: false, reason: 'sect' };
    s.active[id] = { progress: q.objectives.map(() => 0) }; if (q.daily && G.Daily) s.active[id].def = G.Daily.snapshot(id); say(`Đã nhận nhiệm vụ: ${q.name}.`, '#ffd24a'); G.Events.emit('questChanged', { id }); return { ok: true };
  };
  Q.abandon = function (p, id) { const s = st(p); if (!s.active[id]) return { ok: false, reason: 'notActive' }; delete s.active[id]; G.Events.emit('questChanged', { id }); return { ok: true }; };
  Q.turnIn = function (p, id) {
    const s = st(p); if (!s.active[id]) return { ok: false, reason: 'notActive' };
    if (Q.status(p, id) !== 'ready') return { ok: false, reason: 'notReady' };
    const q = def(id), r = q.reward, snap = JSON.stringify(p.inventory);
    for (const o of q.objectives) if (o.type === 'collect') { let left = o.n; while (left > 0) { const i = G.Inventory.findItem(p, o.item); if (i < 0) break; const take = Math.min(left, p.inventory[i].qty); G.Inventory.remove(p, i, take); left -= take; } }
    for (const [item, n] of r.items || []) if (!G.Inventory.add(p, item, n)) { p.inventory = JSON.parse(snap); return { ok: false, reason: 'bagFull' }; }
    G.Economy.earn(p, 'luong', r.luong); if (r.kimBinh) G.Economy.earn(p, 'kimBinh', r.kimBinh); p.gainExp(r.exp);
    delete s.active[id]; if (q.daily) s.daily[id] = Q.today(); else s.done.push(id);
    say(`Hoàn thành nhiệm vụ ${q.name}: +${r.exp} EXP, +${r.luong} Ngân Lượng.`, '#7be07b'); G.Events.emit('questChanged', { id, done: true }); return { ok: true, reward: r };
  };
  // Danh sách để hiển thị ở HUD: nhiệm vụ đang làm + dòng tiến độ.
  Q.tracked = p => Object.keys(st(p).active).filter(def).map(id => {
    const ob = objectives(p, id), ready = ob.every(o => o.done);
    return { id, name: def(id).name, ready, text: ready ? 'Hoàn thành, hãy gặp Quan Sư trả nhiệm vụ.' : ob.filter(o => !o.done).map(o => `${o.label} (${o.cur}/${o.need})`).join('; ') };
  });
  // Chuỗi nhiệm vụ lấy từ NPC, theo thứ tự hiển thị.
  Q.offered = (p, giver) => Object.keys(D.Quests).filter(id => (def(id).giver === giver || (def(id).alt || []).includes(giver)) && Q.status(p, id) !== 'locked' && Q.status(p, id) !== 'done');
  // Gỡ id nhiệm vụ lạ và dữ liệu sai khi đọc file lưu.
  Q.sanitize = function (raw) {
    const o = fresh(); if (!raw || typeof raw !== 'object') return o;
    if (Array.isArray(raw.done)) o.done = raw.done.filter(id => def(id) && !def(id).daily);
    if (raw.active && typeof raw.active === 'object') for (const id of Object.keys(raw.active)) { const r = raw.active[id]; if (!def(id) || !r || !Array.isArray(r.progress)) continue; if (def(id).daily) { if (!G.Daily || !G.Daily.valid(r.def)) continue; o.active[id] = { progress: r.def.objectives.map((_, i) => (r.progress[i] >= 0 ? Math.floor(r.progress[i]) : 0)), def: JSON.parse(JSON.stringify(r.def)) }; } else o.active[id] = { progress: def(id).objectives.map((_, i) => (r.progress[i] >= 0 ? Math.floor(r.progress[i]) : 0)) }; }
    if (raw.daily && typeof raw.daily === 'object') for (const id of Object.keys(raw.daily)) if (def(id) && def(id).daily && typeof raw.daily[id] === 'string') o.daily[id] = raw.daily[id];
    return o;
  };

  const player = () => G.Main && G.Main.state && G.Main.state.player;
  function bump(p, fn) {
    const s = st(p); let changed = false;
    for (const id of Object.keys(s.active)) def(id).objectives.forEach((o, i) => { const rec = s.active[id]; if (fn(o)) { const need = o.n || 1; if ((rec.progress[i] || 0) < need) { rec.progress[i] = (rec.progress[i] || 0) + 1; changed = true; } } });
    if (changed) G.Events.emit('questChanged', {});
  }
  G.Events.on('monsterKilled', e => { const p = player(); if (!p || !e.monster || e.monster.isBoss) return; const mid = e.monster.def && e.monster.def.id; bump(p, o => o.type === 'kill' && (!o.monster || o.monster === mid)); });
  G.Events.on('mapEntered', e => { const p = player(); if (p) bump(p, o => o.type === 'visit' && o.map === e.map); });
  G.Events.on('bossKilled', e => { const p = player(); if (!p || !e.boss || !e.contributions || !(e.contributions[p.name] > 0)) return; const bid = e.boss.def && e.boss.def.id; bump(p, o => o.type === 'boss' && o.boss === bid); });
})();
