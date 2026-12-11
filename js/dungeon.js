(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const D = G.Dungeon = { state: null, today: () => new Date().toISOString().slice(0, 10) };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  D.MAP = 'phoban_hang'; D.MIN_LEVEL = 20; D.DAILY = 3; D.TIME = 600; D.WAVES = [5, 7, 9]; D.WAVE_DELAY = 2;
  D.reset = () => { D.state = null; };
  D.sanitize = function (o) {
    const s = o && typeof o === 'object' ? o : {};
    const int = (v, hi) => (Number.isFinite(v) && v > 0 ? Math.min(hi, Math.floor(v)) : 0);
    return { date: typeof s.date === 'string' ? s.date.slice(0, 10) : '', entries: int(s.entries, 99), best: Number.isFinite(s.best) && s.best > 0 ? Math.round(s.best) : null, clears: int(s.clears, 1e6) };
  };
  const rec = p => (p.dungeon = D.sanitize(p.dungeon));
  D.remaining = function (p) { const d = rec(p); return d.date === D.today() ? Math.max(0, D.DAILY - d.entries) : D.DAILY; };
  D.canEnter = function (p) {
    if (p.level < D.MIN_LEVEL) return { ok: false, reason: 'level' };
    if (D.state) return { ok: false, reason: 'active' };
    if (D.remaining(p) <= 0) return { ok: false, reason: 'limit' };
    return { ok: true };
  };
  D.REASON = { level: `Cần đạt cấp ${D.MIN_LEVEL} mới vào được phó bản.`, limit: `Hôm nay bạn đã dùng hết ${D.DAILY} lượt phó bản, mai quay lại nhé.`, active: 'Bạn đang trong một phó bản.' };
  D.enter = function (p) {
    const c = D.canEnter(p); if (!c.ok) return c;
    const d = rec(p); if (d.date !== D.today()) { d.date = D.today(); d.entries = 0; }
    d.entries++;
    D.state = { phase: 'start', wave: 0, t: 0, alive: [], boss: null, entered: false, delay: 0, level: p.level };
    return { ok: true };
  };
  D.recordClear = function (p, sec) { const d = rec(p); d.clears++; if (!d.best || sec < d.best) d.best = Math.max(1, Math.round(sec)); };
  D.pickSpecies = function (lv) {
    const all = Object.values(G.Data.Monsters).sort((a, b) => a.level - b.level), ok = all.filter(m => m.level <= lv);
    return (ok.length >= 2 ? ok.slice(-3) : all.slice(0, 2)).map(m => m.id);
  };
  // phó bản đánh theo đợt nhiều quái cùng lúc nên sát thương/máu từng con thấp hơn quái ngoài đồng
  D.scaleDef = (base, lv) => { const m = G.Balance.monster(lv); return Object.assign({}, base, { level: lv, hp: Math.round(m.hp * 0.8), dmg: Math.round(m.dmg * 0.7), exp: m.exp, luong: m.luong, aggroRange: 9 }); };   // đánh theo đợt, quái xúm lại: yếu hơn quái ngoài bãi một chút
  D.bossDef = function (lv) {
    const base = Object.values(G.Data.Bosses).reduce((a, b) => (Math.abs(a.level - lv) <= Math.abs(b.level - lv) ? a : b));
    return Object.assign({}, base, Object.assign({ level: lv, exp: 0, luong: 0, drops: [], aggroRange: 10, speed: 1.5 }, (b => ({ hp: Math.round(b.hp * 0.3), dmg: Math.round(b.dmg * 0.8) }))(G.Balance.boss(lv))));
  };
  function spot(near) {
    const m = G.Map.current;
    for (let i = 0; i < 60; i++) {
      const x = U.randInt(10, m.w - 4), y = U.randInt(4, m.h - 4);
      if (G.Map.isWalkable(x, y) && Math.hypot(x - near.x, y - near.y) >= 5) return { x, y };
    }
    return { x: m.w - 6, y: Math.floor(m.h / 2) };
  }
  function spawn(S, def, boss) {
    const t = spot(S.player.tile), mon = new G.Entities.Monster(def, t.x, t.y);
    mon.noRespawn = true; if (boss) mon.isBoss = true; S.monsters.push(mon); return mon;
  }
  function spawnWave(S, n) {
    const st = D.state, ids = D.pickSpecies(st.level); st.wave = n; st.phase = 'wave'; st.alive = [];
    for (let i = 0; i < D.WAVES[n - 1]; i++) st.alive.push(spawn(S, D.scaleDef(G.Data.Monsters[ids[i % ids.length]], st.level), false));
    say(`Phó bản: đợt ${n}/${D.WAVES.length} xuất hiện!`, '#ffd24a');
  }
  function spawnBoss(S) {
    const st = D.state; st.phase = 'boss'; st.boss = spawn(S, D.bossDef(st.level), true); st.alive = [st.boss];
    say('Phó bản: Trùm U Minh Quật xuất hiện!', '#ff6a5a');
  }
  const drop = (S, item, qty) => {
    if (G.Inventory.add(S.player, item, qty)) return true;
    S.drops.push({ id: Math.random().toString(36).slice(2), item, qty, tile: { x: S.player.tile.x, y: S.player.tile.y }, ttl: 120 }); return false;
  };
  // trang bị phần thưởng phó bản: bậc theo cấp người chơi (bậc hiện tại và bậc ngay dưới), nên có cả đồ cấp 80-90
  D.gearPool = function (level) {
    const GB = G.Data.GearByTier || {}, hi = Math.min(90, Math.max(10, Math.floor(level / 10) * 10));
    return [].concat(GB[hi - 10] || [], GB[hi] || []);
  };
  D.gearReward = function (level, r) { const pool = D.gearPool(level); return pool[Math.min(pool.length - 1, Math.max(0, Math.floor(r * pool.length)))]; };
  D.finish = function (S) {
    const st = D.state, p = S.player; if (!st || st.phase === 'clear') return;
    st.phase = 'clear'; const sec = st.t;
    p.gainExp(p.level * 120 + 500); G.Economy.earn(p, 'luong', p.level * 300);
    const gem = ['do', 'lam', 'luc', 'tim', 'vang'][U.randInt(0, 4)];
    let full = !drop(S, 'ruong_hong_anh', 1);
    full = !drop(S, 'huyen_tinh', U.randInt(4, 8)) || full;
    full = !drop(S, `ngoc_${gem}_${p.level >= 50 ? 2 : 1}`, 1) || full;
    if (U.chance(0.15)) drop(S, 'trung_thu_cung', 1);
    if (U.chance(0.4)) { const id = D.gearReward(p.level, U.rand()); if (id) { drop(S, id, 1); say(`Phần thưởng thêm: ${G.Data.Items[id].name}!`, '#ffd24a'); } }
    D.recordClear(p, sec);
    say(`Hoàn thành phó bản trong ${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}! Nhận EXP, Ngân Lượng, Rương Hồng Ảnh, Huyền Tinh và Ngọc.`, '#7be07b');
    if (full) say('Túi đầy: phần thưởng rơi dưới chân, hãy nhặt lên.', '#ffd24a');
    G.Events.emit('dungeonCleared', { time: sec });
  };
  function fail(reason) {
    const st = D.state; if (!st || st.phase === 'fail' || st.phase === 'clear') return;
    st.phase = 'fail'; say(reason === 'time' ? 'Hết giờ! Phó bản thất bại.' : 'Bạn đã gục ngã. Phó bản thất bại.', '#ff6a5a');
    G.Events.emit('dungeonFailed', { reason });
  }
  D.tick = function (dt, S) {
    const st = D.state; if (!st) return;
    if (S.mapId !== D.MAP) { if (st.entered) D.state = null; return; }
    st.entered = true;
    for (let i = S.monsters.length - 1; i >= 0; i--) { const m = S.monsters[i]; if (m.noRespawn && m.state === 'dead') { m.rot = (m.rot || 0) + dt; if (m.rot > 3) S.monsters.splice(i, 1); } }
    if (st.phase === 'clear' || st.phase === 'fail') return;
    st.t += dt;
    if (S.player.dead) return fail('dead');
    if (st.t > D.TIME) return fail('time');
    if (st.phase === 'start') return spawnWave(S, 1);
    if (!st.alive.every(m => m.state === 'dead')) { st.delay = 0; return; }
    if (st.phase === 'boss') return D.finish(S);
    st.delay += dt; if (st.delay < D.WAVE_DELAY) return;
    st.delay = 0; if (st.wave < D.WAVES.length) spawnWave(S, st.wave + 1); else spawnBoss(S);
  };
  // dòng trạng thái cho HUD
  D.hudText = function () {
    const st = D.state; if (!st || !st.entered) return '';
    const left = Math.max(0, Math.ceil(D.TIME - st.t)), clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (st.phase === 'clear') return 'Phó bản: HOÀN THÀNH — ra cổng để rời đi';
    if (st.phase === 'fail') return 'Phó bản: THẤT BẠI — ra cổng để rời đi';
    const left2 = st.alive.filter(m => m.state !== 'dead').length;
    return st.phase === 'boss' ? `Phó bản: Trùm — còn ${clock}` : `Phó bản: Đợt ${Math.max(1, st.wave)}/${D.WAVES.length} (còn ${left2} quái) — ${clock}`;
  };
})();
