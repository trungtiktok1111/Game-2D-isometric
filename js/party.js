(function () {
  // Tổ đội thật: đồng đội đi theo, cùng đánh quái chia EXP, cùng làm nhiệm vụ chung (nhiệm vụ tổ đội).
  const G = globalThis.Game, D = G.Data, U = G.Util, E = G.Entities, C = G.Combat;
  const Pt = G.Party = { MAX: 4, RANGE: 16, HIT_CD: 1.4, SHARE: 0.5, BONUS: 0.1, BONUS_CAP: 0.4, LEVEL_GAP: 8 };
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c || '#7be0c8'); };
  const chat = (name, text) => { if (G.Chat && G.Chat.post) G.Chat.post('tonghop', name, text, { color: '#7be0c8' }); };
  const mname = id => (D.Maps[id] && D.Maps[id].name) || id;
  const player = () => G.Main && G.Main.state && G.Main.state.player;
  const today = () => G.Quests.today();
  Pt.WHY = { empty: 'Hãy gõ tên người cần mời.', self: 'Bạn không thể tự mời chính mình.', already: 'Người này đã ở trong tổ đội rồi.', full: 'Tổ đội đã đủ 5 người.', faction: 'Người này khác phe nên không chịu vào đội.', notfound: 'Không thấy hiệp khách này trong bản đồ hiện tại.' };

  // ---------- nhiệm vụ tổ đội: phần thưởng tính theo cấp bạn × số người trong đội ----------
  D.PartyQuests = {
    pq_kill: { id: 'pq_kill', name: 'Đồng Đội Trừ Hại', type: 'kill', need: 60, minLevel: 5, exp: 300, luong: 200, items: [['hp_potion', 5]], desc: 'Cùng tổ đội tiêu diệt 60 quái bất kỳ. Quái do bạn hay đồng đội hạ đều được tính. Làm lại được mỗi ngày.' },
    pq_boss: { id: 'pq_boss', name: 'Cùng Hạ Trùm', type: 'boss', need: 1, minLevel: 20, exp: 1500, luong: 800, items: [['huyen_tinh', 3]], desc: 'Cùng tổ đội hạ một trùm bất kỳ (bạn phải góp sức gây sát thương). Làm lại được mỗi ngày.' },
    pq_dungeon: { id: 'pq_dungeon', name: 'Cùng Vượt Phó Bản', type: 'dungeon', need: 1, minLevel: 20, exp: 1000, luong: 600, items: [['ruong_dong_sat', 1]], desc: 'Cùng tổ đội vượt qua một phó bản (hỏi Quản Phó Bản). Làm lại được mỗi ngày.' },
  };
  const QLABEL = { kill: 'Cùng tổ đội diệt quái', boss: 'Cùng tổ đội hạ trùm', dungeon: 'Cùng tổ đội vượt phó bản' };

  // ---------- trạng thái ----------
  Pt.fresh = () => ({ members: [], formed: false, quest: null, done: {} });
  const st = p => p.party || (p.party = Pt.fresh());
  Pt.state = st;
  Pt.members = p => st(p).members;
  Pt.size = p => 1 + st(p).members.length;
  Pt.find = (p, name) => { const q = String(name == null ? '' : name).toLowerCase(); return st(p).members.find(m => m.name.toLowerCase() === q) || null; };
  Pt.sanitize = function (raw) {
    const o = Pt.fresh(); if (!raw || typeof raw !== 'object') return o;
    o.formed = raw.formed === true; const seen = new Set();
    for (const m of Array.isArray(raw.members) ? raw.members : []) {
      if (!m || typeof m !== 'object' || typeof m.name !== 'string' || !m.name || seen.has(m.name) || o.members.length >= Pt.MAX) continue; seen.add(m.name);
      const lv = Math.floor(Number(m.level)), t = m.tile && Number.isFinite(m.tile.x) && Number.isFinite(m.tile.y) ? { x: Math.floor(m.tile.x), y: Math.floor(m.tile.y) } : { x: 25, y: 25 };
      o.members.push({ name: m.name.slice(0, 24), level: U.clamp(lv > 0 ? lv : 10, 1, 99), faction: m.faction === 'Kim' ? 'Kim' : 'Tong', guild: G.Guild.GUILDS.some(g => g.name === m.guild) ? m.guild : null, rank: G.Guild.RANKS.includes(m.rank) ? m.rank : null, sect: m.sect && D.Sects[m.sect] ? m.sect : null, mapId: D.Maps[m.mapId] ? m.mapId : 'duongchau', tile: t, eta: 0 });
    }
    const q = raw.quest; if (q && typeof q === 'object' && D.PartyQuests[q.id]) o.quest = { id: q.id, progress: U.clamp(Math.floor(Number(q.progress)) || 0, 0, D.PartyQuests[q.id].need) };
    if (raw.done && typeof raw.done === 'object') for (const id of Object.keys(D.PartyQuests)) if (typeof raw.done[id] === 'string') o.done[id] = raw.done[id];
    return o;
  };

  // ---------- thực thể đồng đội ----------
  class PartyBot extends E.Bot { update(dt) { Pt.ai(this, dt, G.Main && G.Main.state); } }
  const WALK = (p, i) => { const off = [[-2, 1], [1, -2], [-2, -1], [2, 1]][i % 4]; return { x: p.tile.x + off[0], y: p.tile.y + off[1] }; };
  function spot(S, i) { // ô đi được gần người chơi
    const p = S.player, w = WALK(p, i);
    for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const t = { x: w.x + dx, y: w.y + dy }; if (Math.max(Math.abs(dx), Math.abs(dy)) === r && G.Map.isWalkable(t.x, t.y) && !(t.x === p.tile.x && t.y === p.tile.y)) return t; }
    return { x: p.tile.x, y: p.tile.y };
  }
  Pt.entity = (S, name) => (S.bots || []).find(b => b.isParty && b.name === name) || null;
  Pt.spawn = function (S, m, tile) {
    const idx = Math.max(0, st(S.player).members.indexOf(m)); let old = (S.bots || []).filter(b => b.name === m.name);
    for (const b of old) S.bots.splice(S.bots.indexOf(b), 1);
    const t = tile || spot(S, idx);
    const e = new PartyBot({ name: m.name, level: m.level, faction: m.faction, guild: m.guild, rank: m.rank, tile: t });
    Object.assign(e, { isParty: true, member: m, sect: m.sect, cd: 0.6 + idx * 0.2, repath: 0, tgt: null, slot: idx }); e.mounted = false; e.state = 'stand';
    S.bots.push(e); m.mapId = S.mapId; m.tile = { x: t.x, y: t.y }; m.eta = 0; return e;
  };
  function drop(S, name) { const i = (S.bots || []).findIndex(b => b.isParty && b.name === name); if (i >= 0) S.bots.splice(i, 1); }
  function memberFrom(pr, S) { return { name: pr.name, level: pr.level, faction: pr.faction, guild: pr.guild, rank: pr.rank, sect: pr.sect || null, mapId: S.mapId, tile: { x: pr.tile.x, y: pr.tile.y }, eta: 0 }; }

  Pt.invite = function (p, name, S) {
    S = S || (G.Main && G.Main.state); const q = String(name == null ? '' : name).trim();
    if (!q) return { ok: false, reason: 'empty' };
    if (q.toLowerCase() === p.name.toLowerCase()) return { ok: false, reason: 'self' };
    if (Pt.find(p, q)) return { ok: false, reason: 'already' };
    if (st(p).members.length >= Pt.MAX) return { ok: false, reason: 'full' };
    const pr = S && G.CharInfo.profile(q, S); if (!pr || pr.kind !== 'bot') return { ok: false, reason: 'notfound' };
    if (pr.faction !== p.faction) return { ok: false, reason: 'faction' };
    const m = memberFrom(pr, S); m.level = Math.max(m.level, p.level - Pt.LEVEL_GAP); st(p).members.push(m); st(p).formed = true;
    Pt.spawn(S, m, pr.tile); say(`${m.name} (Lv${m.level}) đã vào tổ đội.`);
    chat(m.name, U.pick(['Chào cả đội, mình vào đội nhé!', 'Cùng cày nào!', 'Sẵn sàng rồi, đi thôi!', 'Có đội là vui rồi!'])); G.Events.emit('partyChanged', {});
    return { ok: true, member: m };
  };
  Pt.kick = function (p, name, S) {
    S = S || (G.Main && G.Main.state); const m = Pt.find(p, name); if (!m) return { ok: false, reason: 'notfound' };
    st(p).members.splice(st(p).members.indexOf(m), 1); if (S) drop(S, m.name); say(`${m.name} đã rời tổ đội.`); G.Events.emit('partyChanged', {}); return { ok: true };
  };
  Pt.leave = function (p, S) {
    S = S || (G.Main && G.Main.state); const s = st(p); const names = s.members.map(m => m.name); s.members = []; s.formed = true;
    if (S) for (const n of names) drop(S, n); if (names.length) say('Bạn đã rời tổ đội.'); G.Events.emit('partyChanged', {}); return { ok: true, left: names.length };
  };
  // lần đầu: gom sẵn tối đa 4 người cùng bang/cùng phe trong bản đồ (như bảng tổ đội trước đây)
  Pt.autoForm = function (p, S) {
    const s = st(p); if (s.formed) return 0; let n = 0;
    for (const b of G.Guild.party(p, S.bots).slice(0, Pt.MAX)) if (Pt.invite(p, b.name, S).ok) n++;
    s.formed = true; return n;
  };
  // sau khi dựng xong bản đồ mới: bot trùng tên bị gỡ; đồng đội đến sau vài giây
  Pt.onMapLoad = function (p, S) {
    const md = D.Maps[S.mapId]; if (!st(p).formed && !(md && md.dungeon)) Pt.autoForm(p, S);
    const names = new Set(st(p).members.map(m => m.name));
    for (let i = S.bots.length - 1; i >= 0; i--) if (names.has(S.bots[i].name) && !S.bots[i].isParty) S.bots.splice(i, 1);
    st(p).members.forEach((m, i) => { drop(S, m.name); if (m.mapId === S.mapId) { m.eta = 0; Pt.spawn(S, m); } else m.eta = 1.5 + 1.2 * i; });
  };
  Pt.tick = function (dt, S) {
    const p = S && S.player; if (!p || !p.party) return;
    for (const m of p.party.members) if (m.eta > 0) { m.eta -= dt; if (m.eta <= 0) { m.eta = 0; Pt.spawn(S, m); } }
  };
  Pt.where = function (p, m, S) {
    const ent = Pt.entity(S, m.name);
    if (ent && !(m.eta > 0)) return G.CharInfo.whereHere(S, ent.tile);
    if (m.eta > 0) return { mapId: m.mapId, mapName: mname(m.mapId), tile: m.tile, here: false, dist: null, eta: Math.ceil(m.eta), status: `Đang di chuyển tới ${mname(S.mapId)} (còn khoảng ${Math.ceil(m.eta)} giây)` };
    return { mapId: m.mapId, mapName: mname(m.mapId), tile: m.tile, here: m.mapId === S.mapId, dist: m.mapId === S.mapId ? cheb(S.player.tile, m.tile) : null, status: m.mapId === S.mapId ? 'Cùng bản đồ với bạn' : 'Đang ở bản đồ khác' };
  };

  // ---------- chiến đấu ----------
  Pt.hitDamage = L => Math.max(1, Math.round((3 + L * 2.2) * (0.9 + U.rand() * 0.2)));
  Pt.present = S => { const p = S && S.player; return !p || !p.party ? [] : (S.bots || []).filter(b => b.isParty && b.member && !(b.member.eta > 0) && cheb(b.tile, p.tile) <= Pt.RANGE); };
  Pt.expMult = S => 1 + Math.min(Pt.BONUS_CAP, Pt.BONUS * Pt.present(S).length);
  function pickTarget(S, ent) {
    const p = S.player, ok = m => m && !m.isBoss && m.state !== 'dead' && m.hp > 0 && cheb(m.tile, p.tile) <= 10;
    if (ok(C.state.target)) return C.state.target;
    let best = null, bd = 1e9; for (const m of S.monsters || []) if (ok(m)) { const d = cheb(m.tile, ent.tile); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  const RING = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]];
  function approach(S, ent, t) { // ô sát quái, mỗi người một ô riêng
    const taken = new Set((S.bots || []).filter(b => b.isParty && b !== ent).map(b => b.tile.x + ',' + b.tile.y));
    for (let k = 0; k < 8; k++) { const o = RING[(ent.slot * 2 + k) % 8], x = t.tile.x + o[0], y = t.tile.y + o[1]; if (G.Map.isWalkable(x, y) && !taken.has(x + ',' + y)) return { x, y }; }
    return t.tile;
  }
  Pt.memberKill = function (S, ent, mon) { if (C.state.target === mon) C.state.target = null; C.killMonster(S, mon, { by: ent.name, share: Pt.SHARE }); };
  Pt.ai = function (ent, dt, S) {
    const p = S && S.player; if (!p) return;
    ent.fx = Math.max(0, ent.fx - dt); ent.cd -= dt; ent.repath -= dt; ent.member.tile = { x: ent.tile.x, y: ent.tile.y }; ent.member.mapId = S.mapId;
    const B = G.Boss && G.Boss.entity; if (B && B.mapId === S.mapId && B.state !== 'dead' && cheb(B.tile, p.tile) <= 24) { if (ent.path.length) ent.step(dt); return; } // đánh boss do bossfight điều khiển
    const dp = cheb(ent.tile, p.tile);
    if (dp > 22) { ent.teleport(spot(S, ent.slot)); ent.path = []; return; }
    const base = Math.max(4, p.speed || 4); let t = ent.tgt;
    if (!t || t.state === 'dead' || t.hp <= 0 || cheb(t.tile, p.tile) > 12) t = ent.tgt = pickTarget(S, ent);
    if (t) {
      const d = cheb(ent.tile, t.tile), stacked = (S.bots || []).some(b => b.isParty && b !== ent && b.slot < ent.slot && b.tile.x === ent.tile.x && b.tile.y === ent.tile.y);
      if (d <= 1 && !stacked) {
        ent.path = []; ent.state = 'fight'; ent.facing = Math.atan2(t.tile.y - ent.tile.y, t.tile.x - ent.tile.x);
        if (ent.cd <= 0) {
          ent.cd = Pt.HIT_CD; ent.fx = 0.6; const dmg = Pt.hitDamage(ent.member.level);
          G.Events.emit('damage', { target: t, amount: dmg, crit: false, hit: true, skill: null, source: ent });
          if (t.takeDamage(dmg)) { ent.tgt = null; Pt.memberKill(S, ent, t); }
        }
        return;
      }
      ent.speed = base * 1.15; ent.state = 'walk';
      if (ent.repath <= 0 || !ent.path.length) { ent.repath = 0.6; const path = G.Map.findPath(ent.tile, approach(S, ent, t)); if (path.length) ent.setPath(path); }
      ent.step(dt); return;
    }
    if (dp > 3) {
      ent.speed = base * (dp > 8 ? 1.35 : 1.1); ent.state = 'walk';
      if (ent.repath <= 0 || !ent.path.length) { ent.repath = 0.8; const path = G.Map.findPath(ent.tile, spot(S, ent.slot)); if (path.length) ent.setPath(path); }
      ent.step(dt); return;
    }
    if (ent.path.length) { ent.step(dt); return; }
    ent.state = 'stand';
  };

  // ---------- nhiệm vụ tổ đội ----------
  const def = id => D.PartyQuests[id];
  Pt.questStatus = function (p, id) {
    const s = st(p); if (!def(id)) return 'unknown';
    if (s.quest && s.quest.id === id) return s.quest.progress >= def(id).need ? 'ready' : 'active';
    return s.done[id] === today() ? 'done' : 'available';
  };
  Pt.questList = p => Object.keys(D.PartyQuests).map(id => ({ id, name: def(id).name, status: Pt.questStatus(p, id), minLevel: def(id).minLevel })).filter(x => x.status !== 'done');
  Pt.questAccept = function (p, id) {
    const s = st(p), q = def(id); if (!q) return { ok: false, reason: 'unknown' };
    if (s.done[id] === today()) return { ok: false, reason: 'doneToday' };
    if (s.quest) return { ok: false, reason: 'active' };
    if (p.level < q.minLevel) return { ok: false, reason: 'level' };
    if (!s.members.length) return { ok: false, reason: 'size' };
    s.quest = { id, progress: 0 }; say(`Đã nhận nhiệm vụ tổ đội: ${q.name}.`, '#ffd24a'); G.Events.emit('questChanged', { id });
    const m = U.pick(s.members); chat(m.name, U.pick(['Cùng làm nào!', 'Nhiệm vụ này dễ thôi, đi nào!', 'Có đội là xong nhanh.']));
    return { ok: true };
  };
  Pt.questAbandon = function (p) { const s = st(p); if (!s.quest) return { ok: false, reason: 'none' }; s.quest = null; G.Events.emit('questChanged', {}); return { ok: true }; };
  Pt.questProgress = function (p) {
    const s = st(p), q = s.quest && def(s.quest.id); if (!q) return null; const cur = s.quest.progress, ready = cur >= q.need;
    return { id: q.id, name: q.name, cur, need: q.need, ready, text: ready ? 'Hoàn thành, hãy gặp Quan Sư trả nhiệm vụ.' : `${QLABEL[q.type]} (${cur}/${q.need})` + (s.members.length ? '' : ' — cần có đồng đội trong tổ đội') };
  };
  Pt.questReward = (p, q) => { const f = 1 + 0.25 * (Pt.size(p) - 1); return { exp: Math.round(q.exp * p.level * f), luong: Math.round(q.luong * p.level * f), items: q.items || [] }; };
  Pt.questTurnIn = function (p) {
    const s = st(p), q = s.quest && def(s.quest.id); if (!q) return { ok: false, reason: 'none' };
    if (s.quest.progress < q.need) return { ok: false, reason: 'notReady' };
    const r = Pt.questReward(p, q), snap = JSON.stringify(p.inventory);
    for (const [item, n] of r.items) if (!G.Inventory.add(p, item, n)) { p.inventory = JSON.parse(snap); return { ok: false, reason: 'bagFull' }; }
    G.Economy.earn(p, 'luong', r.luong); p.gainExp(r.exp); s.done[q.id] = today(); s.quest = null;
    say(`Hoàn thành nhiệm vụ tổ đội ${q.name}: +${r.exp} EXP, +${r.luong} Ngân Lượng (thưởng theo ${Pt.size(p)} người).`, '#7be07b'); G.Events.emit('questChanged', { id: q.id, done: true });
    if (s.members.length) { const m = U.pick(s.members); chat(m.name, U.pick(['Xong rồi, giỏi lắm cả đội!', 'Làm chung nhanh thật!', 'Hẹn hôm sau làm tiếp nhé!'])); }
    return { ok: true, reward: r };
  };
  Pt.tracked = p => { const q = Pt.questProgress(p); return q ? [{ id: 'pq:' + q.id, name: '[Tổ Đội] ' + q.name, ready: q.ready, text: q.text }] : []; };
  Pt.navTarget = function (p, id) {
    const q = def(id); if (!q) return null; if (Pt.questStatus(p, id) !== 'active') return G.Nav.npcTarget('quan_su');
    if (q.type === 'dungeon') return G.Nav.npcTarget('quan_phoban');
    if (q.type === 'boss') { let best = null; for (const m of G.Auto.bossMaps()) { const d = G.Auto.distance(p.mapId || 'duongchau', m.id); if (!best || d < best.d) best = { d, m }; } return best ? { mapId: best.m.id, tile: best.m.bossSpawn || best.m.spawn, label: `${D.Bosses[best.m.boss].name} (${best.m.name})` } : null; }
    return G.Nav.levelTarget(p);
  };
  function bump(type) {
    const p = player(); if (!p || !p.party) return; const s = p.party, q = s.quest && def(s.quest.id);
    if (!q || q.type !== type || !s.members.length || s.quest.progress >= q.need) return; s.quest.progress++; G.Events.emit('questChanged', {});
  }
  G.Events.on('monsterKilled', e => { if (e && e.monster && !e.monster.isBoss) bump('kill'); });
  G.Events.on('bossKilled', e => { const p = player(); if (p && e && e.contributions && e.contributions[p.name] > 0) bump('boss'); });
  G.Events.on('dungeonCleared', () => bump('dungeon'));
  // đồng đội luyện cùng bạn: không bao giờ chậm hơn 8 cấp
  G.Events.on('levelup', () => {
    const p = player(); if (!p || !p.party) return;
    for (const m of p.party.members) { m.level = Math.max(m.level, p.level - Pt.LEVEL_GAP); const S = G.Main.state, e = Pt.entity(S, m.name); if (e) { e.level = m.level; e.hp = e.maxHp = 100 + m.level * 20; } }
  });
})();
