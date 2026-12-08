(function () {
  // Âm thanh thủ tục bằng Web Audio: hiệu ứng + nhạc nền ngũ cung theo bản đồ. Không dùng tệp âm thanh nào.
  const G = globalThis.Game, U = G.Util;
  const A = G.Audio = {};
  const clamp01 = v => Math.min(1, Math.max(0, +v || 0));
  const S = { master: 0.8, sfx: 1, music: 0.5, muted: false };
  const KEY = 'vltk_demo_audio';
  let clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  let sink = null, ctx = null, master = null, forced = null;
  A.setClock = f => { clock = f; }; A.setSink = f => { sink = f; };
  A.settings = () => ({ master: S.master, sfx: S.sfx, music: S.music, muted: S.muted });
  A.setSettings = o => { for (const k of ['master', 'sfx', 'music']) if (o[k] !== undefined) S[k] = clamp01(o[k]); if (o.muted !== undefined) S.muted = !!o.muted; if (master && ctx) master.gain.value = S.muted ? 0 : S.master; };
  A.saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(A.settings())); return true; } catch (e) { return false; } };
  A.loadSettings = () => { try { const r = localStorage.getItem(KEY); if (r) A.setSettings(JSON.parse(r)); } catch (e) { /* bị chặn hoặc dữ liệu hỏng: giữ mặc định */ } };

  // ---------- thư viện âm ----------
  // tone: { type, f0, f1?, dur, vol, delay?, noise? }  (noise: tiếng ồn lọc quanh f0)
  const T = (type, f0, f1, dur, vol, delay) => ({ type, f0, f1: f1 || f0, dur, vol, delay: delay || 0 });
  const N = (f0, dur, vol, delay) => ({ type: 'noise', noise: true, f0, f1: f0, dur, vol, delay: delay || 0 });
  const SFX = {
    hit: [N(1800, 0.07, 0.5), T('triangle', 220, 90, 0.09, 0.45)],
    crit: [N(2600, 0.12, 0.6), T('square', 520, 160, 0.14, 0.35), T('triangle', 880, 440, 0.18, 0.3, 0.03)],
    miss: [N(900, 0.1, 0.18)],
    hurt: [T('sawtooth', 200, 70, 0.18, 0.4), N(500, 0.1, 0.3)],
    swing: [N(1200, 0.14, 0.22)],
    skill_kim: [N(3200, 0.2, 0.35), T('triangle', 1320, 880, 0.25, 0.3)],
    skill_moc: [T('sine', 330, 660, 0.3, 0.35), T('sine', 494, 988, 0.3, 0.2, 0.05)],
    skill_thuy: [T('sine', 700, 280, 0.35, 0.4), N(1500, 0.25, 0.15, 0.02)],
    skill_hoa: [N(700, 0.35, 0.45), T('sawtooth', 300, 120, 0.3, 0.3)],
    skill_tho: [T('square', 110, 60, 0.3, 0.45), N(300, 0.25, 0.35)],
    pickup: [T('sine', 880, 1320, 0.09, 0.35), T('sine', 1320, 1760, 0.1, 0.3, 0.07)],
    coin: [T('square', 1568, 1568, 0.05, 0.2), T('square', 2093, 2093, 0.12, 0.2, 0.05)],
    kill: [T('triangle', 440, 110, 0.35, 0.35), N(600, 0.2, 0.2)],
    death: [T('sawtooth', 300, 40, 0.9, 0.45), T('triangle', 150, 30, 1.1, 0.4, 0.1)],
    levelup: [T('triangle', 523, 523, 0.15, 0.4), T('triangle', 659, 659, 0.15, 0.4, 0.13), T('triangle', 784, 784, 0.15, 0.4, 0.26), T('triangle', 1047, 1047, 0.5, 0.45, 0.39)],
    buff: [T('sine', 392, 784, 0.4, 0.35), T('sine', 588, 1176, 0.4, 0.2, 0.06)],
    portal: [T('sine', 200, 1000, 0.6, 0.35), N(800, 0.5, 0.15)],
    bossAoe: [T('square', 90, 30, 0.7, 0.55), N(200, 0.5, 0.5)],
    fanfare: [T('square', 392, 392, 0.2, 0.3), T('square', 523, 523, 0.2, 0.3, 0.2), T('square', 659, 659, 0.2, 0.3, 0.4), T('square', 784, 784, 0.7, 0.35, 0.6)],
    horn: [T('sawtooth', 175, 175, 0.5, 0.4), T('sawtooth', 262, 262, 0.7, 0.4, 0.45)],
    click: [T('square', 900, 700, 0.04, 0.15)],
    equip: [N(2000, 0.05, 0.3), T('triangle', 300, 200, 0.08, 0.3)],
    potion: [T('sine', 300, 700, 0.12, 0.3), T('sine', 400, 900, 0.14, 0.25, 0.1)],
    error: [T('square', 180, 150, 0.16, 0.3), T('square', 150, 120, 0.2, 0.3, 0.14)],
    npc: [T('triangle', 660, 660, 0.07, 0.25), T('triangle', 880, 880, 0.1, 0.25, 0.08)],
  };
  A.names = () => Object.keys(SFX);
  A.spec = n => { if (!SFX[n]) throw new Error('unknown sfx ' + n); return SFX[n]; };

  // ---------- phát ----------
  const last = {};
  function ensureCtx() {
    if (ctx || sink) return;
    const AC = typeof globalThis.AudioContext !== 'undefined' ? globalThis.AudioContext : globalThis.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); master = ctx.createGain(); master.gain.value = S.muted ? 0 : S.master; master.connect(ctx.destination); } catch (e) { ctx = null; }
  }
  A.unlock = function () { ensureCtx(); if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* bỏ qua */ } } };
  A._forceUnlocked = v => { forced = v ? true : null; };
  const unlocked = () => forced === true || (!!ctx && ctx.state === 'running');
  let noiseBuf = null;
  function realize(tones, gain, at) {
    if (!ctx) return;
    const t0 = (at !== undefined ? at : ctx.currentTime);
    for (const x of tones) {
      const st = t0 + (x.delay || 0), en = st + x.dur, g = ctx.createGain(); g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, x.vol * gain), st + Math.min(0.008, x.dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, en);
      let src;
      if (x.noise) {
        if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
        src = ctx.createBufferSource(); src.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = x.f0; f.Q.value = 0.8; src.connect(f); f.connect(g);
      } else {
        src = ctx.createOscillator(); src.type = x.type; src.frequency.setValueAtTime(x.f0, st); if (x.f1 !== x.f0) src.frequency.exponentialRampToValueAtTime(Math.max(20, x.f1), en); src.connect(g);
      }
      g.connect(master); src.start(st); src.stop(en + 0.02);
    }
  }
  function emit(obj) { if (sink) { sink(obj); return; } if (ctx) realize(obj.tones, obj.gain, obj.at); }
  A.play = function (name) {
    const tones = A.spec(name); const gain = S.master * S.sfx;
    if (S.muted || gain <= 0) return;
    const now = clock(); if (last[name] !== undefined && now - last[name] < 0.04) return; last[name] = now;
    emit({ name, gain, tones });
  };

  // ---------- nhạc nền ----------
  A.PENTA = [0, 2, 4, 7, 9]; A.ROOT = 60;
  A.midiToHz = m => 440 * Math.pow(2, (m - 69) / 12);
  const kindHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const MUS = { town: { bpm: 72, oct: 0, wave: 'triangle', rest: 0.2, vol: 0.5 }, field: { bpm: 92, oct: 0, wave: 'sine', rest: 0.12, vol: 0.55 }, boss: { bpm: 128, oct: -12, wave: 'sawtooth', rest: 0.05, vol: 0.32 } };
  const cache = {};
  A.melody = function (kind) {
    if (cache[kind]) return cache[kind];
    const cfg = MUS[kind] || MUS.field, r = rng(kindHash(kind)), out = []; let deg = 5;
    for (let i = 0; i < 32; i++) {
      deg = Math.min(9, Math.max(0, deg + Math.round((r() - 0.5) * 4))); const dur = [0.5, 1, 1, 1, 2][Math.floor(r() * 5)];
      if (r() < cfg.rest) { out.push({ midi: null, dur }); continue; }
      out.push({ midi: A.ROOT + cfg.oct + 12 * Math.floor(deg / 5) + A.PENTA[deg % 5], dur });
    }
    return (cache[kind] = out);
  };
  A.kindFor = (md, bossAlive) => bossAlive ? 'boss' : (md && md.safe) ? 'town' : 'field';
  const M = { kind: null, t: 0, next: 0, i: 0 };
  A.setMusic = function (kind) { if (M.kind === kind) return; M.kind = kind; M.t = 0; M.next = 0; M.i = 0; };
  A.musicKind = () => M.kind;
  A.tick = function (dt) {
    const vol = S.master * S.music;
    if (!M.kind || S.muted || vol <= 0 || !unlocked()) return;
    const cfg = MUS[M.kind] || MUS.field, mel = A.melody(M.kind), beat = 60 / cfg.bpm;
    M.t += dt;
    while (M.next <= M.t + 0.25) {
      const n = mel[M.i % mel.length], delay = Math.max(0, M.next - M.t), len = n.dur * beat;
      if (n.midi !== null) {
        const tones = [{ type: cfg.wave, f0: A.midiToHz(n.midi), f1: A.midiToHz(n.midi), dur: Math.min(len * 1.1, 1.6), vol: cfg.vol, delay: 0 }];
        if (M.i % 8 === 0) tones.push({ type: 'sine', f0: A.midiToHz(A.ROOT - 24), f1: A.midiToHz(A.ROOT - 24), dur: Math.min(len * 4, 3), vol: 0.35, delay: 0 });
        emit({ name: 'note', music: true, midi: n.midi, gain: vol, tones, at: ctx ? ctx.currentTime + delay : undefined });
      }
      M.next += len; M.i++;
    }
  };

  // ---------- nối sự kiện ----------
  const E = G.Events;
  E.on('damage', e => {
    const t = e.target; if (!t) return;
    if (t.isPlayer) { if (e.hit) A.play('hurt'); return; }
    if (!e.source || !e.source.isPlayer) return; // bot đánh nhau không phát âm (tránh ồn)
    A.play(!e.hit ? 'miss' : e.crit ? 'crit' : 'hit');
  });
  E.on('skillUsed', e => { const s = G.Data.Skills[e.id]; A.play('skill_' + ((s && s.element) || 'kim')); });
  E.on('buff', () => A.play('buff'));
  E.on('levelup', () => A.play('levelup'));
  E.on('itemPicked', () => A.play('pickup'));
  E.on('monsterKilled', () => A.play('kill'));
  E.on('playerDied', () => A.play('death'));
  E.on('bossAoe', () => A.play('bossAoe'));
  E.on('bossKilled', () => A.play('fanfare'));
  E.on('siegeStarted', () => A.play('horn'));
  E.on('siegeEnded', () => A.play('fanfare'));
  E.on('bagFull', () => A.play('error'));
  E.on('equipChanged', () => A.play('equip'));
  E.on('walletChanged', () => { /* nhiều nguồn thay đổi ví, không phát âm để tránh ồn */ });
  A.loadSettings();
})();
