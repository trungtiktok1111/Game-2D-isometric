(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const A = G.Achievements = { owner: null };
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const NUMS = ['kills', 'bosses', 'gems', 'pets', 'maxPlus'];
  A.STATS = {
    kills: { label: 'Quái đã hạ', get: p => p.stats.kills },
    bosses: { label: 'Boss đã hạ', get: p => p.stats.bosses },
    gems: { label: 'Ngọc đã khảm', get: p => p.stats.gems },
    maps: { label: 'Bản đồ đã đến', get: p => p.stats.maps.length },
    level: { label: 'Cấp độ', get: p => p.level },
    maxPlus: { label: 'Cường hóa cao nhất', get: p => Math.max(p.stats.maxPlus, ...Object.values(p.equipment).map(e => (e && e.plus) || 0)) },
    pets: { label: 'Thú cưng', get: p => Math.max(p.stats.pets, p.pet ? 1 : 0) },
    petLevel: { label: 'Cấp thú cưng', get: p => (p.pet ? p.pet.level : 0) },
    sect: { label: 'Gia nhập môn phái', get: p => (p.sect ? 1 : 0) },
    quests: { label: 'Nhiệm vụ hoàn thành', get: p => ((p.quests && p.quests.done) || []).length },
    luong: { label: 'Ngân Lượng', get: p => p.wallet.luong },
    clears: { label: 'Phó bản đã vượt', get: p => (p.dungeon ? p.dungeon.clears : 0) },
  };
  const a = (id, name, desc, stat, need, reward) => ({ id, name, desc, stat, need, reward });
  A.LIST = [
    a('kill_100', 'Tay Mơ Giang Hồ', 'Hạ 100 quái.', 'kills', 100, { luong: 2000 }),
    a('kill_1000', 'Sát Thủ Quái Vật', 'Hạ 1.000 quái.', 'kills', 1000, { luong: 20000, kimBinh: 5 }),
    a('kill_5000', 'Đồ Tể Vạn Quái', 'Hạ 5.000 quái.', 'kills', 5000, { luong: 100000, kimBinh: 20 }),
    a('boss_1', 'Đả Hổ Anh Hùng', 'Hạ 1 trùm.', 'bosses', 1, { luong: 10000, kimBinh: 5 }),
    a('boss_5', 'Chiến Thần Trùm', 'Hạ 5 trùm.', 'bosses', 5, { luong: 60000, kimBinh: 20 }),
    a('lv_30', 'Sơ Nhập Giang Hồ', 'Đạt cấp 30.', 'level', 30, { luong: 8000 }),
    a('lv_60', 'Cao Thủ Một Phương', 'Đạt cấp 60.', 'level', 60, { luong: 40000, kimBinh: 10 }),
    a('lv_89', 'Đỉnh Cao Võ Lâm', 'Đạt cấp 89.', 'level', 89, { luong: 200000, kimBinh: 50 }),
    a('lv_99', 'Võ Lâm Chí Tôn', 'Đạt cấp 99.', 'level', 99, { luong: 500000, kimBinh: 100 }),
    a('boss_8', 'Đồ Long Dũng Sĩ', 'Hạ 8 trùm.', 'bosses', 8, { luong: 150000, kimBinh: 40 }),
    a('quest_19', 'Huyền Thoại Võ Lâm', 'Hoàn thành 19 nhiệm vụ.', 'quests', 19, { luong: 200000, kimBinh: 50 }),
    a('maps_7', 'Đi Khắp Thiên Hạ', 'Đặt chân đến cả 7 bản đồ.', 'maps', 7, { luong: 100000, kimBinh: 30 }),
    a('plus_5', 'Thợ Rèn Học Việc', 'Cường hóa một món lên +5.', 'maxPlus', 5, { luong: 10000 }),
    a('plus_10', 'Thần Binh Lợi Khí', 'Cường hóa một món lên +10.', 'maxPlus', 10, { luong: 100000, kimBinh: 30 }),
    a('gem_1', 'Nhập Ngọc', 'Khảm viên ngọc đầu tiên.', 'gems', 1, { luong: 3000 }),
    a('gem_10', 'Bậc Thầy Khảm Ngọc', 'Khảm 10 viên ngọc.', 'gems', 10, { luong: 30000, kimBinh: 5 }),
    a('pet_1', 'Bạn Đồng Hành', 'Ấp nở thú cưng đầu tiên.', 'pets', 1, { luong: 5000 }),
    a('pet_30', 'Chủ Nhân Thú Cưng', 'Nuôi thú cưng đến cấp 30.', 'petLevel', 30, { luong: 50000, kimBinh: 10 }),
    a('sect_1', 'Có Môn Có Phái', 'Gia nhập một môn phái.', 'sect', 1, { luong: 5000 }),
    a('quest_5', 'Hiệp Khách Nhiệt Tình', 'Hoàn thành 5 nhiệm vụ.', 'quests', 5, { luong: 10000 }),
    a('quest_13', 'Hoàn Thành Hành Trình', 'Hoàn thành 13 nhiệm vụ.', 'quests', 13, { luong: 80000, kimBinh: 20 }),
    a('maps_5', 'Bước Chân Khắp Nơi', 'Đặt chân đến 5 bản đồ.', 'maps', 5, { luong: 30000, kimBinh: 10 }),
    a('dungeon_1', 'Xông Hang Huyết Ma', 'Vượt phó bản lần đầu.', 'clears', 1, { luong: 15000, kimBinh: 5 }),
    a('dungeon_10', 'Thường Khách Phó Bản', 'Vượt phó bản 10 lần.', 'clears', 10, { luong: 80000, kimBinh: 15 }),
    a('rich_1m', 'Đại Gia Võ Lâm', 'Sở hữu 1.000.000 Ngân Lượng.', 'luong', 1000000, { kimBinh: 20 }),
  ];
  const fresh = () => ({ kills: 0, bosses: 0, gems: 0, pets: 0, maxPlus: 0, maps: [] });
  A.sanitize = function (o) {
    const s = fresh(), src = o && typeof o.stats === 'object' && o.stats ? o.stats : {};
    for (const k of NUMS) s[k] = Number.isFinite(src[k]) && src[k] > 0 ? Math.floor(src[k]) : 0;
    s.maps = Array.isArray(src.maps) ? src.maps.filter((m, i, arr) => typeof m === 'string' && G.Data.Maps[m] && arr.indexOf(m) === i) : [];
    const ach = {}; if (o && o.ach && typeof o.ach === 'object') for (const k of Object.keys(o.ach)) if (A.LIST.some(x => x.id === k) && o.ach[k]) ach[k] = 1;
    return { stats: s, ach };
  };
  A.attach = function (p) { const c = A.sanitize(p); p.stats = c.stats; p.ach = c.ach; A.owner = p; };
  A.stat = (p, k) => A.STATS[k].get(p);
  A.progress = (p, def) => ({ cur: Math.min(def.need, A.stat(p, def.stat)), need: def.need, done: !!p.ach[def.id] });
  A.unlockedCount = p => Object.keys(p.ach).length;
  A.check = function (p) {
    p = p || A.owner; if (!p || !p.stats) return [];
    const got = [];
    for (const d of A.LIST) {
      if (p.ach[d.id] || A.stat(p, d.stat) < d.need) continue;
      p.ach[d.id] = 1; got.push(d);
      if (d.reward.luong) G.Economy.earn(p, 'luong', d.reward.luong); if (d.reward.kimBinh) G.Economy.earn(p, 'kimBinh', d.reward.kimBinh);
      say(`Thành tựu đạt được: ${d.name}! Thưởng ${[d.reward.luong ? d.reward.luong + ' Ngân Lượng' : '', d.reward.kimBinh ? d.reward.kimBinh + ' Kim Bính' : ''].filter(Boolean).join(', ')}.`, '#ffd24a');
      G.Events.emit('achievement', { id: d.id, name: d.name });
    }
    if (p.pet && p.stats.pets < 1) p.stats.pets = 1;
    const mp = Math.max(0, ...Object.values(p.equipment).map(e => (e && e.plus) || 0)); if (mp > p.stats.maxPlus) p.stats.maxPlus = mp;
    return got;
  };
  const on = (ev, fn) => G.Events.on(ev, e => { const p = A.owner; if (!p || !p.stats) return; fn(p, e || {}); A.check(p); });
  on('monsterKilled', (p, e) => { if (!e.monster) return; if (e.monster.isBoss) p.stats.bosses++; else p.stats.kills++; });
  on('forged', (p, e) => { if (e.plus > p.stats.maxPlus) p.stats.maxPlus = e.plus; });
  on('gemSocketed', p => { p.stats.gems++; });
  on('mapEntered', (p, e) => { if (e.map && !p.stats.maps.includes(e.map)) p.stats.maps.push(e.map); });
  for (const ev of ['levelup', 'questChanged', 'sectJoined', 'petChanged']) on(ev, () => {});
})();
