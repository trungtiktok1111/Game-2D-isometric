(function () {
  // Tự Động Hành Trình: người chơi giả tự làm mọi việc trong game theo mục tiêu đã chọn.
  // Mục tiêu (cfg.goal) quyết định "đi đâu, làm gì"; các việc phụ (cfg.jobs) là những tiện ích tự chạy kèm theo:
  // nhiệm vụ, mua thuốc, mặc đồ, học kỹ năng, vào phái, phó bản, boss, rèn, thú cưng, quà ngày, chiến trường, ngựa.
  // Module chỉ dùng API của các hệ thống khác; việc dịch chuyển do `A.host` (main.js hoặc bản mô phỏng) cung cấp.
  const G = globalThis.Game, D = G.Data, U = G.Util, C = G.Combat, I = G.Inventory;
  const A = G.Auto = {};
  const GEAR = ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'];
  const TOWN = 'duongchau';
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  A.GOALS = [
    { id: 'free', name: 'Tự do — làm mọi thứ', desc: 'Nhiệm vụ → phó bản → boss → luyện cấp ở bản đồ hợp cấp' },
    { id: 'quests', name: 'Chạy chuỗi nhiệm vụ', desc: 'Nhận, đi làm và trả nhiệm vụ lần lượt; lúc chờ cấp thì luyện cấp' },
    { id: 'farm', name: 'Cày quái tại một bản đồ', desc: 'Đi tới bản đồ đã chọn rồi đánh mãi ở đó' },
    { id: 'boss', name: 'Săn một boss thế giới', desc: 'Đi tới boss đã chọn và đánh; bỏ cuộc nếu chết liên tiếp' },
    { id: 'dungeon', name: 'Chạy phó bản', desc: 'Vào phó bản đến hết lượt trong ngày, sau đó làm như Tự do' },
    { id: 'siege', name: 'Tham gia chiến trường', desc: 'Vào Chiến trường Tống – Kim, đánh và cướp cờ, nghỉ rồi vào lại' },
  ];
  A.JOBS = [
    ['quests', 'Làm nhiệm vụ', 'Nhận, đi làm và trả nhiệm vụ ở Quan Sư'],
    ['levelMap', 'Tự chọn bản đồ luyện cấp', 'Chuyển sang bản đồ có quái hợp cấp khi mạnh lên'],
    ['supplies', 'Về thành mua thuốc', 'Khi thuốc sắp hết thì về Sơn Hà Đế Đô mua rồi quay lại'],
    ['gear', 'Trang bị', 'Mặc đồ tốt nhất, mua đồ ở tiệm, bán đồ thừa, mở rương'],
    ['skills', 'Học và xếp kỹ năng', 'Dùng điểm kỹ năng, đặt kỹ năng mới lên thanh'],
    ['sect', 'Gia nhập môn phái', 'Vào phái đã chọn khi đủ cấp 10'],
    ['dungeon', 'Phó bản mỗi ngày', 'Dùng hết lượt phó bản khi đủ cấp và đủ máu'],
    ['boss', 'Săn boss khi đủ mạnh', 'Hạ boss thế giới hợp sức để lấy đồ bộ'],
    ['forge', 'Cường hóa & ngọc', 'Cường hóa trang bị, khảm và ghép ngọc'],
    ['pet', 'Ấp trứng thú cưng', 'Mở Trứng Thú Cưng khi chưa có thú'],
    ['daily', 'Quà ngày & mốc cấp', 'Nhận quà đăng nhập, thưởng mốc cấp, lương bang'],
    ['siege', 'Chiến trường định kỳ', 'Cứ 30 phút vào Chiến trường một lần'],
    ['tele', 'Dùng Thông Thiên Lệnh', 'Đi tức thì tới bản đồ cần đến (lệnh bài không hao); tự mua bằng Kim Bính nếu chưa có'],
    ['scroll', 'Dùng Hồi Thành Phù', 'Về thành bằng phù khi ở xa; tự mua dự trữ ở Tạp Hóa'],
    ['mount', 'Cưỡi ngựa khi đi xa', 'Lên ngựa lúc di chuyển, xuống ngựa khi đánh'],
  ];
  const fresh = () => ({
    on: false, goal: 'free', farmMap: 'huongthuy', bossId: 'hac_phong', stopLevel: 0, sect: 'vodang',
    hpPct: 50, mpPct: 20, hpStock: 60, mpStock: 10, reserve: 2000, enhanceTo: 4,
    jobs: Object.fromEntries(A.JOBS.map(j => [j[0], j[0] !== 'siege'])),
  });
  A.fresh = fresh;
  A.cfg = fresh();
  const num = (v, lo, hi, d) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;
  // đọc cấu hình từ file lưu: giá trị lạ bị thay bằng mặc định; luôn tắt khi mới tải
  // môn phái của nhân vật = hình tượng chọn lúc tạo nhân vật (Nga Mi: 'ngamy' → 'nga_mi'); nhân vật cũ kiểu tự chỉnh dùng lựa chọn đã lưu
  A.ownSect = function (p) {
    const f = G.Sprites && p && p.look && p.look.outfit ? G.Sprites.familyOf(p.look.outfit) : null, id = f && (f.family === 'ngamy' ? 'nga_mi' : f.family);
    return id && D.Sects[id] ? id : A.cfg.sect;
  };
  A.sanitize = function (raw) {
    const c = fresh(), r = raw && typeof raw === 'object' ? raw : {};
    if (A.GOALS.some(g => g.id === r.goal)) c.goal = r.goal;
    if (D.Maps[r.farmMap] && !D.Maps[r.farmMap].safe && !D.Maps[r.farmMap].dungeon && !D.Maps[r.farmMap].battleground) c.farmMap = r.farmMap;
    if (A.bossMaps().some(m => m.boss === r.bossId)) c.bossId = r.bossId;
    if (D.Sects[r.sect]) c.sect = r.sect;
    c.stopLevel = num(r.stopLevel, 0, 99, 0); c.hpPct = num(r.hpPct, 5, 90, c.hpPct); c.mpPct = num(r.mpPct, 0, 90, c.mpPct);
    c.hpStock = num(r.hpStock, 10, 200, c.hpStock); c.mpStock = num(r.mpStock, 0, 100, c.mpStock); c.reserve = num(r.reserve, 0, 1e7, c.reserve); c.enhanceTo = num(r.enhanceTo, 0, G.Forge ? G.Forge.MAXPLUS : 10, c.enhanceTo);
    if (r.jobs && typeof r.jobs === 'object') for (const j of A.JOBS) if (typeof r.jobs[j[0]] === 'boolean') c.jobs[j[0]] = r.jobs[j[0]];
    return c;
  };
  A.bossMaps = () => Object.values(D.Maps).filter(m => m.boss && !m.dungeon);

  const blank = () => ({ busy: 0, think: 0, pause: 0, repath: 0, clock: 0, status: '', cur: null, log: [], bossCd: {}, avoid: {}, deaths: [], lastExp: 0, lastExpT: 0, lastTown: -1e9, fightAll: 0, optCd: 0, questBlock: 0, dungeonCd: 0, siegeCd: 0, inDungeon: 0, claimT: 0, mapSince: 0 });
  A.st = blank();
  A.host = {};                      // travel(id, tile) | warp(id) | loading() | claimDaily() | startSiege()
  A.reset = () => { A.st = blank(); };
  const say = t => { A.st.log.push(t); if (A.st.log.length > 40) A.st.log.shift(); if (G.Chat && G.Chat.system) G.Chat.system('[Hành trình] ' + t, '#8fd0ff'); };
  A.say = say;
  const setStatus = t => { A.st.status = t; };

  A.bandMap = p => bandMap(p);
  A.setOn = function (on, S) {
    const p = S && S.player || (G.Main && G.Main.state && G.Main.state.player);
    A.cfg.on = !!on; A.st.think = 0; A.st.pause = 0;
    if (on) { A.st.lastExpT = A.st.clock; A.st.lastExp = 0; say('Bật Tự Động Hành Trình: ' + A.goalName() + '.'); }
    else { C.state.auto = false; C.state.target = null; if (p) p.path = []; setStatus(''); say('Đã tắt Tự Động Hành Trình.'); }
    if (G.Events) G.Events.emit('autoChanged', { on: A.cfg.on });
  };
  A.goalName = () => (A.GOALS.find(g => g.id === A.cfg.goal) || A.GOALS[0]).name;
  // người chơi tự điều khiển: nhường quyền một lúc
  A.interrupt = sec => { if (A.cfg.on) A.st.pause = Math.max(A.st.pause, sec || 6); };

  // ---------- bản đồ & đường đi ----------
  const mapsOf = mid => Object.values(D.Maps).filter(m => (m.monsterSpawns || []).some(s => s.monster === mid)).map(m => m.id);
  A.nextHop = function (from, to) {
    if (from === to) return null; const q = [[from, null]], seen = new Set([from]);
    while (q.length) {
      const [m, first] = q.shift();
      for (const pt of (D.Maps[m] && D.Maps[m].portals) || []) {
        if (seen.has(pt.to) || !D.Maps[pt.to] || D.Maps[pt.to].dungeon) continue;
        const f = first || pt.to; if (pt.to === to) return f; seen.add(pt.to); q.push([pt.to, f]);
      }
    }
    return null;
  };
  // số chặng cổng từ bản đồ này tới bản đồ kia (không tìm được thì 1)
  A.distance = function (from, to) {
    if (from === to) return 0; const q = [[from, 0]], seen = new Set([from]);
    while (q.length) { const [m, d] = q.shift(); for (const pt of (D.Maps[m] && D.Maps[m].portals) || []) { if (pt.to === to) return d + 1; if (!seen.has(pt.to) && D.Maps[pt.to] && !D.Maps[pt.to].dungeon) { seen.add(pt.to); q.push([pt.to, d + 1]); } } }
    return 1;
  };
  const inTown = S => !!(D.Maps[S.mapId] && D.Maps[S.mapId].town && (!D.Maps[S.mapId].safeZone || G.Map.safeAt(S.player.tile)));   // phù đưa về thành gần nhất (không nhất thiết Sơn Hà Đế Đô): việc vặt làm được ở bất kỳ thành nào
  const free = p => p.inventory.filter(x => !x).length;
  // đi tới bản đồ `id`; true khi đã ở đó
  function goMap(S, id) {
    const p = S.player; if (S.mapId === id) return true;
    const nx = A.nextHop(S.mapId, id); if (!nx) return false;
    if (A.host.warp) { A.host.warp(id); return false; }
    if (viaItem(S, id)) return false;     // dùng lệnh bài / đang chờ hồi chiêu
    const pt = D.Maps[S.mapId].portals.find(q => q.to === nx); if (!pt) return false;
    C.state.auto = false; C.state.target = null;
    if (!p.path.length || A.st.repath <= 0) { A.st.repath = 1.5; p.setPath(G.Map.findPath(p.tile, pt)); }
    return false;
  }
  // đi bằng lệnh bài thay vì chạy bộ. Thông Thiên Lệnh (không hao) đi thẳng tới bản đồ đích; Hồi Thành Phù chỉ để về thành khi còn xa.
  // true = đã dịch chuyển hoặc đang chờ hồi chiêu (đừng chạy bộ lúc này)
  function viaItem(S, id) {
    const p = S.player, j = A.cfg.jobs, T = G.Travel, here = D.Maps[S.mapId]; if (!T || !here || here.dungeon || here.battleground || !D.Maps[id] || D.Maps[id].dungeon || D.Maps[id].battleground) return false;
    if (j.tele && A.host.tele && I.count(p, 'thong_thien_lenh') > 0 && T.entryCheck(p, id).ok) {
      const r = A.host.tele(id); if (r === 'ok') { A.st.cur = null; p.path = []; return true; } if (r === 'cooldown' || r === 'busy') return true;
    }
    if (j.scroll && A.host.scroll && id === TOWN && I.count(p, 'hoi_thanh_phu') > 0 && T.lastTown(p) !== S.mapId && A.distance(S.mapId, TOWN) >= 2) {
      if (T.now() - T.last < T.COOLDOWN) return true;
      if (A.host.scroll()) { p.path = []; return true; }
    }
    return false;
  }
  function travel(id) { if (A.host.travel) A.host.travel(id); else if (A.host.warp) A.host.warp(id); }

  // ---------- lựa chọn ----------
  // quái rơi vật phẩm này nhiều nhất (để đi săn khi nhiệm vụ cần thu thập)
  const dropper = (item, p) => { let best = null, rate = 0, low = null; const cap = p ? p.level + 5 : 999;   // chỉ đi săn loài vừa sức; không có thì loài cấp thấp nhất
    for (const m of Object.values(D.Monsters)) for (const d of m.drops || []) if (d.item === item && mapsOf(m.id).some(mp => !(D.Maps[mp].req && D.Maps[mp].req.sect))) { if (m.level <= cap && d.rate > rate) { best = m.id; rate = d.rate; } if (!low || m.level < D.Monsters[low].level) low = m.id; }
    return best || low; };
  function bandMap(p) { // bản đồ có quái hợp cấp nhất
    let best = null;
    for (const m of Object.values(D.Maps)) {
      if (m.safe || m.dungeon || m.battleground || A.st.avoid[m.id] > A.st.clock) continue;
      const lv = (m.monsterSpawns || []).map(s => D.Monsters[s.monster].level); if (!lv.length) continue;
      if (G.Travel && !G.Travel.gate(p, m.id).ok) continue;   // sơn môn khác phái / chưa đủ cấp: không vào được
      const fit = lv.filter(l => l <= p.level + 3), top = Math.max(0, ...fit); if (fit.length && Math.min(...lv) >= p.level - 40 && (!best || top > best.top)) best = { id: m.id, top };   // bãi quái có loài sát cấp mình nhất
    }
    return best ? best.id : 'huongthuy';
  }
  const hasFit = (mapId, p) => (D.Maps[mapId].monsterSpawns || []).some(sp => { const l = D.Monsters[sp.monster].level; return l <= p.level + 4 && l >= p.level - 9; }); // có loài quái đúng tầm cấp
  function setIgnore(mapId, only) { // chỉ đánh các loài trong `only`; không có thì bỏ qua quái quá mạnh hoặc quá yếu
    const p = A.S.player, ign = {};
    if (A.st.fightAll > A.st.clock) { C.state.ignore = ign; return; }   // đang bị kẹt: đánh mọi con quái còn sống
    const sps = D.Maps[mapId].monsterSpawns || [];
    for (const sp of sps) { const m = D.Monsters[sp.monster]; if (only ? !only.includes(sp.monster) : (m.level > p.level + 4 || m.level < p.level - 9)) ign[sp.monster] = true; }
    if (!only && sps.length && sps.every(sp => ign[sp.monster])) { C.state.ignore = {}; return; } // cả bản đồ toàn quái quá yếu/quá mạnh: vẫn đánh con nào gần nhất, không đứng yên
    C.state.ignore = ign;
  }
  const hpStock = p => I.count(p, 'hp_potion');
  const canDungeon = p => G.Dungeon && p.level >= G.Dungeon.MIN_LEVEL && G.Dungeon.remaining(p) > 0 && !G.Dungeon.state && A.st.dungeonCd <= 0 && p.hp > p.maxHp() * 0.8 && hpStock(p) >= 10;
  const bossDef = id => D.Bosses[id];
  function bossCandidate(p, from) { // boss đủ sức hạ, chưa vừa đánh, và không quá xa chỗ đang đứng
    return A.bossMaps().filter(m => A.distance(from, m.id) <= 3).filter(m => A.st.bossCd[m.boss] === undefined || A.st.bossCd[m.boss] <= A.st.clock)
      .filter(m => bossDef(m.boss) && p.level >= bossDef(m.boss).level - 2).sort((a, b) => bossDef(b.boss).level - bossDef(a.boss).level)[0] || null;
  }
  // nhiệm vụ khám phá (thăm cả chục bản đồ, có nơi nằm sau vùng quái cấp cao) chỉ nhận khi dịch chuyển thẳng được: có Thông Thiên Lệnh
  const wantsQuest = (p, q) => !q.explore || (A.cfg.jobs.tele && I.count(p, 'thong_thien_lenh') > 0 && p.level >= q.minLevel + 5);   // đi khám phá khi đã dư sức, đừng bỏ luyện cấp
  // nhiệm vụ: trả về việc cần làm kế tiếp, hoặc null
  function questActivity(p) {
    const Q = G.Quests, Pt = G.Party, pq = Pt && Pt.questProgress(p);
    if (pq && pq.ready && A.st.questBlock <= A.st.clock) return { kind: 'town', why: 'trả nhiệm vụ tổ đội' };
    for (const id of Object.keys(p.quests.active)) {
      if (Q.status(p, id) === 'ready' && A.st.questBlock <= A.st.clock) return { kind: 'town', why: 'trả nhiệm vụ' };
      if (Q.status(p, id) === 'ready') continue;
      const q = D.Quests[id];
      for (let i = 0; i < q.objectives.length; i++) {
        const o = q.objectives[i], pr = Q.progress(p, id)[i]; if (pr.done) continue;
        if (o.type === 'kill' || o.type === 'collect') {
          const mid = o.type === 'kill' ? o.monster : dropper(o.item, p);
          if (!mid) return { kind: 'grind', map: bandMap(p), why: id };
          const ms = mapsOf(mid); if (ms.length) return { kind: 'hunt', map: ms[0], only: [mid], why: id };
        }
        if (o.type === 'visit') return { kind: 'visit', map: o.map, why: id };
        if (o.type === 'boss') { const m = Object.values(D.Maps).find(x => x.boss === o.boss); if (m) return { kind: 'boss', map: m.id, boss: o.boss, why: id }; }
        if (o.type === 'sect') return { kind: 'town', why: 'vào môn phái' };
      }
    }
    if (pq && !pq.ready && D.PartyQuests[pq.id].type === 'kill' && Pt.members(p).length) return { kind: 'grind', map: bandMap(p), why: 'nhiệm vụ tổ đội' };
    if (Object.values(D.Quests).some(q => !q.daily && wantsQuest(p, q) && Q.status(p, q.id) === 'available' && p.level >= q.minLevel)) return { kind: 'town', why: 'nhận nhiệm vụ' };
    return null;
  }
  // lý do phải về thành, hoặc null
  function needTown(p) {
    const cfg = A.cfg, j = cfg.jobs, lu = G.Economy.balance(p, 'luong');
    if (j.supplies && hpStock(p) < Math.min(12, Math.ceil(cfg.hpStock / 5)) && lu >= 200) return 'mua thuốc';
    if (j.sect && p.level >= 10 && !p.sect) return 'vào môn phái';
    if (A.st.optCd > A.st.clock) return null;       // các chuyến không gấp: cách nhau ít nhất một lúc
    if (j.gear && free(p) < 3) return 'dọn túi';
    if ((j.gear && bestBuys(p).length) || (j.forge && forgeWorth(p))) return 'mua sắm & rèn đồ';
    return null;
  }
  A.activity = function (S) {
    const p = S.player, cfg = A.cfg, j = cfg.jobs, st = A.st;
    const t = needTown(p); if (t) return { kind: 'town', why: t };
    // đang giao chiến với boss thì đánh cho xong (chỉ bỏ khi máu quá thấp hoặc hết thuốc), không đổi ý giữa chừng
    const cur = st.cur, B = G.Boss.entity;
    if (cur && cur.kind === 'boss' && S.mapId === cur.map && B && B.mapId === S.mapId && B.state !== 'dead' && p.hp > p.maxHp() * 0.3 && hpStock(p) >= 3) return cur;
    if (cfg.goal === 'farm') return { kind: 'grind', map: cfg.farmMap };
    if (cfg.goal === 'boss') { const m = A.bossMaps().find(x => x.boss === cfg.bossId); if (m) return { kind: 'boss', map: m.id, boss: m.boss, goal: true }; }
    if (cfg.goal === 'siege' && G.PvP && st.siegeCd <= 0) return { kind: 'siege' };
    if (cfg.goal === 'dungeon' && j.dungeon && G.Dungeon && p.level >= G.Dungeon.MIN_LEVEL && G.Dungeon.remaining(p) > 0 && !G.Dungeon.state) return canDungeon(p) ? { kind: 'dungeon' } : { kind: 'rest' };
    if (j.quests || cfg.goal === 'quests') { const q = questActivity(p); if (q) return q; }
    if (cfg.goal === 'free') {
      if (j.dungeon && canDungeon(p)) return { kind: 'dungeon' };
      if (j.boss && hpStock(p) >= 15 && p.hp > p.maxHp() * 0.7) { const m = bossCandidate(p, S.mapId); if (m) return { kind: 'boss', map: m.id, boss: m.boss }; }
      if (j.siege && G.PvP && st.siegeCd <= 0 && st.clock > 600) return { kind: 'siege' };
    }
    const here = D.Maps[S.mapId] && !D.Maps[S.mapId].safe && !D.Maps[S.mapId].dungeon && !D.Maps[S.mapId].battleground ? S.mapId : null;
    return { kind: 'grind', map: j.levelMap || !here || !hasFit(here, p) ? bandMap(p) : here }; // đang đứng ở bản đồ toàn quái quá yếu / quá mạnh so với cấp thì đi nơi hợp cấp
  };

  // ---------- việc vặt ----------
  const score = (it, e) => it.type === 'weapon' ? (it.dmgMin + it.dmgMax) / 2 * I.plusMul(e && e.plus) : (it.def || 0) + (it.hpBonus || 0) / 8;
  A.equipBest = function (p) {
    let changed = false;
    for (let i = 0; i < p.inventory.length; i++) {
      const s = p.inventory[i]; if (!s) continue; const it = D.Items[s.id];
      if (!it || !GEAR.includes(it.type) || p.level < (it.reqLevel || 1)) continue;
      if (it.type === 'weapon' && p.sect) { const rt = A.route(p); if (rt && it.wtype !== rt.weapon) continue; }   // giữ binh khí đúng lộ tuyến
      const slots = it.type === 'ring' ? ['ring1', 'ring2'] : [it.type], cur = slots.map(k => p.equipment[k]);
      const offRoute = e => it.type === 'weapon' && p.sect && A.route(p) && D.Items[e.id].wtype !== A.route(p).weapon;
      const worst = cur.map((e, k) => ({ k, v: e && e.dur > 0 && !offRoute(e) ? score(D.Items[e.id], e) : -1 })).sort((a, b) => a.v - b.v)[0];
      if (score(it, s) > worst.v + 1e-9 && I.equip(p, i).ok) changed = true;
    }
    return changed;
  };
  // lộ tuyến tự động theo: loại binh khí đang cầm nếu phái có lộ tuyến đó, không thì lộ tuyến đầu của phái
  A.route = function (p) { const sd = p.sect && D.Sects[p.sect]; if (!sd) return null; const w = G.Skills.heldType(p), rs = sd.routes.filter(r => r.kind === 'weapon'); return rs.find(r => r.weapon === w) || rs[0]; };
  A.learnSkills = function (p) {
    const rt = A.route(p), sect = p.sect ? D.Sects[p.sect].skills.filter(id => !rt || D.Skills[id].route === rt.id || D.Skills[id].route === 'ht') : [];   // điểm kỹ năng chỉ cộng vào võ công môn phái: một lộ tuyến + hàng hỗ trợ
    let n = 0;
    if (G.Stats && p.potential > 0) { G.Stats.suggest(p); }   // điểm tiềm năng chia theo hệ số của phái
    for (let guard = 0; guard < 80 && p.skillPoints > 0; guard++) {
      const ids = sect.filter(id => G.Skills.canLearn(p, id).ok); if (!ids.length) break;
      const fresh_ = ids.filter(id => !p.learnedSkills[id]), pick = (fresh_.length ? fresh_ : ids).sort((a, b) => D.Skills[b].tier - D.Skills[a].tier)[0];
      if (G.Skills.learn(p, pick)) n++; else break;
    }
    return n;
  };
  function declutter(p) { // bán đồ không còn dùng tới (giữ 1 bản món mạnh hơn / đồ bộ), mở rương, nếu túi vẫn đầy thì bán bớt đồ rẻ
    const equipped = id => Object.values(p.equipment).filter(e => e && e.id === id).length;
    let sold = 0;
    for (let i = p.inventory.length - 1; i >= 0; i--) {
      const s = p.inventory[i]; if (!s) continue; const it = D.Items[s.id]; if (!GEAR.includes(it.type)) continue;
      const earlier = p.inventory.slice(0, i).filter(x => x && x.id === s.id).length + equipped(s.id);
      if (!C.worthKeeping(p, it, earlier) && G.Economy.sell(p, i, 1)) sold++;
    }
    const openChests = () => { for (let i = 0; i < p.inventory.length; i++) { const s = p.inventory[i]; if (s && D.Items[s.id].type === 'chest' && free(p) > 0) I.useItem(p, i); } };
    openChests();
    if (free(p) < 4) { // bán bớt: ngọc cấp thấp, trứng thừa không bán; thuốc, vật liệu, rương, ngựa luôn giữ
      const junk = p.inventory.map((s, i) => ({ s, i })).filter(x => x.s && D.Items[x.s.id].type === 'gem' && D.Items[x.s.id].gem.tier <= 1 && x.s.qty < 3).sort((a, b) => D.Items[a.s.id].price - D.Items[b.s.id].price);
      for (const x of junk) { if (free(p) >= 4) break; if (G.Economy.sell(p, x.i, x.s.qty)) sold++; }
      openChests();
    }
    return sold;
  }
  // món trong tiệm đáng mua: tốt hơn món đang mặc ở ô đó (chừa lại tiền dự trữ)
  function bestBuys(p) {
    const shop = D.Shops.tapHoa, out = []; let money = G.Economy.balance(p, 'luong') - Math.max(A.cfg.reserve, 2000);
    for (const slotType of GEAR) {
      const cand = shop.stock.filter(e => e.cur === 'luong' && D.Items[e.item] && D.Items[e.item].type === slotType && D.Items[e.item].reqLevel <= p.level && G.Economy.priceOf(e) <= money);
      const best = cand.sort((a, b) => score(D.Items[b.item]) - score(D.Items[a.item]))[0]; if (!best) continue;
      const eq = (slotType === 'ring' ? [p.equipment.ring1, p.equipment.ring2] : [p.equipment[slotType]]).filter(Boolean);
      const have = Math.min(...eq.map(e => score(D.Items[e.id], e)), slotType === 'ring' && eq.length < 2 ? -1 : Infinity);
      if (!eq.length || score(D.Items[best.item]) > have) { out.push(best.item); money -= G.Economy.priceOf(best); }
    }
    return out;
  }
  function buyGear(p) { let n = 0; for (const id of bestBuys(p)) if (G.Economy.buy(p, 'tapHoa', id, 1).ok) n++; return n; }
  // có việc rèn đáng làm không (đủ huyền tinh + tiền, chưa tới mức đã chọn, không vượt mức an toàn khi thiếu sách bảo hộ)
  function forgeWorth(p) {
    const F = G.Forge; if (!F) return false;
    return F.SLOTS.some(slot => {
      const e = p.equipment[slot]; if (!e) return false; const plus = e.plus || 0;
      if (plus >= Math.min(A.cfg.enhanceTo, F.MAXPLUS) || (plus >= F.SAFE && I.count(p, 'manh_sach_ren') < F.PROTECT)) return false;
      const c = F.cost(plus, D.Items[e.id]); return I.count(p, 'huyen_tinh') >= c.stone && G.Economy.balance(p, 'luong') - c.luong >= Math.max(A.cfg.reserve, 1000);
    });
  }
  const SCROLLS = 3;
  function buyPotions(p) {
    const cfg = A.cfg, buy = (id, want) => {
      const e = D.Shops.tapHoa.stock.find(x => x.item === id); if (!e || want <= 0) return;
      const n = Math.min(want, Math.floor(G.Economy.balance(p, e.cur) / G.Economy.priceOf(e))); if (n > 0) G.Economy.buy(p, 'tapHoa', id, n);
    };
    buy('hp_potion', cfg.hpStock - I.count(p, 'hp_potion')); buy('mp_potion', cfg.mpStock - I.count(p, 'mp_potion'));
    if (cfg.jobs.tele && I.count(p, 'thong_thien_lenh') < 1) buy('thong_thien_lenh', 1);                       // Kim Bính: mua một lần dùng mãi
    if (cfg.jobs.scroll && I.count(p, 'thong_thien_lenh') < 1) buy('hoi_thanh_phu', SCROLLS - I.count(p, 'hoi_thanh_phu'));   // đã có lệnh bài thì khỏi tốn phù
  }
  // cường hóa đến mức đã chọn (không bao giờ tụt quá mức an toàn), khảm ngọc, ghép ngọc
  A.forgeAll = function (p) {
    const F = G.Forge; if (!F) return 0; let n = 0, did = true, guard = 0;
    const keep = Math.max(A.cfg.reserve, 1000);
    for (const id of Object.keys(D.Items).filter(k => D.Items[k].type === 'gem')) while (I.count(p, id) >= 3 && F.combine(p, id).ok) n++;
    while (did && guard++ < 60) {
      did = false;
      for (const slot of F.SLOTS) {
        const e = p.equipment[slot]; if (!e || (e.plus || 0) >= Math.min(A.cfg.enhanceTo, F.MAXPLUS)) continue;
        const protect = (e.plus || 0) >= F.SAFE && I.count(p, 'manh_sach_ren') >= F.PROTECT;
        if ((e.plus || 0) >= F.SAFE && !protect) continue;
        const cost = F.cost(e.plus || 0, D.Items[e.id]); if (G.Economy.balance(p, 'luong') - cost.luong < keep) continue;
        const r = F.enhance(p, slot, { protect }); if (r.ok) { did = true; n++; }
      }
    }
    for (const slot of F.SLOTS) {
      const e = p.equipment[slot]; if (!e || e.gem) continue;
      const gems = Object.keys(D.Items).filter(k => D.Items[k].type === 'gem' && I.count(p, k) > 0).sort((a, b) => D.Items[b].gem.tier - D.Items[a].gem.tier);
      if (gems.length && G.Economy.balance(p, 'luong') > keep + F.sockCost(D.Items[gems[0]]) && F.socket(p, slot, gems[0]).ok) n++;
    }
    return n;
  };
  function dailyStuff(p) {
    let n = 0;
    if (A.host.claimDaily && A.host.claimDaily()) n++;
    for (const lv of Object.keys(G.Dialogue.MILESTONES).map(Number)) if (p.level >= lv && !p.milestonesClaimed.includes(lv) && G.Dialogue.claimMilestone(p, lv).ok) n++;
    if (G.Guild && G.Guild.stipendReady && G.Guild.stipendReady(p) && G.Guild.claimStipend(p).ok) n++;
    return n;
  }
  // việc vặt không cần ở thành: chạy định kỳ
  function maintain(S) {
    const p = S.player, j = A.cfg.jobs;
    if (j.gear) { A.equipBest(p); }
    if (j.skills) A.learnSkills(p);
    if (j.pet && !p.pet && I.count(p, 'trung_thu_cung') > 0) I.useItem(p, I.findItem(p, 'trung_thu_cung'));
    if (j.daily && A.st.clock - A.st.claimT > 60) { A.st.claimT = A.st.clock; dailyStuff(p); }
  }
  // mọi việc vặt ở thành, làm một lượt
  A.town = function (S) {
    const p = S.player, cfg = A.cfg, j = cfg.jobs, Q = G.Quests, notes = [];
    if (j.sect && p.level >= 10 && !p.sect) { const sid = A.ownSect(p); if (G.Sects.join(p, sid).ok) notes.push('vào phái ' + D.Sects[sid].name); }
    if (j.gear) { const s0 = declutter(p); if (s0) notes.push('bán ' + s0 + ' món'); }
    if (j.quests || cfg.goal === 'quests') for (let g = 0; g < 6; g++) {
      let moved = false;
      for (const id of Object.keys(p.quests.active)) if (Q.status(p, id) === 'ready' && Q.turnIn(p, id).ok) { moved = true; notes.push('trả ' + D.Quests[id].name); }
      for (const id of Q.offered(p, 'quan_su')) if (Q.status(p, id) === 'available' && p.level >= D.Quests[id].minLevel && wantsQuest(p, D.Quests[id]) && Q.accept(p, id).ok) { moved = true; notes.push('nhận ' + D.Quests[id].name); }
      if (!moved) break;
    }
    if ((j.quests || cfg.goal === 'quests') && G.Party) { // nhiệm vụ tổ đội: trả khi xong, nhận cái mới khi có đồng đội
      const Pt = G.Party, pq = Pt.questProgress(p); if (pq && pq.ready && Pt.questTurnIn(p).ok) notes.push('trả NV tổ đội ' + pq.name);
      for (const x of Pt.questList(p)) if (x.status === 'available' && p.level >= x.minLevel && Pt.questAccept(p, x.id).ok) { notes.push('nhận NV tổ đội ' + x.name); break; }
    }
    if (j.supplies) buyPotions(p);
    if (j.gear) { const r = I.repair(p); if (r.ok && r.cost) notes.push('sửa đồ ' + r.cost); }
    if (j.gear) { const b = buyGear(p); A.equipBest(p); const s = declutter(p); if (b) notes.push('mua ' + b + ' món'); if (s) notes.push('bán ' + s + ' món'); }
    for (const id of Object.keys(p.quests.active)) if (Q.status(p, id) === 'ready') { A.st.questBlock = A.st.clock + 300; notes.push('chưa trả được ' + D.Quests[id].name + ' (túi đầy?)'); }
    if (j.skills) A.learnSkills(p);
    if (j.pet && !p.pet && I.count(p, 'trung_thu_cung') > 0) { I.useItem(p, I.findItem(p, 'trung_thu_cung')); notes.push('ấp trứng'); }
    if (j.forge) { const n = A.forgeAll(p); if (n) notes.push('rèn/khảm ' + n + ' lần'); }
    if (j.daily) dailyStuff(p);
    A.st.lastTown = A.st.clock; A.st.optCd = A.st.clock + (notes.length ? 900 : 3000); A.st.busy = Math.max(A.st.busy, A.host.warp ? 25 : 3);
    say('Việc vặt ở thành xong' + (notes.length ? ': ' + notes.join(', ') : '') + '.');
  };

  // ---------- chiến trường ----------
  function siegeStep(S) {
    const P = G.PvP, p = S.player; C.state.auto = true; C.state.target = null;
    if (A.st.repath > 0 || p.path.length || P.state.down > 0) return;
    let foe = false; for (const b of S.bots) if (b.faction !== p.faction && b.hp > 0 && dist(b.tile, p.tile) <= 8) { foe = true; break; }
    if (foe) return;
    const enemy = P.banner(p.faction === 'Tong' ? 'Kim' : 'Tong'), home = P.banner(p.faction), goal = enemy.cd > 0 ? home : enemy;
    A.st.repath = 2; p.setPath(G.Map.findPath(p.tile, { x: goal.x + U.randInt(-2, 2), y: goal.y + U.randInt(-2, 2) }).slice(0, 16));
  }

  // ---------- thực thi một việc ----------
  function run(S, a) {
    const p = S.player, st = A.st, cfg = A.cfg, mname = id => (D.Maps[id] && D.Maps[id].name) || id;
    st.cur = a;
    if (a.kind === 'town') {
      setStatus('Về thành: ' + a.why);
      if (inTown(S)) { if (p.mounted && G.Mount) G.Mount.toggle(p); A.town(S); return; }
      mount(p); goMap(S, TOWN); return;
    }
    if (a.kind === 'rest') { setStatus('Nghỉ hồi sức ở thành'); if (inTown(S) || goMap(S, TOWN)) { C.state.auto = false; C.state.target = null; if (p.mounted && G.Mount) G.Mount.toggle(p); } else mount(p); return; }
    if (a.kind === 'dungeon') {
      const r = G.Dungeon.enter(p); if (!r.ok) { st.dungeonCd = 600; return; }
      st.inDungeon = 1; st.dTime = 0; st.busy = A.host.warp ? 40 : 0; setStatus('Vào phó bản'); say('Vào phó bản.'); travel(G.Dungeon.MAP); return;
    }
    if (a.kind === 'siege') {
      setStatus('Vào chiến trường'); if (A.host.startSiege && A.host.startSiege()) { say('Vào Chiến trường Tống – Kim.'); st.siegeCd = 1800; } else st.siegeCd = 120; return;
    }
    // đi tới bản đồ mục tiêu
    if (!goMap(S, a.map)) { mount(p); setStatus(`Đi tới ${mname(a.map)}` + (a.kind === 'boss' ? ' săn boss' : '')); return; }
    if (p.mounted && G.Mount) G.Mount.toggle(p);
    if (a.kind === 'visit') { setStatus('Đến ' + mname(a.map)); C.state.auto = true; setIgnore(a.map); return; }
    if (a.kind === 'boss') {
      const b = G.Boss.entity, def = bossDef(a.boss);
      if (!b || b.mapId !== S.mapId || b.state === 'dead') { st.bossCd[a.boss] = st.clock + 240; setStatus('Boss chưa xuất hiện'); say(`${def.name} chưa xuất hiện, thử lại sau.`); if (a.goal) { cfg.goal = 'free'; say('Chuyển sang chế độ Tự do.'); } return; }
      setStatus('Đánh ' + def.name); C.state.auto = true; C.state.ignore = Object.fromEntries((D.Maps[a.map].monsterSpawns || []).map(s => [s.monster, true])); C.state.target = b; return;
    }
    setStatus(`${a.kind === 'hunt' ? 'Săn quái nhiệm vụ' : 'Luyện cấp'} tại ${mname(a.map)}`); setIgnore(a.map, a.only); C.state.auto = true;
    if (D.Maps[S.mapId].safeZone && G.Map.safeAt(p.tile)) { // đang đứng trong khu dân cư của bản đồ có bãi quái bao quanh: trong khu an toàn không đánh được, phải ra tới bãi trước
      const ign = C.state.ignore || {}, sps = (D.Maps[S.mapId].monsterSpawns || []).filter(sp => !ign[sp.monster]), go = (sps.length ? sps : D.Maps[S.mapId].monsterSpawns || []).slice().sort((u, v) => Math.hypot(u.x - p.tile.x, u.y - p.tile.y) - Math.hypot(v.x - p.tile.x, v.y - p.tile.y))[0];
      if (go && (!p.path.length || st.repath <= 0)) { st.repath = 1; p.setPath(G.Map.findPath(p.tile, { x: go.x, y: go.y })); }
    }
  }
  function mount(p) { if (A.cfg.jobs.mount && G.Mount && p.equipment.mount && !p.mounted) G.Mount.toggle(p); }
  const expTotal = p => { let t = p.exp; for (let l = 1; l < p.level; l++) t += G.Entities.expToNext(l); return t; };

  A.tick = function (dt, S) {
    const cfg = A.cfg, st = A.st; A.S = S; if (!cfg.on || !S || !S.player) return;
    const p = S.player; st.clock += dt; st.repath -= dt; st.dungeonCd -= dt; st.siegeCd -= dt;
    C.state.hpPct = cfg.hpPct / 100; C.state.mpPct = cfg.mpPct / 100;
    if (cfg.jobs.gear) { C.state.autoLoot = true; C.state.autoDismantle = true; C.state.autoMerge = true; }   // đồ thừa tự rã ngay khi nhặt, túi không đầy nhanh
    if (cfg.stopLevel && p.level >= cfg.stopLevel) { say(`Đã đạt cấp ${p.level}, dừng Tự Động Hành Trình.`); A.setOn(false, S); return; }
    if (A.host.loading && A.host.loading()) return;
    if (st.pause > 0) { st.pause -= dt; setStatus('Tạm nhường cho bạn điều khiển…'); return; }
    if (st.busy > 0) { st.busy -= dt; p.regen(dt); setStatus('Đang làm việc vặt…'); return; }
    if (G.PvP && G.PvP.state.active) { setStatus('Chiến trường'); siegeStep(S); return; }
    if (!st.inDungeon && G.Dungeon && G.Dungeon.state && S.mapId === G.Dungeon.MAP) { st.inDungeon = 1; st.dTime = 0; }   // bạn tự vào phó bản rồi mới bật Hành Trình
    if (st.inDungeon > 0) { dungeonStep(S, dt); return; }
    maintain(S);
    st.think -= dt;
    if (st.think <= 0) { st.think = 3; run(S, A.activity(S)); }
    // đuổi theo boss mỗi nhịp: boss thế giới không nằm trong danh sách tự chọn mục tiêu
    const a = st.cur;
    if (a && a.kind === 'boss' && S.mapId === a.map) {
      const b = G.Boss.entity;
      if (b && b.mapId === S.mapId && b.state !== 'dead') { C.state.target = b; if (dist(b.tile, p.tile) > 1.5 && (!p.path.length || st.repath <= 0)) { st.repath = 0.8; p.setPath(G.Map.findPath(p.tile, b.tile).slice(0, -1)); } }
    }
    // bị kẹt: không lên kinh nghiệm quá lâu → đổi bản đồ
    const et = expTotal(p);
    if (et > st.lastExp) { st.lastExp = et; st.lastExpT = st.clock; }
    else if (st.clock - st.lastExpT > 420 && a && (a.kind === 'grind' || a.kind === 'hunt')) {
      st.stuckFlag = { t: Math.round(st.clock), lv: p.level, map: S.mapId, plan: a.kind + ':' + (a.why || a.map), hp: Math.round(p.hp), pot: hpStock(p) };
      st.lastExpT = st.clock; st.fightAll = st.clock + 300; say(`Không lên kinh nghiệm ở ${D.Maps[a.map].name}, đánh mọi quái còn sống.`); st.think = 0; p.path = [];
    }
  };
  // trong phó bản: tự đánh đến hết, rồi ra cổng
  function dungeonStep(S, dt) {
    const st = A.st, Dn = G.Dungeon; st.dTime = (st.dTime || 0) + dt;
    const leave = () => { st.inDungeon = 0; st.dTime = 0; st.fin = 0; };
    if (S.mapId !== Dn.MAP) { if (!Dn.state || st.dTime > 90) leave(); else setStatus('Đang vào phó bản…'); return; }
    const ds = Dn.state; if (!ds) { leave(); return; }
    C.state.auto = true; C.state.ignore = {}; setStatus('Phó bản: ' + (Dn.hudText() || '…'));
    if (ds.phase !== 'clear' && ds.phase !== 'fail') return;
    st.fin = (st.fin || 0) + dt; if (st.fin < 3) return;
    say(ds.phase === 'clear' ? 'Hoàn thành phó bản.' : 'Phó bản thất bại.'); if (ds.phase === 'fail') st.dungeonCd = 900;
    leave(); Dn.state = null; travel(TOWN); st.busy = A.host.warp ? 20 : 0;
  }
  // người chơi chết: ghi nhận; boss mà chết liên tiếp thì bỏ cuộc một lúc
  G.Events.on('playerDied', () => {
    const st = A.st, a = st.cur; st.deaths.push({ t: st.clock, kind: a && a.kind, map: a && a.map }); st.think = 0; st.inDungeon = 0;
    if (!A.cfg.on || !a) return; say('Bị trọng thương, về thành hồi phục.');
    if (a.kind === 'boss') {
      const recent = st.deaths.filter(d => d.kind === 'boss' && d.map === a.map && st.clock - d.t < 900).length;
      if (recent >= 2) { st.bossCd[a.boss] = st.clock + 1800; say('Chết liên tiếp trước boss, tạm bỏ cuộc 30 phút.'); if (a.goal) { A.cfg.goal = 'free'; say('Chuyển sang chế độ Tự do.'); } }
    } else if (a.kind === 'grind' || a.kind === 'hunt') {
      const recent = st.deaths.filter(d => d.map === a.map && st.clock - d.t < 900).length;
      if (recent >= 3 && A.cfg.goal === 'farm') { say(`Chết quá nhiều ở ${D.Maps[a.map].name} (quái quá mạnh), chuyển sang chế độ Tự do.`); A.cfg.goal = 'free'; }
      if (recent >= 3) { st.avoid[a.map] = st.clock + 900; say(`Chết nhiều ở ${D.Maps[a.map].name}, tạm tránh nơi này.`); }
    }
  });
  G.Events.on('bossKilled', e => { const id = e && e.boss && e.boss.def && e.boss.def.id; if (id) { A.st.bossCd[id] = A.st.clock + 1800; A.st.think = 0; } });
  G.Events.on('siegeEnded', () => { A.st.siegeCd = Math.max(A.st.siegeCd, 1800); });
})();
