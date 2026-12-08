(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const R = G.Rank = {};
  R.KEYS = { level: 'Cấp độ', power: 'Lực chiến' };
  // Lực chiến: tổng hợp sát thương, phòng thủ và sinh lực
  R.power = function (p) {
    const s = G.Combat.playerStats(p);
    return Math.round((s.dmgMin + s.dmgMax) / 2 * 4 + (s.def || 0) * 3 + p.maxHp() / 8 + (p.pet ? p.pet.level * 5 : 0));
  };
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // Bảng xếp hạng toàn server giả lập: ổn định theo tên, không đổi mỗi lần mở
  const pool = () => {
    if (R._pool) return R._pool;
    const names = G.Guild.NAMES, out = [];
    names.forEach((n, i) => { const h = hash(n), level = 12 + (h % 74); out.push({ name: n, level, power: level * 14 + (h >> 8) % 90, guild: G.Guild.GUILDS[i % G.Guild.GUILDS.length].name }); });
    return (R._pool = out);
  };
  R.board = function (p, key) {
    if (!R.KEYS[key]) throw new Error('unknown rank key ' + key);
    const me = { name: p.name, level: p.level, power: R.power(p), guild: p.guild || '', isPlayer: true };
    const rows = pool().filter(r => r.name !== p.name).concat([me]).map(r => Object.assign({}, r, { value: r[key] }));
    rows.sort((a, b) => b.value - a.value || (a.isPlayer ? -1 : b.isPlayer ? 1 : a.name.localeCompare(b.name)));
    return { rows, rank: rows.findIndex(r => r.isPlayer) + 1, total: rows.length, key };
  };
})();
