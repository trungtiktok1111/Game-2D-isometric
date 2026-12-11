(function () {
  // Điểm tiềm năng: mỗi cấp 5 điểm, cộng vào 4 chỉ số. Cùng một điểm cho hiệu quả khác nhau theo môn phái (hệ số `affinity` trong data/sects.js), nên mỗi phái có lối cộng riêng.
  const G = globalThis.Game;
  const S = G.Stats = { PER_LEVEL: 5, KEYS: ['str', 'agi', 'vit', 'spi'], NAMES: { str: 'Sức mạnh', agi: 'Thân pháp', vit: 'Sinh lực', spi: 'Nội lực' },
    HINT: { str: 'tăng sát thương mọi đòn', agi: 'tăng chí mạng và chính xác', vit: 'tăng sinh lực tối đa', spi: 'tăng nội lực tối đa và sát thương chiêu thức' },
    PER: { hp: 14, mp: 8, dmgPct: 0.008, crit: 0.004, acc: 0.002, skillPct: 0.006 }, RESET_PER_LV: 500 };
  const zero = () => ({ str: 0, agi: 0, vit: 0, spi: 0 });
  S.of = p => Object.assign(zero(), p && p.pstats);
  S.affinity = p => Object.assign({ str: 1, agi: 1, vit: 1, spi: 1 }, p && p.sect && G.Data.Sects[p.sect] && G.Data.Sects[p.sect].affinity);
  S.bonus = function (p) {
    const s = S.of(p), a = S.affinity(p), k = S.PER, e = key => s[key] * a[key];
    return { hp: Math.round(e('vit') * k.hp), mp: Math.round(e('spi') * k.mp), dmgPct: e('str') * k.dmgPct, crit: e('agi') * k.crit, acc: e('agi') * k.acc, skillPct: e('spi') * k.skillPct };
  };
  S.add = function (p, key, n) {
    n = Math.max(1, Math.floor(n || 1)); if (!S.KEYS.includes(key)) return { ok: false, reason: 'unknown' };
    if ((p.potential || 0) < n) return { ok: false, reason: 'noPoints' };
    p.pstats = S.of(p); p.pstats[key] += n; p.potential -= n; return { ok: true };
  };
  // chia điểm còn lại theo hệ số của phái (không phái: chia đều)
  S.suggest = function (p) {
    const a = S.affinity(p), tot = S.KEYS.reduce((x, k) => x + a[k], 0), left = p.potential || 0, give = {}; let used = 0;
    for (const k of S.KEYS) { give[k] = Math.floor(left * a[k] / tot); used += give[k]; }
    const order = S.KEYS.slice().sort((x, y) => a[y] - a[x]); for (let i = 0; used < left; i = (i + 1) % 4, used++) give[order[i]]++;
    for (const k of S.KEYS) if (give[k]) S.add(p, k, give[k]); return give;
  };
  S.resetCost = p => S.RESET_PER_LV * p.level;
  S.spent = p => S.KEYS.reduce((x, k) => x + S.of(p)[k], 0);
  S.reset = function (p) {
    const n = S.spent(p); if (!n) return { ok: false, reason: 'nothing' };
    if (!G.Economy.spend(p, 'luong', S.resetCost(p))) return { ok: false, reason: 'money' };
    p.potential = (p.potential || 0) + n; p.pstats = zero(); p.hp = Math.min(p.hp, p.maxHp()); p.mp = Math.min(p.mp, p.maxMp()); return { ok: true, refund: n };
  };
})();
