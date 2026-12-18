(function () {
  // Vòng lặp chính, input, chuyển bản đồ, nối các module và công cụ Debug.
  const G = globalThis.Game, U = G.Util, H = G.HUD, P = G.Panels, R = G.Render, C = G.Combat, Cam = G.Camera;
  const M = G.Main = { state: { player: null, monsters: [], bots: [], drops: [], npcs: [], mapId: 'duongchau', changeMap: null }, loading: false, frames: 0, suppressSave: false, started: false };
  const S = M.state;
  const say = (t, c) => H.toast(t, c);
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const NPCNAME = G.Nav.NPCNAME;
  let canvas, g, dpr = 1, last = 0, mark = null, pendingNpc = null, portalCd = 0, hoverDirty = false, hoverPos = null;

  // ---------- thế giới ----------
  function walkableNear(x, y) {
    for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (G.Map.positionFreeOnMap(G.Map.current,{x:x+dx,y:y+dy})) return { x: x + dx, y: y + dy };
    return null;
  }
  function spawnMonsters(md) {
    const out = [];
    for (const sp of md.monsterSpawns || []) {
      const def = G.Data.Monsters[sp.monster]; if (!def) continue;
      for (let i = 0; i < sp.count; i++) { const t = walkableNear(sp.x + U.randInt(-4, 4), sp.y + U.randInt(-4, 4)); if(t) out.push(new G.Entities.Monster(def, t.x, t.y)); }
    }
    if (G.MobTier) for (const e of md.edMobs || []) for (const m of G.MobTier.spawn(e, md.id)) out.push(m);   // quái đặt từ kho tài nguyên (thường / Boss / Boss thế giới)
    return out;
  }
  // chỉnh sửa bản đồ vừa thêm / xóa / dời quái: dựng lại riêng phần quái đặt từ kho trên bản đồ đang đứng
  M.syncEditMobs = function () { const md = G.Map.current; if (!md || md.id !== S.mapId || !G.MobTier) return; S.monsters = S.monsters.filter(m => !m.edKey); for (const e of md.edMobs || []) for (const m of G.MobTier.spawn(e, md.id)) S.monsters.push(m); };
  function mkNpc(n) {
    return { isNpc: true, npcId: n.id, name: NPCNAME[n.id] || n.id, level: 99, hp: 1, maxHp: 1, tile: { x: n.x, y: n.y }, pos: { x: n.x, y: n.y }, path: [], facing: 2, mounted: false, faction: 'Tong' };
  }
  // Online: đổi bản đồ phải được máy chủ cho phép (cổng, phụ bản, về thành); máy chủ trả vị trí và người chơi trong bản đồ mới.
  const TRAVEL_WHY = { not_near_portal: 'Hãy đến gần cổng dịch chuyển rồi hãy đi.', too_often: 'Bạn vừa về thành, hãy đợi vài giây.', invalid: 'Không thể đến nơi này.', level: 'Chưa đủ cấp để vào nơi này.', sect: 'Nơi này chỉ dành cho đệ tử môn phái tương ứng.', closed: 'Mất kết nối máy chủ.', offline: 'Mất kết nối máy chủ.', timeout: 'Máy chủ không trả lời.' };
  let pendingVia = null;   // 'tele' | 'scroll': lần đổi bản đồ tới là dịch chuyển bằng lệnh bài/phù, không qua cổng
  function changeOnline(id, tile, done) {
    const O = G.Online, md = G.Data.Maps[id]; if (O.busy) { if (done) done(); return; }
    const via = pendingVia; pendingVia = null; O.busy = true; O.flushPos(S.player);
    G.Net.request(md.dungeon || md.battleground ? 'instance' : 'travel', md.dungeon || md.battleground ? { map: id } : via ? { to: id, via: 'tele' } : { to: id }, r => {
      O.busy = false;
      if (!r.ok) {
        if (via === 'scroll') G.Inventory.add(S.player, 'hoi_thanh_phu', 1); if (via) G.Travel.reset();
        say(TRAVEL_WHY[r.err] || 'Không thể sang bản đồ này.', '#ff6a5a'); portalCd = 1.5; if (md.dungeon && G.Dungeon.state && !G.Dungeon.state.entered) G.Dungeon.state = null;
        if (done) done(); return;
      }
      O.setPlayers(r.players); O.resetPos(); loadMap(id, { x: r.me.x, y: r.me.y }, done, true);
    });
  }
  function loadMap(id, tile, done, granted) {
    const md = G.Data.Maps[id], p = S.player; if (!md) { if (done) done(); return; }
    if (M.online && !granted) return changeOnline(id, tile, done);
    if (G.PvP.state.active) G.PvP.stop(true); // rời chiến trường giữa chừng = bỏ cuộc
    if (tile && !(tile.x >= 0 && tile.y >= 0 && tile.x < md.w && tile.y < md.h)) tile = null;   // chỗ đứng đã lưu nằm ngoài bản đồ (bản đồ bị thu nhỏ): về điểm vào
    G.PvP.reset(); G.Map.load(id); S.mapId = id; p.mapId = id; const q=tile || md.spawn, safe=G.Map.positionFreeOnMap(md,q)?q:walkableNear(Math.round(q.x),Math.round(q.y)); p.teleport(safe || md.spawn); p.path = [];
    if (G.AnimalSprites) G.AnimalSprites.preloadMap(md);
    S.drops = []; S.monsters = spawnMonsters(md); S.edRev = md.edRev; S.npcs = (md.npcs || []).map(mkNpc);
    G.Boss.spawn(id, true); if (G.Boss.entity && G.Boss.entity.mapId === id) S.monsters.push(G.Boss.entity);
    S.bots = M.online ? G.Online.remotes : md.dungeon ? [] : G.Guild.spawnBots(22, id, G.Party.members(p).map(m => m.name)); G.Party.onMapLoad(p, S); G.Chat.bind(p, S.bots, id);
    Object.assign(C.state, { target: null, wpIndex: 0, waypoints: [], deadWait: 0 }); C.ctx = S;
    Cam.follow(p.pos); R.clearFx(); G.FX.clear(); pendingNpc = null; G.Events.emit('mapEntered', { map: id }); mark = null; portalCd = 1.5;
    P.refreshAll(); if (done) done();
  }
  S.changeMap = id => loadMap(id);
  // chỉnh sửa bản đồ: đổi cỡ / đổi tên / xóa bãi quái có sẵn → nạp lại bản đồ đang đứng, nhân vật dời theo phần nới / cắt (ra ngoài thì về chỗ đi được gần nhất)
  M.reloadForEdit = function (old) {
    const md = G.Data.Maps[S.mapId], p = S.player; if (!md || !p) return; const sh = G.MapEdit.shiftOf(md), t = p.tile;
    const q = G.MapEdit.nearestOpen(md, t.x + sh.dx - (old ? old.dx : 0), t.y + sh.dy - (old ? old.dy : 0));
    const keep = G.MapEdit.view; loadMap(S.mapId, q, null, true); G.MapEdit.view = keep; if (G.HUD && G.HUD.refreshMapName) G.HUD.refreshMapName();
  };
  function travelTo(id, tile) {
    if (M.loading || !G.Data.Maps[id]) return;
    if (id === S.mapId && !tile && !(G.Data.Maps[id].safeZone && !G.Map.safeAt(S.player.tile))) { say('Bạn đang ở bản đồ này rồi.', '#ffd24a'); return; }
    M.loading = true; S.player.path = []; C.state.target = null; G.Audio.play('portal');
    H.showLoading('Đang chuyển đến ' + G.Data.Maps[id].name + '…', 900, () => loadMap(id, tile, () => { M.loading = false; saveNow(); }));
  }
  let saveRetry = null;   // máy chủ chỉ nhận một bản lưu mỗi 5 giây: nếu bị từ chối vì quá sớm thì gửi lại sau đó
  function cloudSave() {
    if (!S.player || !G.Net.open() || M.suppressSave) return;
    G.Net.request('save', { state: G.Save.serialize(S.player) }, r => { if (!r.ok && r.err === 'too_often' && !saveRetry) saveRetry = setTimeout(() => { saveRetry = null; cloudSave(); }, 5200); });
  } // online: bản lưu nằm trên máy chủ, không dùng localStorage
  function saveNow() { if (M.online) { cloudSave(); return; } if (!M.suppressSave && S.player) G.Save.save(S.player); }
  M.saveNow = saveNow;

  // ---------- người chơi ----------
  function newPlayer() { return G.Create.make({ name: 'HiệpKhách', look: G.Create.defaults() }); }
  const quick = () => typeof location !== 'undefined' && location.hash === '#quick';
  function loadPlayer() { return G.Save.load() || (quick() ? newPlayer() : null); }
  function withGuild(p) {
    if (!p.guild) { const gd = G.Guild.GUILDS.find(x => x.faction === p.faction) || G.Guild.GUILDS[0]; p.guild = gd.name; p.rank = 'Bang Chúng'; p.faction = gd.faction; }
    return p;
  }

  // ---------- quà đăng nhập 7 ngày ----------
  const DAILY = [{ luong: 2000 }, { items: [['hp_potion', 10]] }, { luong: 5000 }, { xu: 10 }, { items: [['ruong_dong_sat', 1]] }, { kimBinh: 5 }, { items: [['ruong_hong_anh', 1]], kimBinh: 10 }];
  const DKEY = 'vltk_demo_daily';
  const dstore = () => { try { return globalThis.localStorage; } catch (e) { return null; } };
  const today = () => new Date().toISOString().slice(0, 10);
  function claimDaily(quiet) {
    const p = S.player, st = dstore(); let d = { last: '', day: 0 };
    try { d = JSON.parse(st.getItem(DKEY)) || d; } catch (e) { /* mặc định */ }
    if (d.last === today()) { if (quiet) return false; say(`Hôm nay bạn đã nhận quà rồi (ngày ${(d.day % 7) || 7}/7). Hãy quay lại vào ngày mai!`, '#ffd24a'); return false; }
    const r = DAILY[d.day % 7], snap = JSON.stringify(p.inventory);
    for (const [id, q] of r.items || []) if (!G.Inventory.add(p, id, q)) { p.inventory = JSON.parse(snap); say('Túi đầy, chưa thể nhận quà đăng nhập.', '#ff6a5a'); return false; }
    for (const k of ['luong', 'xu', 'kimBinh']) if (r[k]) G.Economy.earn(p, k, r[k]);
    d = { last: today(), day: d.day + 1 }; try { st.setItem(DKEY, JSON.stringify(d)); } catch (e) { /* bỏ qua */ }
    say(`Nhận quà đăng nhập ngày ${((d.day - 1) % 7) + 1}/7!`, '#7be07b'); return true;
  }

  // ---------- hành động ----------
  const FAIL = { cooldown: 'Kỹ năng chưa hồi', mp: 'Không đủ nội lực', range: 'Mục tiêu ngoài tầm', weapon: 'Chiêu này cần cầm đúng loại binh khí của lộ tuyến', empty: null };
  function useSlot(i) {
    const p = S.player, st = C.state; if (G.Map.current.safe || G.Map.safeAt(p.tile)) { if (p.skillBar[i] && G.Data.Skills[p.skillBar[i]].weapon === 'chung') G.Skills.use(p, i, null, S); else say('Không thể dùng kỹ năng chiến đấu trong thành.', '#ffd24a'); return; }
    let t = st.target; if (!t || t.state === 'dead' || (t.isBot && (t.hp <= 0 || !G.PvP.state.active))) t = G.PvP.state.active ? G.PvP.pickFoe(p, S.bots, 10) : C.pickTarget(p, S.monsters);
    const r = G.Skills.use(p, i, t, S);
    if (r.ok) { if (t && !r.buff) st.target = t; } else if (FAIL[r.reason]) say(FAIL[r.reason], '#ff6a5a');
  }
  function usePotion(id, label) {
    const p = S.player, i = G.Inventory.findItem(p, id);
    if (i < 0) { say('Đã hết ' + label, '#ff6a5a'); G.Audio.play('error'); } else { G.Inventory.useItem(p, i); G.Audio.play('potion'); }
  }
  function toggleMount() {
    const p = S.player, on = G.Mount.toggle(p);
    if (!p.equipment.mount) say('Bạn chưa có ngựa. Mua ở Cửa hàng › Thú Cưỡi rồi mặc vào ô Ngựa.', '#ffd24a'); else say(on ? 'Đã lên ngựa' : 'Đã xuống ngựa', '#ffd24a');
  }
  function openPanel(spec) {
    const [name, tab] = spec.split(':'); P.open(name);
    if (tab !== undefined && P.state[name]) { P.state[name].tab = +tab; P.refresh(name); }
  }
  let bgIdle = 0; const BG_RETURN = 8;
  function startSiege() {
    if (M.online) { say('Chiến trường Tống–Kim cần nhiều người chơi thật nên chưa mở ở bản online.', '#ffd24a'); return false; }
    if (G.PvP.state.active) { say('Chiến trường đang diễn ra!', '#ffd24a'); return false; }
    if (G.Dungeon && G.Dungeon.state) { say('Đang trong phó bản, không thể vào chiến trường.', '#ffd24a'); return false; }
    if (S.mapId !== 'chientruong') loadMap('chientruong'); // chiến trường là bản đồ riêng ngoài thành: dùng được kỹ năng
    return G.PvP.start(S.player, S.bots);
  }
  // Hồi Thành Phù (via 'scroll') và Thông Thiên Lệnh (via 'tele'): luật nằm ở G.Travel, ở đây chỉ thực hiện chuyến đi
  function jump(to, via) { if (M.online) pendingVia = via; travelTo(to, null); if (!M.loading) pendingVia = null; }
  G.Events.on('travelRequest', e => { if (e.via === 'scroll') say('Hồi Thành Phù bừng sáng, đưa bạn về ' + G.Data.Maps[e.to].name + '.', '#9fe8ff'); jump(e.to, e.via); });
  G.Events.on('openTele', () => P.toggle('tele'));
  function useScrollKey() { const p = S.player, i = G.Inventory.findItem(p, 'hoi_thanh_phu'); if (i < 0) { say(G.Travel.REASON.noItem, '#ffd24a'); return; } G.Inventory.useItem(p, i); }
  function teleTo(id) {
    const p = S.player, r = G.Travel.tele(p, id, S.mapId); if (!r.ok) { G.Travel.say(r.reason); return; }
    if (r.dungeon) { const e = G.Dungeon.enter(p); if (!e.ok) { G.Travel.say(e.reason); return; } }
    P.close('tele'); say('Thông Thiên Lệnh phát sáng, bạn biến mất trong ánh chớp…', '#9fe8ff'); jump(id, 'tele');
  }
  // Tự Động Hành Trình dùng lệnh bài: trả 'ok' hoặc lý do không đi được (xem G.Travel.REASON)
  function autoTele(id) {
    if (M.loading) return 'busy'; const p = S.player, r = G.Travel.tele(p, id, S.mapId); if (!r.ok) return r.reason;
    say('Thông Thiên Lệnh phát sáng, Tự Động Hành Trình dịch chuyển tới ' + G.Data.Maps[id].name + '…', '#9fe8ff'); jump(id, 'tele'); return 'ok';
  }
  function autoScroll() { if (M.loading) return false; const p = S.player, n = G.Inventory.count(p, 'hoi_thanh_phu'); G.Inventory.useItem(p, G.Inventory.findItem(p, 'hoi_thanh_phu')); return G.Inventory.count(p, 'hoi_thanh_phu') < n; }
  function doAction(a) {
    const p = S.player; if (M.loading) return;
    if (a === 'toggleAuto') { if (G.Auto.cfg.on) { G.Auto.setOn(false, S); P.refresh('assist'); return p; } C.state.auto = !C.state.auto; if (!C.state.auto) C.state.target = null; P.refresh('assist'); }
    else if (a === 'toggleLoot') { C.state.autoLoot = !C.state.autoLoot; say(C.state.autoLoot ? 'Bật tự động nhặt' : 'Tắt tự động nhặt', '#ffd24a'); P.refresh('assist'); }
    else if (a === 'mount') toggleMount();
    else if (a === 'potion:hp') usePotion('hp_potion', 'Kim Sang Dược');
    else if (a === 'potion:mp') usePotion('mp_potion', 'Hồi Khí Tán');
    else if (a === 'sprint') { sprintOn = !sprintOn; say(sprintOn ? 'Bật chạy nước rút (tốn thể lực)' : 'Tắt chạy nước rút', '#ffd24a'); }
    else if (a === 'leap') doLeap();
    else if (a === 'toggleQuest') H.toggleQuest();
    else if (a === 'daily') claimDaily();
    else if (a === 'autopilot') { G.Auto.setOn(!G.Auto.cfg.on, S); P.refresh('assist'); }
    else if (a === 'siege') startSiege();
    else if (a.startsWith('panel:')) openPanel(a.slice(6));
    else if (a.startsWith('skill:')) useSlot(+a.slice(6));
    else if (a.startsWith('travel:')) travelTo(a.slice(7));
    else if (a.startsWith('tele:')) teleTo(a.slice(5));
    return p;
  }
  G.Events.on('ui', e => doAction(e.action));
  G.Events.on('dialogueAction', e => {
    P.close('dialogue');
    if (e.action === 'openShop') P.open('shop'); else if (e.action === 'openMarket') P.open('market'); else if (e.action === 'openForge') P.open('forge');
    else if (e.action === 'repairAll') { const r = G.Inventory.repair(S.player); say(!r.ok ? `Không đủ Ng.lượng để sửa (cần ${r.cost}).` : r.cost ? `Thợ Rèn đã sửa xong trang bị, phí ${r.cost} Ng.lượng.` : 'Trang bị của ngươi còn tốt, chưa cần sửa.', r.ok ? '#8fe38f' : '#ff6a5a'); }
    else if (e.action === 'openChest') { P.open('chest'); P.open('inventory'); }
    else if (e.action === 'enterDungeon') { const c = G.Dungeon.canEnter(S.player); if (!c.ok) say(G.Dungeon.REASON[c.reason], '#ff6a5a'); else { G.Dungeon.enter(S.player); travelTo(G.Dungeon.MAP); } }
    else if (e.action === 'startSiege') startSiege(); else if (e.action.startsWith('travel:')) travelTo(e.action.slice(7));
  });
  G.Events.on('inspect', e => { if (!e || !e.name) return; H.pingPlayer(e.name); P.open('charinfo', e.name); });
  G.Events.on('navQuest', e => { if (S.player && !M.loading) G.Nav.goQuest(S, e.id); });
  G.Events.on('navMap', e => {
    const m = G.Data.Maps[e.id];
    if (m && S.player && !M.loading) G.Nav.goTo(S, { mapId: e.id, tile: m.spawn, label: m.name });
  });
  G.Events.on('navStart', () => { pendingNpc = null; });
  G.Events.on('chatSend', e => { G.Chat.bind(S.player, S.bots, S.mapId); G.Chat.send(S.player, e.channel, e.text); });
  G.Events.on('damage', e => {
    const t = e.target; if (!t || !t.pos) return;
    if (t.isPlayer) { R.floatText(t.pos.x, t.pos.y - 0.5, '-' + e.amount, '#ff5a4a', false); return; }
    if (!e.hit) { R.floatText(t.pos.x, t.pos.y - 0.5, 'Trượt', '#cfcfcf', false); return; }
    R.floatText(t.pos.x, t.pos.y - 0.5, (e.crit ? 'Bạo ' : '') + e.amount, e.crit ? '#ffd24a' : '#ffffff', !!e.crit);
  });
  G.Events.on('sectJoined', () => P.refreshAll());
  G.Events.on('skillUsed', e => { const sk = G.Data.Skills[e.id], p = S.player; if (sk && p) R.floatText(p.pos.x, p.pos.y - 1.6, sk.name + '!', ELCOLS[sk.element] || '#ffe9a8', true); });
  G.Events.on('buff', e => { const sk = G.Data.Skills[e.id], p = S.player; if (sk && p) R.floatText(p.pos.x, p.pos.y - 1.6, sk.name, '#9fe8ff', false); });
  G.Events.on('bossKilled', () => { const r = G.Boss.reward(S.player, S); if (r.exp || r.luong) say(`Thưởng đánh boss: +${r.exp} EXP, +${r.luong} lượng`, '#ffd24a'); else say('Bạn đóng góp quá ít sát thương nên không nhận được thưởng.', '#ff6a5a'); });
  G.Events.on('siegeEnded', r => { bgIdle = 0; say(`Bạn sẽ được đưa về Sơn Hà Đế Đô sau ${BG_RETURN} giây.`, '#9ad0ff'); });
  G.Events.on('siegeEnded', r => say(r.winner === 'draw' ? 'Chiến trường: hòa!' : (r.winner === S.player.faction ? 'Phe bạn chiến thắng!' : 'Phe bạn thất bại.'), '#ffd24a'));

  // ---------- input ----------
  function screenOf(e) { const p=G.Map.toScreen(e.pos.x,e.pos.y,Cam),m=G.Map.current;if(m)p.y-=G.Map.deckLift(m,e.pos.x,e.pos.y);return p; }
  function pickEntity(sx, sy) {
    let best = null, bd = 34;
    const list = S.npcs.concat(S.monsters.filter(m => m.state !== 'dead'));
    for (const e of list) { const p = screenOf(e), d = Math.hypot(sx - p.x, sy - (p.y - 24)); if (d < bd) { bd = d; best = e; } }
    if (!best) { bd = 26; for (const e of S.bots) { const p = screenOf(e), d = Math.hypot(sx - p.x, sy - (p.y - 24)); if (d < bd) { bd = d; best = e; } } }
    return best;
  }
  function onClick(ev) {
    if (M.loading || ev.target !== canvas) return;
    G.Nav.cancel('user');
    const p = S.player, r = canvas.getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top;
    if (H.chatFocused()) document.activeElement.blur();
    const ent = pickEntity(sx, sy);
    if (ent && ent.isNpc) {
      C.state.target = null;
      if (cheb(p.tile, ent.tile) <= 2) { p.path = []; G.Audio.play('npc'); P.open('dialogue', ent.npcId); } else { pendingNpc = ent; const path = G.Map.findPath(p.tile, ent.tile); p.setPath(path.length > 1 ? path.slice(0, -1) : path); }
      return;
    }
    if (ent && ent.isBot) { if (G.PvP.state.active && ent.faction !== p.faction) { C.state.target = ent; pendingNpc = null; return; } G.Events.emit('inspect', { name: ent.name }); return; } // chiến trường: bấm bot địch = chọn đánh; ngoài ra xem thông tin
    G.Auto.interrupt(8);
    if (ent && ent.isMonster) { C.state.target = ent; pendingNpc = null; return; }
    const t = G.Map.toTile(sx, sy, Cam); pendingNpc = null; C.state.target = null; C.state.auto = false;
    if (!G.Map.current || t.x < 0 || t.y < 0 || t.x >= G.Map.current.w || t.y >= G.Map.current.h) return;
    const f = G.Map.toTileF ? G.Map.toTileF(sx, sy, Cam) : null, path = G.Map.findPath(p.tile, t); p.setPath(path, f); if (p.path.length) mark = { x: t.x, y: t.y, age: 0 };   // đi tới đúng điểm bấm, sát mép vật theo vi ô
  }
  // đi bằng WASD/mũi tên hoặc cần cảm ứng: nối thêm một ô vào đường đi khi sắp hết
  function driveByKeys(p) {
    if (p.dead || p.leap || P.isOpen('dialogue')) return;
    const kv = G.Input.moveVec(keysDown), tv = G.Touch ? G.Touch.vec() : { x: 0, y: 0 };
    const v = (kv.x || kv.y) ? kv : G.Input.snap8(tv); if (!v.x && !v.y) return;
    G.Auto.interrupt(8); G.Nav.cancel('user'); C.state.auto = false; C.state.target = null; pendingNpc = null; mark = null;
    if (p.path.length >= 2) return;
    const base = p.path.length ? p.path[p.path.length - 1] : p.pos, st = G.Input.tileStep(v), ms = G.Map.microStep ? G.Map.microStep(base, st.x, st.y) : null;   // sát vật: bước theo vi ô
    if (ms) { p.path.push(ms); return; } if (ms === false) return;
    const t = G.Input.walkTarget({ tile: { x: Math.round(base.x), y: Math.round(base.y) } }, st);
    if (t) p.path.push(t);
  }
  function cancelMove() { S.player.path = []; C.state.target = null; pendingNpc = null; G.Nav.cancel('user'); }
  const PANELS = new Set(['tele', 'inventory', 'character', 'skills', 'guide', 'assist', 'shop', 'market', 'guild', 'pet', 'achieve']);
  const keysDown = new Set(); let sprintOn = false;
  function doLeap() {   // phi thân theo hướng đang giữ phím, không giữ thì theo hướng đang quay mặt
    const p = S.player, kv = G.Input.moveVec(keysDown), tv = G.Touch ? G.Touch.vec() : { x: 0, y: 0 }, v = (kv.x || kv.y) ? kv : (tv.x || tv.y) ? G.Input.snap8(tv) : null;
    const st = v ? G.Input.tileStep(v) : (() => { const s8 = G.Input.snap8({ x: Math.cos(p.facing), y: Math.sin(p.facing) }); return { x: s8.x, y: s8.y }; })();
    const r = G.Move.leap(p, st.x, st.y); if (r.ok) { G.Auto.interrupt(8); G.Nav.cancel('user'); C.state.auto = false; C.state.target = null; pendingNpc = null; mark = null; G.Audio.play('buff'); } else if (G.Move.REASON[r.reason]) say(G.Move.REASON[r.reason], '#ffd24a');
  }
  function onKeyUp(e) { keysDown.delete(e.code); }
  function onKey(e) {
    if (G.MapEdit.on && !H.chatFocused() && G.MapEdit.key(e)) return;
    if (e.code && !e.repeat) keysDown.add(e.code);
    if (e.key === 'Escape') { if (H.chatFocused()) { document.activeElement.blur(); return; } if (!P.closeTop()) cancelMove(); return; }
    if (H.chatFocused() || M.loading || e.ctrlKey || e.metaKey) return;
    const dlg = P.isOpen('dialogue');
    if (/^Digit[1-9]$/.test(e.code)) { const i = +e.code.slice(5) - 1; if (dlg) P.dialoguePick(i); else useSlot(i); e.preventDefault(); return; }
    if (dlg) return;
    if (e.altKey && e.code === 'Space') { doAction('toggleLoot'); e.preventDefault(); return; }
    if (e.code === 'Enter') { H.focusChat(); e.preventDefault(); return; }
    if (e.altKey) return;
    const act = G.Input.actionFor(e.code);
    if (act === 'auto') doAction('toggleAuto'); else if (act === 'mount') toggleMount(); else if (act === 'hp') { usePotion('hp_potion', 'Kim Sang Dược'); e.preventDefault(); }
    else if (act === 'mp') { usePotion('mp_potion', 'Hồi Khí Tán'); e.preventDefault(); } else if (act === 'scroll') { useScrollKey(); e.preventDefault(); } else if (act === 'leap') { doLeap(); e.preventDefault(); } else if (act === 'siege') startSiege(); else if (act === 'autopilot') doAction('autopilot');
    else if (PANELS.has(act)) P.toggle(act);
    else if (G.Input.moveVec(new Set([e.code])).x || G.Input.moveVec(new Set([e.code])).y) e.preventDefault();
  }
  function setupInput() {
    window.addEventListener('mousedown', ev => { if (G.MapEdit.on && ev.target === canvas) { G.MapEdit.mouseDown(ev); return; } if (ev.button === 0) onClick(ev); }, true);   // chỉnh sửa bản đồ: chuột dành cho chọn / kéo vật
    canvas.addEventListener('contextmenu', ev => { ev.preventDefault(); if (G.MapEdit.on) { G.MapEdit.context(ev); return; } cancelMove(); });
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', () => keysDown.clear());
    canvas.addEventListener('mousemove', ev => { hoverPos = { x: ev.clientX, y: ev.clientY }; hoverDirty = true; });
    window.addEventListener('beforeunload', saveNow);
    const unlock = () => G.Audio.unlock(); for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlock, { capture: true });
  }
  function updateCursor() {
    if (!hoverDirty || !hoverPos) return; hoverDirty = false;
    const r = canvas.getBoundingClientRect(), e = pickEntity(hoverPos.x - r.left, hoverPos.y - r.top);
    canvas.style.cursor = e ? (e.isNpc ? 'help' : 'crosshair') : 'default';
  }
  function resize() {
    dpr = Math.min(2, globalThis.devicePixelRatio || 1); const w = innerWidth, h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; Cam.resize(w, h); M.vw = w; M.vh = h;
  }

  // ---------- chiến trường HUD ----------
  let siegeEl = null, siegeKey = '';
  let dunEl = null, dunKey = '';
  function updateDungeon() {
    if (!dunEl) return; const t = G.Dungeon.hudText();
    if (t === dunKey) return; dunKey = t; dunEl.style.display = t ? 'block' : 'none'; dunEl.textContent = t;
  }
  function updateSiege() {
    const s = G.PvP.state; if (!siegeEl) return;
    if (!s.active) { if (siegeEl.style.display !== 'none') { siegeEl.style.display = 'none'; siegeKey = ''; } return; }
    const t = Math.max(0, Math.ceil(s.timeLeft)), dn = Math.ceil(s.down || 0), st = s.stats || {}, key = `${t}|${s.score.Tong}|${s.score.Kim}|${dn}|${st.kills}|${st.captures}|${st.honor}`;
    if (key === siegeKey) return; siegeKey = key; siegeEl.style.display = 'flex';
    siegeEl.innerHTML = `<span class="sf tong">宋 Tống ${s.score.Tong}</span><span class="st">Chiến trường ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}<small> · Hạ ${st.kills || 0} · Cướp cờ ${st.captures || 0} · Chiến công ${st.honor || 0}</small>${dn > 0 ? `<b class="sd"> · Gục! hồi sinh sau ${dn}s</b>` : ''}</span><span class="sf kim">${s.score.Kim} Kim 金</span>`;
  }

  // ---------- chip trạng thái Tự Động Hành Trình ----------
  let chipEl = null, chipT = 0;
  function updateAutoChip(dt) {
    chipT -= dt; if (chipT > 0 || !chipEl) return; chipT = 0.4;
    const A = G.Auto, on = A.cfg.on, txt = on ? '🤖 ' + (A.st.status || 'Đang suy nghĩ…') : '';
    if (chipEl.textContent !== txt) chipEl.textContent = txt; chipEl.style.display = on ? 'block' : 'none';
    const as = P.state.assist; if (as && as.statusEl && as.statusEl.isConnected) as.statusEl.textContent = on ? (A.st.status || '…') : 'Đang tắt';
  }

  // ---------- cập nhật & vẽ ----------
  const ELCOLS = G.Anim.ELCOL;
  let musicCheck = 0, achCheck = 2;
  function update(dt) {
    const p = S.player, st = C.state;
    if (M.loading) { Cam.follow(p.pos, dt); return; }
    portalCd -= dt; G.Audio.tick(dt); musicCheck -= dt;
    if (musicCheck <= 0) { musicCheck = 1; G.Audio.setMusic(G.Audio.kindFor(G.Map.safeAt(p.tile) ? { safe: true } : G.Map.current, !!(G.Boss.entity && G.Boss.entity.mapId === S.mapId && G.Boss.entity.state !== 'dead' && cheb(p.tile, G.Boss.entity.tile) <= 14))); }
    if (pendingNpc && cheb(p.tile, pendingNpc.tile) <= 2) { p.path = []; G.Audio.play('npc'); P.open('dialogue', pendingNpc.npcId); pendingNpc = null; }
    if (M.online) G.Online.tickPos(dt, p);
    G.Nav.tick(dt, S); G.Party.tick(dt, S); G.Auto.tick(dt, S); G.Move.tick(p, dt, sprintOn || keysDown.has('ShiftLeft') || keysDown.has('ShiftRight')); driveByKeys(p); C.tick(dt, S); p.step(dt); C.updateMonsters(dt, S);
    if (!G.PvP.state.active) for (const b of S.bots) b.update(dt);
    G.Boss.tick(dt, S); if (G.MobTier) { if (G.Map.current.edRev !== S.edRev) { S.edRev = G.Map.current.edRev; M.syncEditMobs(); } G.MobTier.tick(dt, S); } if (G.PvP.state.active) G.PvP.tick(dt, S.bots, p);
    if (G.Map.current.battleground && !G.PvP.state.active) { bgIdle += dt; if (bgIdle >= BG_RETURN) { bgIdle = 0; loadMap('duongchau'); } } else bgIdle = 0; // hết trận: xem kết quả vài giây rồi tự về Sơn Hà Đế Đô
    G.Pets.tick(dt, S); G.Dungeon.tick(dt, S); achCheck -= dt; if (achCheck <= 0) { achCheck = 2; G.Achievements.check(p); } G.Chat.tick(dt); G.Economy.Market.tickBots(dt, p); updateAutoChip(dt); G.Skills.tick(dt, p); p.regen(dt);
    if (portalCd <= 0 && G.Map.current.portals && !(G.Map.current.dungeon && C.state.auto)) for (const pt of G.Map.current.portals) if (cheb(p.tile, pt) <= 1) { const g = G.Travel.gate(p, pt.to); if (!g.ok) { portalCd = 4; p.path = []; say(g.reason === 'level' ? `Cổng ${G.Data.Maps[pt.to].name}: cần đạt cấp ${g.need}.` : `${G.Data.Maps[pt.to].name} chỉ dành cho đệ tử ${(G.Data.Sects[g.need] || {}).name || 'môn phái'}.`, '#ffd24a'); break; } travelTo(pt.to, { x: pt.toX, y: pt.toY }); break; }
    if (mark) { mark.age += dt; if (mark.age > 0.8 || !p.path.length) mark = null; }
    if (!(G.MapEdit.on && G.MapEdit.view)) Cam.follow(p.pos, dt); H.update(p, dt, S);   // chỉnh sửa bản đồ đã thu phóng / dời khung nhìn: camera đứng theo khung nhìn updateSiege(); updateDungeon(); updateCursor();
  }
  M.ZLOW = 0.4;   // thu nhỏ hơn mức này: vẽ ảnh toàn cảnh dựng sẵn (bản đồ 900×900 có hàng chục nghìn vật, vẽ từng cái không nổi)
  function render(dt) {
    const v = G.MapEdit.on && G.MapEdit.view, z = v ? v.z : 1;
    Cam.w = (M.vw || Cam.w) / z; Cam.h = (M.vh || Cam.h) / z; if (v) { Cam.x = v.x; Cam.y = v.y; }
    const w = Cam.w, h = Cam.h, p = S.player, md = G.Map.current;
    g.setTransform(dpr * z, 0, 0, dpr * z, 0, 0);
    if (z < M.ZLOW) return renderFar(g, w, h, p, md);
    const sky = md.theme === 'sand' ? ['#dec796', '#b69b71']
      : md.theme === 'snow' ? ['#e2ebeb', '#9cb6c5']
      : md.theme === 'lava' ? ['#514445', '#2b282e']
      : ['#87986a', '#60794f'];
    const backdrop = g.createLinearGradient(0, 0, 0, h);
    backdrop.addColorStop(0, sky[0]); backdrop.addColorStop(1, sky[1]);
    g.fillStyle = backdrop; g.fillRect(0, 0, w, h);
    const sh = G.FX.shakeStep(dt); g.save(); g.translate(Math.round(sh.x), Math.round(sh.y));
    G.Map.draw(g, Cam, true);
    const pet = G.Pets.entity(p), props = G.Map.visibleScenery ? G.Map.visibleScenery(Cam) : [];
    const movers = [p].concat(S.bots, S.monsters.length > 60 ? S.monsters.filter(m => Math.abs(m.tile.x - p.tile.x) <= 40 && Math.abs(m.tile.y - p.tile.y) <= 40) : S.monsters, S.npcs, pet ? [pet] : []);
    const near = movers.map(e => screenOf(e));   // chân người/quái trên màn hình: vật nào có người đứng gần mới tách dải xếp lớp
    const ents = movers.concat(G.Map.drawItems ? props.flatMap(o => G.Map.drawItems(o, near, Cam)) : props.map(o => ({ scenery: o, first: true, pos: o, depth: G.Map.sceneDepth(o) })))
      .concat(G.Map.bridgeForegroundItems ? G.Map.bridgeForegroundItems(md,Cam) : [])
      .sort((a, b) => (a.depth ?? R.depth(a)) - (b.depth ?? R.depth(b)));
    R.drawShadows(g, Cam, ents.filter(e=>!e.bridgeRail));   // bóng đổ theo nắng nằm trên nền, dưới mọi vật
    for (const pt of md.portals || []) R.drawPortal(g, pt, Cam, G.Data.Maps[pt.to].name);
    if (mark) { const q = G.Map.toScreen(mark.x, mark.y, Cam); g.save(); g.strokeStyle = `rgba(255,230,120,${1 - mark.age / 0.8})`; g.lineWidth = 2; g.beginPath(); g.ellipse(q.x, q.y, 18 - mark.age * 8, 9 - mark.age * 4, 0, 0, 7); g.stroke(); g.restore(); }
    R.beginDrops(); for (const d of S.drops) R.drawDrop(g, d, Cam);
    for (const b of G.PvP.state.active ? G.PvP.state.banners : []) R.drawBanner(g, b, Cam);
    const t = C.state.target; if (t && t.state !== 'dead') { const q = screenOf(t); g.save(); g.strokeStyle = '#ff6a5a'; g.lineWidth = 2; g.beginPath(); g.ellipse(q.x, q.y, 22, 11, 0, 0, 7); g.stroke(); g.restore(); }
    for (const e of ents) {
      if(e.bridgeRail) G.Map.drawBridgeRail(g,e);
      else if (e.scenery) G.Map.drawScenery(g, e.scenery, Cam, e.slice);
      else R.drawEntity(g, e, Cam, e.isBot && e.state === 'fight' ? { fight: true } : undefined);
    }
    if (G.MapEdit.on) G.MapEdit.draw(g);   // khung chọn, ô nền chiếm, vật mờ xem trước
    G.FX.draw(g, Cam, dt); R.drawFx(g, Cam, dt); g.restore(); if (z === 1) R.drawPetals(g, w, h, dt, G.Map.safeAt(p.tile));
  }
  function renderFar(g, w, h, p, md) {
    g.fillStyle = '#0b0906'; g.fillRect(0, 0, w, h);
    const sc = G.Map.sceneBitmap(); if (sc) { g.imageSmoothingEnabled = true; g.drawImage(sc.cv, sc.minX - Cam.x + w / 2, -Cam.y + h / 2, sc.cv.width / sc.S, sc.cv.height / sc.S); }
    const k = w / (M.vw || w), dot = (x, y, r, col) => { const q = G.Map.toScreen(x, y, Cam); g.beginPath(); g.arc(q.x, q.y, r * k, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 1.5 * k; g.strokeStyle = '#000'; g.stroke(); };
    for (const pt of md.portals || []) dot(pt.x, pt.y, 6, '#6ab0ff');
    for (const n of S.npcs) dot(n.tile.x, n.tile.y, 3.5, '#ffe14a');
    if (G.MapEdit.on) G.MapEdit.draw(g);
    dot(p.pos.x - 0.5, p.pos.y - 0.5, 6, '#e8281c');
  }
  function frame(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    try { update(dt); render(dt); M.frames++; } catch (err) { console.error(err); }
    requestAnimationFrame(frame);
  }

  // ---------- Debug ----------
  const Dbg = G.Debug = {
    setLevel(n) { const p = S.player, old = p.level; p.level = U.clamp(Math.floor(n), 1, G.Const.MAXLV); p.exp = 0; p.skillPoints += Math.max(0, p.level - old); p.hp = p.maxHp(); p.mp = p.maxMp(); G.Events.emit('levelup', { level: p.level }); P.refreshAll(); },
    addMoney(cur, n) { G.Economy.earn(S.player, cur, n); },
    giveItem(id, qty) { return G.Inventory.add(S.player, id, qty || 1); },
    teleport(id) { loadMap(id); },
    spawnBoss() {
      const id = 'bacthaonguyen', md = G.Data.Maps[id], near = S.mapId===id ? (walkableNear(md.bossSpawn.x - 4, md.bossSpawn.y)||md.spawn) : {x:md.bossSpawn.x-4,y:md.bossSpawn.y};
      if (S.mapId !== id) loadMap(id, near); else { const old = S.monsters.indexOf(G.Boss.entity); if (old >= 0) S.monsters.splice(old, 1); G.Boss.spawn(id); S.monsters.push(G.Boss.entity); S.player.teleport(near); }
    },
    startSiege,
    claimDaily,
    reset() { M.suppressSave = true; G.Save.clear(); try { dstore().removeItem(DKEY); } catch (e) { /* bỏ qua */ } location.reload(); },
  };
  function setupDev() {
    const d = document.createElement('div'); d.id = 'dev'; const b = document.createElement('button'); b.className = 'devb'; b.textContent = 'DEV'; d.appendChild(b);
    const m = document.createElement('div'); m.className = 'devm'; d.appendChild(m);
    const items = [['Lv 60', () => Dbg.setLevel(60)], ['Lv 99', () => Dbg.setLevel(99)], ['+100k lượng', () => Dbg.addMoney('luong', 100000)], ['+100 Kim Bính', () => Dbg.addMoney('kimBinh', 100)], ['Gọi Boss', () => Dbg.spawnBoss()], ['Công thành', () => Dbg.startSiege()], ['Tới Kim Sa Lv76', () => { Dbg.setLevel(76); Dbg.teleport('sa_mac'); }], ['Tới Xích Viêm Cốc Lv88', () => { Dbg.setLevel(88); Dbg.teleport('hoa_dia'); }],
      ['Bộ đồ + ngựa', () => ['kiem_thai_cuc', 'mu_sat', 'ao_giap', 'giay_van_ly', 'nhan_bac', 'ngua_xich_tho', 'ruong_hong_anh'].forEach(i => Dbg.giveItem(i, 1))], ['Bộ Cửu Thiên Lv80', () => { Dbg.setLevel(80); ['kiem_do_long', 'khoi_cuu_thien', 'giap_cuu_thien', 'hai_cuu_thien', 'thien_tinh_boi', 'nhan_long_mach', 'nhan_long_mach'].forEach(i => Dbg.giveItem(i, 1)); }], ['Đến Bắc Thảo Nguyên', () => Dbg.teleport('bacthaonguyen')], ['Về Sơn Hà Đế Đô', () => Dbg.teleport('duongchau')], ['✏️ Chỉnh sửa bản đồ', () => G.MapEdit.toggle()], ['Xóa dữ liệu & chơi lại', () => Dbg.reset()]];
    for (const [t, f] of items) { const x = document.createElement('button'); x.className = 'gbtn'; x.textContent = t; x.onclick = () => { f(); }; m.appendChild(x); }
    b.onclick = () => { m.style.display = m.style.display === 'flex' ? 'none' : 'flex'; };
    document.body.appendChild(d);
  }

  // ---------- khởi động ----------
  M.start = function () {
    if (M.started) return; M.started = true;
    canvas = document.getElementById('game'); g = canvas.getContext('2d'); resize(); window.addEventListener('resize', resize);
    G.Chat.reset(); G.Skills.reset();
    const url = G.Net.serverUrl(window, location.search);
    if (url) { M.online = true; G.LoginUI.run(url, (res, ch) => bootOnline(res)); return; }   // có máy chủ: đăng nhập, chọn nhân vật; không có: bản chơi đơn như cũ
    const saved = loadPlayer();
    if (saved) boot(saved, false); else G.CreateUI.show(created => boot(created, true));
  };
  function bootOnline(res) {
    const me = res.me, O = G.Online; let p = res.state ? G.Save.fromJSON(res.state) : null;
    if (!p) p = G.Create.make({ name: me.name, look: me.look, faction: me.faction });
    withGuild(p); Object.assign(p, { name: me.name, look: me.look, faction: me.faction, mapId: res.mapId }); p.teleport({ x: me.x, y: me.y });
    O.reset(); O.setSelf(me); O.setPlayers(res.players);
    O.attach({
      onCorrect: (x, y) => { if (S.player && !O.busy) { S.player.teleport({ x: Math.round(x), y: Math.round(y) }); S.player.pos = { x, y }; } },
      onKicked: r => { M.suppressSave = true; G.LoginUI.disconnected(r); },
      onClose: () => { M.suppressSave = true; G.LoginUI.disconnected(); },
    });
    boot(p, false);
  }
  function boot(first, isNew) {
    S.player = isNew ? withGuild(first) : first; G.Guild.me = S.player; const p = S.player; G.Pets.attach(p); G.Achievements.attach(p); G.Input.load(); G.Sprites.preload(G.Sprites.skinFor(p));
    H.init(); P.bind(S); P.initSkillbarDnD();
    siegeEl = document.createElement('div'); siegeEl.id = 'siege'; siegeEl.style.display = 'none'; document.body.appendChild(siegeEl);
    chipEl = document.createElement('div'); chipEl.id = 'apchip'; chipEl.style.display = 'none'; chipEl.title = 'Tự Động Hành Trình (U) — nhấn để mở bảng'; chipEl.onclick = () => P.open('assist'); document.body.appendChild(chipEl);
    G.Nav.host = { say, busy: () => M.loading, openNpc: id => { G.Audio.play('npc'); P.open('dialogue', id); } };
    G.Auto.host = { loading: () => M.loading, travel: id => travelTo(id), tele: id => autoTele(id), scroll: () => autoScroll(), claimDaily: () => claimDaily(true), startSiege: () => startSiege() };
    p.autoCfg = G.Auto.cfg = G.Auto.sanitize(p.autoCfg); G.Auto.reset();
    dunEl = document.createElement('div'); dunEl.id = 'dungeonhud'; dunEl.style.display = 'none'; document.body.appendChild(dunEl);
    G.Touch.init(); setupInput(); setupDev();
    loadMap(G.Data.Maps[p.mapId] ? p.mapId : 'duongchau', p.mapId && G.Data.Maps[p.mapId] ? { x: p.tile.x, y: p.tile.y } : undefined, null, true);
    G.Chat.system('Chào mừng đại hiệp đến với Võ Lâm Demo! Nhấn H để tự động đánh, I mở túi, K mở kỹ năng.', '#ffd24a');
    if (M.online) setInterval(() => { if (!M.suppressSave) cloudSave(); }, 15000); else G.Save.startAutosave(() => M.suppressSave ? null : S.player, 10);
    last = performance.now(); requestAnimationFrame(frame);
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', M.start); else M.start();
  }
})();

