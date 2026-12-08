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

  const S = e => e.anim || (e.anim = {});
  A.trigger = function (e, kind, o) {
    const s = S(e), n = A.clock();
    if (kind === 'attack') s.atkAt = n; else if (kind === 'cast') s.castAt = n; else if (kind === 'hit') { s.hitAt = n; s.kb = (o && o.kb) || null; }
  };
  const within = (at, dur, n) => at != null && n - at >= 0 && n - at < dur;

  A.state = function (e) {
    const s = S(e), n = A.clock(), dead = e.isMonster ? e.state === 'dead' : !!e.dead;
    if (dead) { if (s.dieAt == null) s.dieAt = n; const p = (n - s.dieAt) / DUR.die; return { name: 'die', p: Math.min(1, p), gone: p >= 1 }; }
    s.dieAt = null;
    if (within(s.hitAt, DUR.hit, n)) return { name: 'hit', p: (n - s.hitAt) / DUR.hit, gone: false };
    if (within(s.castAt, DUR.cast, n)) return { name: 'cast', p: (n - s.castAt) / DUR.cast, gone: false };
    if (within(s.atkAt, DUR.attack, n)) return { name: 'attack', p: (n - s.atkAt) / DUR.attack, gone: false };
    if (e.isMonster && e.state === 'attack') { const q = (1.2 - e.atkCd) / 0.4; if (q >= 0 && q < 1) return { name: 'attack', p: q, gone: false }; }
    if (e.isBot && (e.state === 'fight' || e.fx > 0)) return { name: 'attack', p: (n * 2.2) % 1, gone: false };
    if (e.path && e.path.length > 0) return { name: 'walk', p: 0, gone: false };
    if (e.state === 'sit') return { name: 'sit', p: 0, gone: false };
    return { name: 'idle', p: 0, gone: false };
  };
  A.offset = function (e) {
    const s = S(e), n = A.clock();
    if (!s.kb || !within(s.hitAt, DUR.kb, n)) return { x: 0, y: 0 };
    const k = 1 - (n - s.hitAt) / DUR.kb; return { x: s.kb.x * 8 * k, y: s.kb.y * 4 * k };
  };
  A.lunge = st => st.name === 'attack' ? Math.sin(U.clamp((st.p - 0.2) / 0.45, 0, 1) * Math.PI) * 5 : 0;
  A.corpseAlpha = p => U.clamp(1 - p * p, 0, 1);

  // ---------- trang phục ----------
  const SKIN = ['#f1c9a0', '#e7b98a', '#d9a577'], HAIR = ['#1a1410', '#2b1b12', '#3a2a1c', '#555'];
  const FAC = { Tong: ['#3b6fd4', '#e8c34a'], Kim: ['#b3382c', '#e8c34a'] };
  const strHash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  A.strHash = strHash;
  const BOOTS = { giay_co: '#6a4a2a', giay_van_ly: '#2b6f77' };
  A.look = function (e) {
    const h = strHash(e.name || 'x');
    const L = { robe: '#667', trim: '#ddd', skin: SKIN[h % 3], hair: HAIR[(h >> 3) % 4], hat: (h >> 5) % 3, hairStyle: (h >> 9) % 3, weapon: ['sword', 'blade', 'staff', 'sword'][(h >> 7) % 4], glow: null, boots: '#26211c', shoulder: false, necklace: false, seed: (h % 100) / 10, mounted: !!e.mounted };
    if (e.isPlayer) {
      const eq = e.equipment || {}, items = G.Data.Items, it = id => (eq[id] && items[eq[id].id]) || null;
      Object.assign(L, { robe: '#ece4cc', trim: '#c9a247', hat: 0 });
      const w = it('weapon'); L.weapon = !w ? 'fist' : w.id.startsWith('dao') ? 'blade' : w.id.startsWith('con') ? 'staff' : 'sword'; L.glow = w && w.element ? ELCOL[w.element] : null;
      const a = it('armor'); if (a && a.id === 'ao_giap') { L.robe = '#c9a247'; L.trim = '#fff2b0'; L.shoulder = true; }
      const hm = it('helmet'); L.hat = !hm ? 0 : hm.id === 'mu_sat' ? 3 : 1;
      const b = it('boots'); if (b && BOOTS[b.id]) L.boots = BOOTS[b.id];
      L.necklace = !!it('necklace');
    } else if (e.isNpc) { L.robe = e.robe || '#2f7a58'; L.trim = '#e8c34a'; L.weapon = 'none'; }
    else {
      const gc = e.guild ? G.Guild.colorFor(e) : null;
      L.robe = gc || (FAC[e.faction] ? FAC[e.faction][0] : '#667'); L.trim = FAC[e.faction] ? FAC[e.faction][1] : '#ddd';
    }
    return L;
  };

  // ---------- nối sự kiện ----------
  const player = () => G.Main && G.Main.state && G.Main.state.player;
  A.bind = function () {
    if (A._bound) return; A._bound = true;
    G.Events.on('damage', ev => {
      const t = ev.target, src = ev.source; if (!t || !t.pos) return;
      if (src && src.pos) A.trigger(src, 'attack');
      if (!ev.hit) return;
      let kb = null;
      if (src && src.pos) { const dx = t.pos.x - src.pos.x, dy = t.pos.y - src.pos.y, sx = dx - dy, sy = (dx + dy) / 2, l = Math.hypot(sx, sy) || 1; kb = { x: sx / l, y: sy / l }; }
      A.trigger(t, 'hit', { kb });
    });
    G.Events.on('skillUsed', () => { const p = player(); if (p) A.trigger(p, 'attack'); });
    G.Events.on('buff', () => { const p = player(); if (p) A.trigger(p, 'cast'); });
  };
  A.bind();
})();
