(function () {
  // Điều hướng bấm-để-đi: từ dòng nhiệm vụ / thành viên tổ đội, nhân vật tự đi (qua cổng nhiều bản đồ) tới nơi cần đến.
  const G = globalThis.Game, D = G.Data, C = G.Combat;
  const Nav = G.Nav = { cur: null, host: {}, repath: 0 };
  Nav.NPCNAME = { quan_su: 'Quan Sư', tho_ren: 'Thợ Rèn', quan_phoban: 'Quản Phó Bản', chuong_mon: 'Chưởng Môn', chuong_quay: 'Chưởng Quầy', thuong_nhan: 'Thương Nhân', su_gia: 'Sứ Giả Chiến Trường', le_quan: 'Lễ Quan', ruong_chua_do: 'Rương Chứa Đồ' };
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const mname = id => (D.Maps[id] && D.Maps[id].name) || id;
  const say = (t, c) => { if (Nav.host.say) Nav.host.say(t, c); else if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const hops = (p, to) => G.Auto.distance(p.mapId || 'duongchau', to);

  // ---------- tìm đích ----------
  const liveBoss = m => { const b = G.Boss && G.Boss.entity; return b && b.mapId === m.id && b.state !== 'dead' ? { x: b.tile.x, y: b.tile.y } : null; };   // trùm hồi sinh ở chỗ ngẫu nhiên: chỉ đường tới chỗ nó đang đứng
  Nav.npcSpot = function (id) {
    for (const m of Object.values(D.Maps)) { const n = (m.npcs || []).find(x => x.id === id); if (n) return { mapId: m.id, tile: { x: n.x, y: n.y } }; }
    return null;
  };
  Nav.npcTarget = function (id) { const s = Nav.npcSpot(id); return s ? { mapId: s.mapId, tile: s.tile, npcId: id, label: `${Nav.NPCNAME[id] || id} (${mname(s.mapId)})` } : null; };
  // nơi quái `mid` xuất hiện gần người chơi nhất
  Nav.huntTarget = function (p, mid) {
    const def = D.Monsters[mid]; if (!def) return null; let best = null;
    for (const m of Object.values(D.Maps)) for (const s of m.monsterSpawns || []) if (s.monster === mid && !m.dungeon) { const d = hops(p, m.id); if (!best || d < best.d) best = { d, mapId: m.id, tile: { x: s.x, y: s.y } }; }
    return best ? { mapId: best.mapId, tile: best.tile, label: `Khu săn ${def.name} (${mname(best.mapId)})` } : null;
  };
  // bản đồ hợp cấp để luyện: đứng giữa đám quái hợp cấp nhất
  Nav.levelTarget = function (p) {
    const id = G.Auto.bandMap(p), m = D.Maps[id], sp = (m.monsterSpawns || []).slice().sort((a, b) => Math.abs(D.Monsters[a.monster].level - p.level) - Math.abs(D.Monsters[b.monster].level - p.level))[0];
    return { mapId: id, tile: sp ? { x: sp.x, y: sp.y } : null, label: `Luyện cấp ở ${m.name}` };
  };
  const dropSource = (p, item) => {
    let best = null;
    for (const d of Object.values(D.Monsters)) { const dr = d.drops.find(x => x.item === item); if (!dr) continue; const t = Nav.huntTarget(p, d.id); if (t) { const k = hops(p, t.mapId) * 10 - dr.rate; if (!best || k < best.k) best = { k, t }; } }
    return best && best.t;
  };
  // id: mã nhiệm vụ, '_none' (chưa có nhiệm vụ), '_newbie' (nhiệm vụ tân thủ), 'pq:<id>' (nhiệm vụ tổ đội)
  Nav.questTarget = function (p, id) {
    if (id === '_none') return Nav.npcTarget('quan_su');
    if (id === '_newbie') { const next = Object.keys(G.Dialogue.MILESTONES).map(Number).find(l => !p.milestonesClaimed.includes(l)); return next && p.level >= next ? Nav.npcTarget('le_quan') : Nav.levelTarget(p); }
    if (/^pq:/.test(id)) return G.Party && G.Party.navTarget ? G.Party.navTarget(p, id.slice(3)) : null;
    const q = D.Quests[id]; if (!q) return null;
    if (G.Quests.status(p, id) !== 'active') return Nav.npcTarget(q.giver);
    const pr = G.Quests.progress(p, id);
    for (let i = 0; i < q.objectives.length; i++) {
      if (pr[i].done) continue; const o = q.objectives[i]; let t = null;
      if (o.type === 'kill') t = o.monster ? Nav.huntTarget(p, o.monster) : Nav.levelTarget(p);
      else if (o.type === 'collect') t = dropSource(p, o.item);
      else if (o.type === 'visit') t = { mapId: o.map, tile: null, label: `Đi tới ${mname(o.map)}` };
      else if (o.type === 'boss') { const m = Object.values(D.Maps).find(x => x.boss === o.boss); t = m ? { mapId: m.id, tile: liveBoss(m) || m.bossSpawn || m.spawn, label: `${D.Bosses[o.boss].name} (${m.name})` } : null; }
      else if (o.type === 'sect') t = Nav.npcTarget('chuong_mon');
      else if (o.type === 'level') t = Nav.levelTarget(p);
      if (t) return t;
    }
    return Nav.npcTarget(q.giver);
  };

  // ---------- đi ----------
  Nav.goTo = function (S, t) {
    const p = S && S.player; if (!p || !t) return { ok: false, reason: 'none' };
    if (p.dead) return { ok: false, reason: 'dead' };
    if (D.Maps[S.mapId] && D.Maps[S.mapId].dungeon) return { ok: false, reason: 'dungeon' };
    if (t.mapId !== S.mapId && !G.Auto.nextHop(S.mapId, t.mapId)) return { ok: false, reason: 'noroute' };
    Nav.cur = Object.assign({ fails: 0 }, t); Nav.repath = 0; G.Events.emit('navStart', t);
    say(`Đang đi tới: ${t.label || mname(t.mapId)}.`, '#9ad0ff'); return { ok: true };
  };
  const WHY = { dead: 'Bạn đang trọng thương, chưa thể đi.', dungeon: 'Đang ở phó bản, hãy ra khỏi phó bản trước.', noroute: 'Không tìm được đường tới đó.', none: 'Không có nơi để đi.' };
  Nav.goQuest = function (S, id) {
    const t = Nav.questTarget(S.player, id); const r = t ? Nav.goTo(S, t) : { ok: false, reason: 'none' };
    if (!r.ok) say(WHY[r.reason] || 'Không đi được.', '#ffd24a'); return r;
  };
  Nav.cancel = function (why) { if (!Nav.cur) return; const c = Nav.cur; Nav.cur = null; G.Events.emit('navCancelled', { why, target: c }); if (why === 'noroute' || why === 'blocked') say('Không đi tiếp được tới ' + (c.label || 'nơi cần đến') + '.', '#ffd24a'); };
  Nav.active = () => !!Nav.cur;
  const near = d => { for (let r = 0; r < 7; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && G.Map.isWalkable(d.x + dx, d.y + dy)) return { x: d.x + dx, y: d.y + dy }; return d; };
  function arrive(S) {
    const c = Nav.cur, p = S.player; Nav.cur = null; p.path = [];
    say(`Đã tới ${c.label || mname(c.mapId)}.`, '#7be07b'); G.Events.emit('navArrived', { mapId: c.mapId, npcId: c.npcId, label: c.label });
    if (c.npcId && Nav.host.openNpc) Nav.host.openNpc(c.npcId);
  }
  Nav.dest = c => (typeof c.tile === 'function' ? c.tile() : c.tile);
  // điểm để vẽ trên bản đồ nhỏ: cổng kế tiếp nếu còn khác bản đồ, hoặc chính đích
  Nav.waypoint = function (S) {
    const c = Nav.cur; if (!c) return null;
    if (S.mapId !== c.mapId) { const nx = G.Auto.nextHop(S.mapId, c.mapId), pt = nx && D.Maps[S.mapId].portals.find(q => q.to === nx); return pt ? { x: pt.x, y: pt.y } : null; }
    return Nav.dest(c) || null;
  };
  Nav.tick = function (dt, S) {
    const c = Nav.cur; if (!c || !S || !S.player) return; const p = S.player;
    if (p.dead) return Nav.cancel('dead');
    if (Nav.host.busy && Nav.host.busy()) return;
    G.Auto.interrupt(2); C.state.auto = false; C.state.target = null; Nav.repath -= dt;
    if (S.mapId !== c.mapId) {
      const nx = G.Auto.nextHop(S.mapId, c.mapId), pt = nx && D.Maps[S.mapId].portals.find(q => q.to === nx); if (!pt) return Nav.cancel('noroute');
      if (!p.path.length || Nav.repath <= 0) { Nav.repath = 1.5; p.setPath(G.Map.findPath(p.tile, pt)); }
      return;
    }
    const d = Nav.dest(c); if (!d) return arrive(S);
    if (cheb(p.tile, d) <= (c.npcId ? 2 : (c.reach || 2))) return arrive(S);
    if (!p.path.length || Nav.repath <= 0) {
      Nav.repath = 1.5; let path = G.Map.findPath(p.tile, G.Map.isWalkable(d.x, d.y) ? d : near(d));
      if (c.npcId && path.length > 1) path = path.slice(0, -1);
      if (!path.length) { if (++c.fails >= 3) Nav.cancel('blocked'); return; }
      p.setPath(path);
    }
  };
})();
