(function () {
  // Logic hoạt ảnh (không vẽ): hướng 8 chiều, máy trạng thái, trang phục theo trang bị.
  const G = globalThis.Game, U = G.Util;
  const A = G.Anim = { clock: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 };
  const DUR = A.DUR = { attack: 0.45, cast: 0.55, hit: 0.28, die: 0.9, kb: 0.25 };
  const PI4 = Math.PI / 4;
  const ELCOL = A.ELCOL = { kim: '#e8e8f0', moc: '#6ee06e', thuy: '#5ab4ff', hoa: '#ff6a3a', tho: '#d8b060' };

  // Hướng trên màn hình: 0=Đ, 1=ĐN, 2=N(xuống), 3=TN, 4=T, 5=TB, 6=B(lên), 7=ĐB. `facing` là góc trong hệ ô (tile).
  A.dirOf = function (facing) {
    const dx = Math.cos(facing || 0), dy = Math.sin(facing || 0);
    return ((Math.round(Math.atan2((dx + dy) / 2, dx - dy) / PI4) % 8) + 8) % 8;
  };
  const VIEWS = [
    { flip: 1, back: false, side: 1 }, { flip: 1, back: false, side: 0.5 }, { flip: 1, back: false, side: 0 }, { flip: -1, back: false, side: 0.5 },
    { flip: -1, back: false, side: 1 }, { flip: -1, back: true, side: 0.5 }, { flip: 1, back: true, side: 0 }, { flip: 1, back: true, side: 0.5 },
  ];
  A.view = d => VIEWS[d];
  const VEC = [[1, 0], [0.87, 0.5], [0, 1], [-0.87, 0.5], [-1, 0], [-0.87, -0.5], [0, -1], [0.87, -0.5]];
  A.dirVec = d => ({ x: VEC[d][0], y: VEC[d][1] });

  // ---------- chiêu thức ----------
  // Mỗi chiêu có thời lượng riêng; `cast` = tư thế thi triển (không vung vũ khí). Khung hình chi tiết nằm trong Figure.
  const MOVES = A.MOVES = {
    slash: { dur: 0.45 }, slashBack: { dur: 0.45 }, thrust: { dur: 0.42 }, overhead: { dur: 0.55 }, flurry: { dur: 0.75 }, spin: { dur: 0.62 }, leap: { dur: 0.72 },
    punch: { dur: 0.32 }, punch2: { dur: 0.32 }, jab: { dur: 0.5 }, palm: { dur: 0.5 }, uppercut: { dur: 0.45 }, sweep: { dur: 0.5 }, smash: { dur: 0.6 },
    point: { dur: 0.5, cast: true }, qigong: { dur: 0.6, cast: true }, channel: { dur: 0.7, cast: true },
  };
  A.COMBO = { sword: ['slash', 'slashBack', 'thrust'], blade: ['slash', 'overhead', 'slashBack'], staff: ['sweep', 'thrust', 'smash'], fist: ['punch', 'punch2', 'uppercut'], none: ['punch', 'punch2', 'palm'],
    twin: ['slash', 'slashBack', 'flurry'], ribbon: ['sweep', 'spin', 'thrust'], throw: ['jab', 'palm', 'jab'], bow: ['point', 'point', 'point'] };
  const FAMILY = {
    dao: ['slash', 'slashBack', 'thrust', 'overhead', 'flurry', 'spin', 'leap'], quyen: ['punch', 'punch2', 'palm', 'uppercut', 'jab', 'spin', 'leap'],
    con: ['sweep', 'thrust', 'spin', 'smash', 'flurry', 'overhead', 'leap'], chung: ['point', 'qigong', 'channel', 'point', 'qigong', 'channel', 'qigong'],
    kiem: ['slash', 'thrust', 'slashBack', 'flurry', 'spin', 'leap', 'overhead'], song: ['flurry', 'slash', 'slashBack', 'spin', 'flurry', 'leap', 'spin'], lua: ['sweep', 'spin', 'thrust', 'sweep', 'spin', 'channel', 'spin'],
    phidao: ['jab', 'palm', 'jab', 'spin', 'jab', 'leap', 'palm'], phitieu: ['jab', 'jab', 'palm', 'spin', 'jab', 'leap', 'palm'], no: ['point', 'point', 'point', 'point', 'point', 'point', 'point'],
    phap: ['point', 'qigong', 'channel', 'point', 'qigong', 'channel', 'qigong'],
  };
  A.BEAST = { heo_trang: 'charge', soi_xam: 'bite', gau_meo: 'claw', ran_doc: 'strike', hac_ho: 'pounce', moc_nhan: 'sway', soi_den: 'bite', gau_den: 'claw', ho_tuyet: 'pounce', mang_xa: 'strike', bang_nhan: 'sway', bo_cap: 'claw', xac_uop: 'sway', sa_xa: 'strike', hoa_xa: 'strike', hoa_lang: 'bite', dung_nham: 'sway' };
  const BOSSMOVES = ['overhead', 'slash', 'spin'], BANDITMOVES = ['slash', 'thrust', 'slashBack'];
  A.moveFor = function (sk) {
    const d = typeof sk === 'string' ? G.Data.Skills[sk] : sk; if (!d) return 'slash';
    const fam = FAMILY[d.weapon] || FAMILY.dao, i = d.sect ? Math.floor(d.tier / 10) - 1 : Math.max(0, G.Data.SkillTiers.indexOf(d.tier)); return fam[Math.max(0, i) % fam.length];
  };

  const S = e => e.anim || (e.anim = {});
  A.trigger = function (e, kind, o) {
    const s = S(e), n = A.clock();
    if (kind === 'attack' || kind === 'cast') {
      let move = o && o.move;
      if (!move && kind === 'cast') move = 'qigong';
      if (!move) { const list = A.COMBO[(o && o.weapon) || 'sword'] || A.COMBO.sword; s.comboIdx = s.comboAt != null && n - s.comboAt < 1.6 ? ((s.comboIdx || 0) + 1) % list.length : 0; s.comboAt = n; move = list[s.comboIdx]; }
      const M = MOVES[move] || MOVES.slash;
      if (M.cast) { s.castAt = n; s.castMove = move; s.castDur = M.dur; } else { s.atkAt = n; s.atkMove = move; s.atkDur = M.dur; }
    } else if (kind === 'hit') { s.hitAt = n; s.kb = (o && o.kb) || null; }
  };
  // Bắt đầu một chiêu nhưng không khởi động lại nếu cùng chiêu đó vừa được bắt đầu (một kỹ năng trúng nhiều mục tiêu = nhiều sự kiện).
  function startMove(e, move) {
    const s = S(e), n = A.clock(), M = MOVES[move] || MOVES.slash, at = M.cast ? s.castAt : s.atkAt, cur = M.cast ? s.castMove : s.atkMove;
    if (at != null && cur === move && n - at < 0.3) return;
    A.trigger(e, M.cast ? 'cast' : 'attack', { move });
  }
  const within = (at, dur, n) => at != null && n - at >= 0 && n - at < dur;

  A.state = function (e) {
    const s = S(e), n = A.clock(), dead = e.isMonster ? e.state === 'dead' : !!e.dead;
    if (dead) { if (s.dieAt == null) s.dieAt = n; const p = (n - s.dieAt) / DUR.die; return { name: 'die', p: Math.min(1, p), gone: p >= 1 }; }
    s.dieAt = null;
    if (within(s.hitAt, DUR.hit, n)) return { name: 'hit', p: (n - s.hitAt) / DUR.hit, gone: false };
    if (within(s.castAt, s.castDur || DUR.cast, n)) return { name: 'cast', p: (n - s.castAt) / (s.castDur || DUR.cast), move: s.castMove || 'qigong', gone: false };
    if (within(s.atkAt, s.atkDur || DUR.attack, n)) return { name: 'attack', p: (n - s.atkAt) / (s.atkDur || DUR.attack), move: s.atkMove || 'slash', gone: false };
    if (e.isMonster && e.state === 'attack') { const q = (1.2 - e.atkCd) / 0.4; if (q >= 0 && q < 1) return { name: 'attack', p: q, move: monsterMove(e, n), gone: false }; }
    if (e.isBot && (e.state === 'fight' || e.fx > 0)) { const list = A.COMBO[botWeapon(e)] || A.COMBO.sword, k = n * 2.2; return { name: 'attack', p: k % 1, move: list[Math.floor(k) % list.length], gone: false }; }
    if (e.path && e.path.length > 0) return { name: 'walk', p: 0, gone: false };
    if (e.state === 'sit') return { name: 'sit', p: 0, gone: false };
    return { name: 'idle', p: 0, gone: false };
  };
  const botCache = new WeakMap();
  function botWeapon(e) { let w = botCache.get(e); if (!w) { w = A.look(e).weapon; botCache.set(e, w); } return w; }
  function monsterMove(e, n) {
    if (e.isBoss) return BOSSMOVES[Math.floor(n / 1.2) % BOSSMOVES.length];
    if (e.def && (e.def.id === 'son_tac' || e.def.id === 'thich_khach')) return BANDITMOVES[Math.floor(n / 1.2) % BANDITMOVES.length];
    return A.BEAST[e.def && e.def.id] || 'bite';
  }
  A.offset = function (e) {
    const s = S(e), n = A.clock();
    if (!s.kb || !within(s.hitAt, DUR.kb, n)) return { x: 0, y: 0 };
    const k = 1 - (n - s.hitAt) / DUR.kb; return { x: s.kb.x * 8 * k, y: s.kb.y * 4 * k };
  };
  const LUNGE = { thrust: 1.8, spin: 0.1, leap: 1.5, jab: 0.5, palm: 1.3, flurry: 0.6, punch: 1.2, punch2: 1.2, charge: 1.3, pounce: 1.8, strike: 0.5, sway: 0 };
  A.lunge = st => st.name === 'attack' ? Math.sin(U.clamp((st.p - 0.2) / 0.45, 0, 1) * Math.PI) * 5 * (LUNGE[st.move] !== undefined ? LUNGE[st.move] : 1) : 0;
  A.corpseAlpha = p => U.clamp(1 - p * p, 0, 1);

  // ---------- trang phục ----------
  const SKIN = ['#f1c9a0', '#e7b98a', '#d9a577'], HAIR = ['#1a1410', '#2b1b12', '#3a2a1c', '#555'];
  const FAC = { Tong: ['#3b6fd4', '#e8c34a'], Kim: ['#b3382c', '#e8c34a'] };
  const strHash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  A.strHash = strHash;
  const BOOTS = { giay_co: '#6a4a2a', giay_van_ly: '#2b6f77' };
  // màu giày theo cấp (giày không có màu riêng thì lấy theo bậc) và màu nhẫn theo phẩm
  const BOOT_TIER = ['#6a4a2a', '#4a5a3a', '#2b6f77', '#3a4a7a', '#5a3a8a', '#1f6a5a', '#20202c', '#c9ccd8', '#9a1f3a'];
  const bootColor = it => BOOTS[it.id] || BOOT_TIER[Math.min(BOOT_TIER.length - 1, Math.floor((it.reqLevel || 1) / 10))];
  const ringColor = it => (it.reqLevel || 1) < 25 ? '#c97a3a' : it.reqLevel < 45 ? '#d6dde6' : it.reqLevel < 65 ? '#ffd24a' : '#5ae0b8';
  A.look = function (e) {
    const h = strHash(e.name || 'x');
    const L = { robe: '#667', trim: '#ddd', skin: SKIN[h % 3], hair: HAIR[(h >> 3) % 4], hat: (h >> 5) % 3, hairStyle: (h >> 9) % 3, weapon: ['sword', 'blade', 'staff', 'sword'][(h >> 7) % 4], glow: null, boots: '#26211c', shoulder: false, necklace: false, seed: (h % 100) / 10, mounted: !!e.mounted };
    if (e.isPlayer) {
      const eq = e.equipment || {}, items = G.Data.Items, it = id => (eq[id] && items[eq[id].id]) || null;
      Object.assign(L, { robe: '#ece4cc', trim: '#c9a247', hat: 0 });
      if (e.look && G.Create && G.Create.validateLook(e.look)) Object.assign(L, { robe: e.look.robe, skin: e.look.skin, hair: e.look.hair, hairStyle: e.look.hairStyle });
      const w = it('weapon'); const wt = w && G.Data.Items[w.id] && G.Data.WeaponTypes[G.Data.Items[w.id].wtype]; L.weapon = !w ? 'fist' : wt ? wt.anim : 'sword'; L.glow = w && w.element ? ELCOL[w.element] : null;
      const a = it('armor'); if (a && a.look) Object.assign(L, { robe: a.look.robe, trim: a.look.trim, shoulder: !!a.look.shoulder });
      const hm = it('helmet'); L.hat = !hm ? 0 : hm.look && hm.look.hat === 'iron' ? 3 : 1;
      const b = it('boots'); if (b) { L.boots = bootColor(b); L.bootsOn = true; }
      if (a && a.look) L.sashOn = true;
      L.rings = ['ring1', 'ring2'].map(it).filter(Boolean).map(ringColor);
      L.necklace = !!it('necklace'); if (e.sect && G.Data.Sects && G.Data.Sects[e.sect]) L.trim = G.Data.Sects[e.sect].color;
    } else if (e.isNpc) { L.robe = e.robe || '#2f7a58'; L.trim = '#e8c34a'; L.weapon = 'none'; }
    else {
      const gc = e.guild ? G.Guild.colorFor(e) : null;
      L.robe = gc || (FAC[e.faction] ? FAC[e.faction][0] : '#667'); L.trim = FAC[e.faction] ? FAC[e.faction][1] : '#ddd';
      if (e.remote && e.look && G.Create && G.Create.validateLook(e.look)) Object.assign(L, { robe: e.look.robe, skin: e.look.skin, hair: e.look.hair, hairStyle: e.look.hairStyle });
    }
    return L;
  };

  // ---------- nối sự kiện ----------
  const player = () => G.Main && G.Main.state && G.Main.state.player;
  const turnTo = (e, to) => { const dx = to.x - e.pos.x, dy = to.y - e.pos.y; if (dx || dy) e.facing = Math.atan2(dy, dx); };
  const asSkill = k => !k ? null : typeof k === 'string' ? G.Data.Skills[k] || null : k;
  A.bind = function () {
    if (A._bound) return; A._bound = true;
    G.Events.on('damage', ev => {
      const t = ev.target, src = ev.source; if (!t || !t.pos) return;
      if (src && src.pos) {
        turnTo(src, t.pos); if (!t.isPlayer && !(t.path && t.path.length)) turnTo(t, src.pos);
        const sk = asSkill(ev.skill);
        if (sk) startMove(src, A.moveFor(sk)); else A.trigger(src, 'attack', { weapon: src.isNpc ? 'none' : A.look(src).weapon });
      }
      if (!ev.hit) return;
      let kb = null;
      if (src && src.pos) { const dx = t.pos.x - src.pos.x, dy = t.pos.y - src.pos.y, sx = dx - dy, sy = (dx + dy) / 2, l = Math.hypot(sx, sy) || 1; kb = { x: sx / l, y: sy / l }; }
      A.trigger(t, 'hit', { kb });
    });
    G.Events.on('skillUsed', e => { const p = player(), sk = G.Data.Skills[e.id]; if (!p) return; if (e.target && e.target.pos) turnTo(p, e.target.pos); startMove(p, sk ? A.moveFor(sk) : 'slash'); });
    G.Events.on('buff', e => { const p = player(), sk = e && G.Data.Skills[e.id]; if (p) startMove(p, sk ? A.moveFor(sk) : 'qigong'); });
    G.Events.on('bossAoe', () => { const b = G.Boss && G.Boss.entity; if (b) startMove(b, 'leap'); });
  };
  A.bind();
})();
