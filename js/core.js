(function () {
  const G = (globalThis.Game = globalThis.Game || {});
  const listeners = {};
  G.Events = {
    on(n, f) { (listeners[n] = listeners[n] || []).push(f); },
    off(n, f) { listeners[n] = (listeners[n] || []).filter(x => x !== f); },
    emit(n, p) { (listeners[n] || []).slice().forEach(f => f(p)); },
  };
  let rnd = Math.random;
  G.Util = {
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    seed(n) { let s = n >>> 0 || 1; rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },
    unseed() { rnd = Math.random; },
    rand: () => rnd(),
    randInt: (a, b) => a + Math.floor(rnd() * (b - a + 1)),
    pick: arr => arr[Math.floor(rnd() * arr.length)],
    chance: p => rnd() < p,
  };
  G.Const = { TILE_W: 64, TILE_H: 32, BAG: 36, CHEST: 48, STACK: 99, MAXLV: 99 };
  G.Data = G.Data || {};
})();
