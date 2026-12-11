(function () {
  // Nhiệm vụ ngày: ba ô (d_1 việc làng, d_2 việc giang hồ, d_3 việc môn phái), mỗi ngày đổi dạng theo vòng quay: săn quái chỉ định, thu thập, đưa thư (đi tới nơi), dẹp hai loài, thảo phạt boss, rèn luyện ở khu vực của môn phái.
  // Cùng ngày + cùng cấp thì mọi người nhận giống nhau. Khi nhận, bản chụp (def) được lưu trong hồ sơ nhiệm vụ nên không đổi giữa chừng dù qua ngày, lên cấp, hay lưu/nạp.
  const G = globalThis.Game, D = G.Data, Dy = G.Daily = { SLOTS: ['d_1', 'd_2', 'd_3'], KINDS: ['hunt', 'gather', 'travel', 'duo', 'boss', 'sect'] };
  const ROT = { d_1: ['hunt', 'gather', 'travel'], d_2: ['boss', 'duo', 'hunt'], d_3: ['sect', 'gather', 'duo'] };
  const SCALE = { d_1: 0.6, d_2: 1, d_3: 0.8 };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rngf = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const dayNum = iso => Math.floor(Date.parse(iso + 'T00:00:00Z') / 86400000) || 0;
  const pickN = (arr, r, k) => { const a = arr.slice(), out = []; while (a.length && out.length < k) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; };
  const mapsOf = id => Object.values(D.Maps).filter(m => (m.monsterSpawns || []).some(s => s.monster === id));
  const mapList = id => { const n = mapsOf(id).filter(m => !m.req).slice(0, 2).map(m => m.name); return n.length ? n.join(' hoặc ') : 'vùng hoang dã'; };
  const GEAR = ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring', 'mount', 'gem'];

  const pool = (L, sectMap) => {
    const all = Object.values(D.Monsters).filter(m => !m.isBoss && m.level >= 1);
    if (sectMap) { const here = new Set(sectMap.monsterSpawns.map(s => s.monster)); return all.filter(m => here.has(m.id)); }
    let lo = L - 6, hi = L + 1, out = [];
    for (let k = 0; k < 6 && out.length < 2; k++) { out = all.filter(m => m.field !== 'sect' && m.level >= Math.max(1, lo) && m.level <= hi); lo -= 3; hi += 1; }
    return out;
  };
  const sectMapOf = p => p.sect && Object.values(D.Maps).find(m => m.sectId === p.sect);
  const bandOf = L => Math.max(1, Math.min(8, Math.floor(L / 10)));
  const kill = (monster, n) => ({ type: 'kill', monster, n });

  const make = {
    hunt(p, r, slot, P) { const m = P[Math.floor(r() * P.length)], n = 18 + Math.floor(r() * 14); return { name: `Trừ Hại: ${m.name}`, desc: `${m.name} (Lv${m.level}) đang quấy phá quanh ${mapList(m.id)}. Hạ ${n} con.`, objectives: [kill(m.id, n)] }; },
    duo(p, r, slot, P) { const [a, b] = pickN(P, r, 2); if (!b) return make.hunt(p, r, slot, P); const n = 9 + Math.floor(r() * 5); return { name: `Dẹp Loạn: ${a.name} & ${b.name}`, desc: `Hai loài ${a.name} và ${b.name} đang hoành hành; mỗi loài hạ ${n} con.`, objectives: [kill(a.id, n), kill(b.id, n)] }; },
    gather(p, r, slot, P) {
      const opts = []; for (const m of P) for (const d of m.drops || []) if (d.rate >= 0.1 && D.Items[d.item] && !GEAR.includes(D.Items[d.item].type)) opts.push({ m, item: d.item });
      if (!opts.length) return make.hunt(p, r, slot, P); const o = opts[Math.floor(r() * opts.length)], n = 4 + Math.floor(r() * 4), it = D.Items[o.item];
      return { name: `Thu Thập: ${it.name}`, desc: `Đệ tử cần ${n} ${it.name}. ${o.m.name} (Lv${o.m.level}) quanh ${mapList(o.m.id)} thường mang theo.`, objectives: [{ type: 'collect', item: o.item, n }] };
    },
    travel(p, r) {
      const place = p.level < 10 ? 'village' : 'city', ms = Object.values(D.Maps).filter(m => m.place === place && !m.req && !m.battleground); if (ms.length < 2) return null;
      const [a, b] = pickN(ms, r, 2); return { name: 'Đưa Thư Gấp', desc: `Có thư khẩn cần chuyển: tới ${a.name}, rồi ${b.name}. Đường xa, có thể dùng Hồi Thành Phù hoặc Thông Thiên Lệnh mua ở Tạp Hóa.`, objectives: [{ type: 'visit', map: a.id }, { type: 'visit', map: b.id }] };
    },
    boss(p, r) {
      const L = p.level, bs = Object.values(D.Bosses).filter(b => b.level <= L + 5 && b.level >= L - 25); if (!bs.length) return null; const b = bs[Math.floor(r() * bs.length)];
      return { name: `Thảo Phạt ${b.name}`, desc: `${b.name} (Lv${b.level}) gây họa một phương. Cùng đồng đạo hạ hắn (cần gây sát thương).`, objectives: [{ type: 'boss', boss: b.id }], minLevel: Math.max(1, b.level - 8) };
    },
    sect(p, r, slot, P, sm) {
      const band = bandOf(p.level), a = D.SectAreas[band - 1], ms = P.filter(m => m.band === band); if (!sm || !ms.length) return null; const m = ms[Math.floor(r() * ms.length)], n = 16 + Math.floor(r() * 10);
      return { name: `Môn Phái: Rèn Luyện Khu ${a.name}`, desc: `Chưởng môn giao nhiệm vụ rèn luyện ở khu ${a.name} (Lv${a.lo}–${a.hi}) của ${sm.name}: hạ ${n} ${m.name}.`, objectives: [kill(m.id, n)] };
    },
  };
  // một ô trong ngày → định nghĩa nhiệm vụ (hoặc null nếu không dựng được)
  Dy.roll = function (p, slot, date) {
    const si = Dy.SLOTS.indexOf(slot), L = Math.max(1, p.level), sm = slot === 'd_3' ? sectMapOf(p) : null, SP = sm ? pool(L, sm).filter(m => m.band === bandOf(L)) : [], P = slot === 'd_3' ? SP : [];
    const day = dayNum(date), r = rngf(hash(date + slot + bandOf(L) + (p.sect || '')));
    const order = ROT[slot], start = ((day % order.length) + order.length) % order.length;
    for (let k = 0; k < order.length + 1; k++) {
      const kind = k < order.length ? order[(start + k) % order.length] : 'hunt'; let d = null;
      if (slot === 'd_3' && !sm) d = make.hunt(p, r, slot, pool(L)); else if (slot === 'd_3' ? SP.length : true) d = make[kind](p, r, slot, slot === 'd_3' ? SP : pool(L), sm);
      if (d && (d.kind = kind)) { const E = G.Entities, e = Math.round(E.expToNext(L) * SCALE[slot]); d.reward = { exp: e, luong: Math.round((400 + 150 * L) * (1 + si * 0.4)), items: [[slot === 'd_1' ? 'hp_potion' : 'huyen_tinh', slot === 'd_1' ? 5 : 2]] }; d.minLevel = Math.max(d.minLevel || 1, slot === 'd_3' ? 10 : 1); return d; }
    }
    return null;
  };
  const apply = (id, d) => { Object.assign(D.Quests[id], { kind: d.kind, name: d.name, desc: d.desc, objectives: d.objectives, reward: d.reward, minLevel: d.minLevel }); };
  Dy.snapshot = id => { const q = D.Quests[id]; return JSON.parse(JSON.stringify({ kind: q.kind, name: q.name, desc: q.desc, objectives: q.objectives, reward: q.reward, minLevel: q.minLevel })); };
  // kiểm tra bản chụp đọc từ file lưu: chỉ quái / vật phẩm / bản đồ / boss có thật, thưởng trong giới hạn
  Dy.valid = function (d) {
    if (!d || typeof d !== 'object' || !Dy.KINDS.includes(d.kind) || typeof d.name !== 'string' || typeof d.desc !== 'string' || d.name.length > 120 || d.desc.length > 400) return false;
    if (!Array.isArray(d.objectives) || !d.objectives.length || d.objectives.length > 3) return false;
    for (const o of d.objectives) {
      if (!o || typeof o !== 'object') return false;
      if (o.type === 'kill') { if (!D.Monsters[o.monster] || !(o.n >= 1 && o.n <= 200)) return false; }
      else if (o.type === 'collect') { if (!D.Items[o.item] || !(o.n >= 1 && o.n <= 50)) return false; }
      else if (o.type === 'visit') { if (!D.Maps[o.map] || D.Maps[o.map].battleground) return false; }
      else if (o.type === 'boss') { if (!D.Bosses[o.boss]) return false; } else return false;
    }
    const r = d.reward; if (!r || !(r.exp >= 0 && r.exp <= 5e6) || !(r.luong >= 0 && r.luong <= 2e6) || !Array.isArray(r.items) || r.items.length > 3) return false;
    for (const it of r.items) if (!Array.isArray(it) || !D.Items[it[0]] || !(it[1] >= 1 && it[1] <= 20)) return false;
    return Number.isInteger(d.minLevel) && d.minLevel >= 1 && d.minLevel <= 99;
  };
  // đồng bộ D.Quests.d_1..d_3 với người chơi: đang làm → dùng bản chụp đã lưu; chưa nhận → bản của hôm nay theo cấp hiện tại
  let memo = '', memoP = null;
  Dy.sync = function (p, s) {
    const date = G.Quests.today(); let key = date + '|' + p.level + '|' + (p.sect || '');
    for (const id of Dy.SLOTS) { const rec = s.active[id]; key += rec && rec.def ? '|a' + id : ''; }
    key += '|' + (p.name || ''); if (key === memo && p === memoP && Dy.SLOTS.every(id => D.Quests[id].kind)) return; memo = key; memoP = p;
    for (const id of Dy.SLOTS) { const rec = s.active[id]; const d = rec && rec.def && Dy.valid(rec.def) ? rec.def : Dy.roll(p, id, date); if (d) apply(id, d); }
  };
})();
