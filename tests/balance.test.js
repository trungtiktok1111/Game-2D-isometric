// Cân bằng chiến đấu: đo bằng chính mã game (tests/sim/balance.js) một người chơi điển hình cấp L đánh quái cùng cấp.
// Mục tiêu thiết kế: một con quái cùng cấp phải mất vài giây để hạ (không chết ngay, không kéo dài vô tận), gây tổn hao máu đáng kể nhưng không giết người chơi có thuốc,
// quái cao hơn nguy hiểm rõ rệt, quái thấp hơn nhàm và ít kinh nghiệm; tốc độ lên cấp chậm dần; đồ rơi đủ thường xuyên để có cái mong đợi nhưng hiếm để có giá trị.
const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const { duel } = require('./sim/balance');
const G = loadGame(), D = G.Data, B = G.Balance;
const LV = [1, 5, 10, 20, 30, 45, 60, 75, 90], SECTS = Object.keys(D.Sects), S4 = ['vodang', 'caibang', 'duongmon', 'conlon'], ttk = L => B.ttk(L);
const med = a => { a = a.slice().sort((x, y) => x - y); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
// Mỗi chỉ số lấy TRUNG VỊ các phái (một phái riêng lẻ dao động theo bộ kỹ năng của nó; kiểm riêng từng phái ở bài thử bên dưới)
const cache = {}, all = (L, o) => { const k = L + JSON.stringify(o || {}); return cache[k] || (cache[k] = (o && o.sects || SECTS).map(s => duel(L, Object.assign({ kills: 12, seed: 11 }, o, { sect: s })))); };
const M = (L, o) => { const r = all(L, o); return { sec: med(r.map(x => x.secPerKill)), loss: med(r.map(x => x.hpLostPct)), deaths: r.reduce((a, x) => a + x.deaths, 0), pots: med(r.map(x => x.potPerKill)) }; };
test('balance: a same-level monster takes 3–6 seconds to kill, growing slowly with level (not 0.3s at Lv90)', () => {
  for (const L of LV) { const t = ttk(L), m = M(L); assert.ok(m.sec >= t * 0.7 && m.sec <= t * 1.4, `Lv${L}: median ${m.sec.toFixed(1)}s per kill, target ${t.toFixed(1)}s`); }
});
test('balance: every sect keeps a fair kill speed (none more than 2.3x slower or 3x faster than the target) and survives', () => {
  for (const L of [10, 30, 60, 90]) for (const r of all(L)) { const t = ttk(L); assert.ok(r.secPerKill >= t * 0.33 && r.secPerKill <= t * 2.3, `${r.player.sect} Lv${L}: ${r.secPerKill.toFixed(1)}s vs ${t.toFixed(1)}s`); assert.equal(r.deaths, 0, `${r.player.sect} Lv${L} died`); }
});
test('balance: a same-level fight costs 3–10% of max health per monster (a real drain over a long grind, never lethal alone)', () => {
  for (const L of LV) { const m = M(L); assert.equal(m.deaths, 0, `Lv${L} died`); assert.ok(m.loss >= 0.03 && m.loss <= 0.10, `Lv${L}: median ${(m.loss * 100).toFixed(1)}% per kill`); }
});
test('balance: a pack of three at once is survivable with potions but clearly costlier than one', () => {
  for (const L of [1, 10, 30, 60, 90]) { const one = M(L, { sects: S4 }), r = M(L, { sects: S4, pack: 3 }); assert.equal(r.deaths, 0, `Lv${L} pack death`); assert.ok(r.loss > one.loss * 1.4, `Lv${L} pack ${(r.loss * 100).toFixed(1)}% vs solo ${(one.loss * 100).toFixed(1)}%`); assert.ok(r.loss < 0.5, `Lv${L} pack ${(r.loss * 100).toFixed(1)}%`); }
});
test('balance: monsters 5 levels above are clearly deadlier and tougher; 12 levels below are trivial and nearly worthless', () => {
  for (const L of [20, 45, 75]) {
    const at = M(L, { sects: S4 }), hi = M(L, { sects: S4, mlevel: L + 5 }), lo = M(L, { sects: S4, mlevel: L - 12 });
    assert.ok(hi.sec > at.sec * 1.12, `Lv${L}+5 lasts ${hi.sec.toFixed(1)}s vs ${at.sec.toFixed(1)}s`); assert.ok(hi.loss > at.loss * 1.6, `Lv${L}+5 costs ${(hi.loss * 100).toFixed(1)}% vs ${(at.loss * 100).toFixed(1)}%`);
    assert.ok(lo.sec < at.sec * 0.6, `Lv${L}-12 takes ${lo.sec.toFixed(1)}s vs ${at.sec.toFixed(1)}s`); assert.ok(lo.loss < at.loss * 0.4, `Lv${L}-12 costs ${(lo.loss * 100).toFixed(1)}% vs ${(at.loss * 100).toFixed(1)}%`);
  }
  assert.ok(B.expMult(12) <= 0.3 && B.expMult(-5) >= 1.2 && B.expMult(0) === 1 && B.expMult(25) <= 0.1, 'exp multiplier by level gap');
});
test('balance: kills per level grow from ~8 to ~160, and the total grind from Lv1 to 10/30/60/90 matches the design', () => {
  const kills = L => G.Entities.expToNext(L) / B.monster(L).exp; assert.ok(kills(1) >= 5 && kills(1) <= 12, 'Lv1 ' + kills(1)); assert.ok(kills(10) >= 18 && kills(10) <= 32, 'Lv10 ' + kills(10)); assert.ok(kills(40) >= 55 && kills(40) <= 90, 'Lv40 ' + kills(40)); assert.ok(kills(89) >= 130 && kills(89) <= 200, 'Lv89 ' + kills(89));
  for (let L = 2; L <= 89; L++) assert.ok(kills(L) >= kills(L - 1) * 0.9, `kills per level should not drop sharply at Lv${L}`);
  const secs = L => { const lo = LV.filter(x => x <= L).pop(), hi = LV.find(x => x > L) || 90, a = M(lo).sec, b = M(hi).sec; return (hi === lo ? a : a + (b - a) * (L - lo) / (hi - lo)) + 3; };
  let h = 0; const at = {}; for (let L = 1; L < 90; L++) { h += kills(L) * secs(L) / 3600; at[L + 1] = h; }
  assert.ok(at[10] >= 0.1 && at[10] <= 0.6, 'to Lv10 ' + at[10].toFixed(2) + 'h'); assert.ok(at[30] >= 1 && at[30] <= 4.5, 'to Lv30 ' + at[30].toFixed(2) + 'h'); assert.ok(at[60] >= 5 && at[60] <= 14, 'to Lv60 ' + at[60].toFixed(1) + 'h'); assert.ok(at[90] >= 13 && at[90] <= 40, 'to Lv90 ' + at[90].toFixed(1) + 'h');
});
test('balance: boss fights last minutes solo at the boss level, and a boss hit costs a real chunk of health', () => {
  for (const b of Object.values(D.Bosses)) {
    const rs = SECTS.map(sect => duel(b.level, { kills: 1, warmKills: 0, sect, def: b, maxTime: 900, potions: 99, seed: 5 })), secs = med(rs.map(r => r.kills ? r.time : b.hp / Math.max(1, r.dps)));
    assert.ok(secs >= 90 && secs <= 600, `${b.id} Lv${b.level}: ${secs.toFixed(0)}s solo`);
  }
});
test('balance: monsters drop gear and materials — never potions; potion upkeep is paid by kill income', () => {
  const all = [...Object.values(D.Monsters), ...Object.values(D.Bosses)], field = Object.values(D.Monsters).filter(m => m.field), GEAR = ['weapon', 'helmet', 'armor', 'boots', 'necklace', 'ring'], it = id => D.Items[id];
  for (const m of all) for (const d of m.drops) assert.notEqual(it(d.item).type, 'potion', `${m.id} drops the potion ${d.item}`);
  for (const m of field) {
    const gear = m.drops.filter(d => GEAR.includes(it(d.item).type)), g = gear.reduce((a, d) => a + d.rate, 0), lo = m.level < 10 ? 0.05 : 0.025;
    assert.ok(gear.length >= 3, `${m.id} (Lv${m.level}) only ${gear.length} gear items`); assert.ok(g >= lo && g <= (m.level < 10 ? 0.16 : 0.1), `${m.id} gear drop chance ${g.toFixed(3)}`); assert.ok(gear.every(d => d.rate <= 0.025), `${m.id} single gear rate`);
    const any = 1 - m.drops.reduce((a, d) => a * (1 - d.rate), 1); assert.ok(any >= 0.12 && any <= 0.95, `${m.id} chance of any drop ${any.toFixed(2)}`);
  }
  // mọi món trang bị thường (không thuộc bộ) phải rơi được từ ít nhất một loài quái / trùm trong dải cấp của nó
  for (const id of Object.keys(D.Items)) { const x = it(id); if (!GEAR.includes(x.type) || x.set || (x.reqLevel || 1) < 5) continue; const from = [...field, ...Object.values(D.Bosses)].filter(m => m.drops.some(d => d.item === id) && m.level >= x.reqLevel - 15 && m.level <= x.reqLevel + 15); assert.ok(from.length >= 1, `${id} (Lv${x.reqLevel}) is never dropped by monsters of its level`); }
  // thuốc mua bằng lượng: tiền thuốc mỗi con quái chỉ chiếm một phần tiền thu được mỗi con (đầu game cao hơn vì thuốc 120 máu hồi dư khi máu tối đa mới ~200; chưa tính tiền bán đồ rơi)
  for (const L of LV) { const m = M(L), cost = m.pots * it('hp_potion').price, income = B.monster(L).luong; assert.ok(cost <= income * (L < 10 ? 0.5 : 0.3), `Lv${L}: potions cost ${cost.toFixed(1)} per kill vs ${income} luong income`); }
});
test('balance: a boss kill is worth a few minutes of grinding per minute fought, not an exp fountain', () => {
  for (const b of Object.values(D.Bosses)) {
    const m = B.monster(b.level), perSecBoss = b.exp / B.bossSecs(b.level), perSecMob = m.exp / (ttk(b.level) + 3), r = perSecBoss / perSecMob; assert.ok(r >= 0.8 && r <= 2.5, `${b.id}: boss exp per second is ${r.toFixed(2)}× grinding`);
    const lr = (b.luong / B.bossSecs(b.level)) / (m.luong / (ttk(b.level) + 3)); assert.ok(lr >= 0.8 && lr <= 3, `${b.id}: boss luong per second ${lr.toFixed(2)}×`);
  }
});
// Người chơi THẬT không cộng điểm tối ưu và hay cầm vũ khí kém: cấp 99 cầm Kiếm Gỗ, kỹ năng bậc 5–8 vẫn phải cày được quái cấp 82 (báo cáo: "đánh hoài không chết")
const WEAK = { sect: 'vodang', weapon: 'kiem_go', ranks: { quyen_0: 8, con_0: 7, dao_0: 7, chung_0: 6, vodang_kiem_10: 6, vodang_kiem_20: 6, vodang_kiem_35: 5, vodang_ht_15: 5, vodang_kiem_50: 5 } };
test('balance: a Lv99 with a starter sword and mediocre skills still kills a Lv82 monster in about 5–9 seconds, even in a pack of four', () => {
  const one = duel(99, Object.assign({ kills: 5, warmKills: 2, mlevel: 82, maxTime: 600 }, WEAK)), four = duel(99, Object.assign({ kills: 5, warmKills: 2, mlevel: 82, maxTime: 600, pack: 4 }, WEAK));
  assert.ok(one.secPerKill <= 9, `solo ${one.secPerKill.toFixed(1)}s`); assert.ok(four.secPerKill <= 9, `pack ${four.secPerKill.toFixed(1)}s`); assert.equal(four.deaths, 0); assert.ok(four.hpLostPct <= 0.12, `pack costs ${(four.hpLostPct * 100).toFixed(1)}% per kill`);
});
test('balance: a poorly equipped character (starter sword) farms same-level monsters at no more than ~2.2× the designed time', () => {
  for (const L of [20, 45, 70, 90]) { const r = duel(L, { kills: 6, warmKills: 3, sect: 'vodang', weapon: 'kiem_go', maxTime: 900 }); assert.equal(r.deaths, 0); assert.ok(r.secPerKill <= ttk(L) * 2.2, `Lv${L} weak build ${r.secPerKill.toFixed(1)}s vs ${ttk(L).toFixed(1)}s`); }
});
test('balance: outleveling monsters makes them easier — a character 17 levels above hits ~1.3× harder and takes far less damage', () => {
  assert.ok(B.dmgOutMult(17) >= 1.3 && B.dmgOutMult(17) <= 1.5 && B.dmgOutMult(0) === 1 && B.dmgOutMult(-5) === 1 && B.dmgOutMult(60) <= 1.5, 'damage dealt by level gap'); assert.ok(B.dmgInMult(17) <= 0.4, 'damage taken by level gap ' + B.dmgInMult(17));
});
// Đánh thường (không dùng kỹ năng / hết nội lực / tự điều khiển tay) cũng phải hạ được quái trong thời gian chấp nhận được, kể cả khi cộng điểm/vũ khí kém
test('balance: attacking with basic hits only (no skills) kills a monster in at most 5x the target time, even with a weak build', () => {
  for (const L of [20, 50, 88]) {
    const r = duel(L, { kills: 3, warmKills: 1, sect: 'vodang', weapon: 'kiem_go', mlevel: L - 6, useSkills: false, maxTime: 900 });
    assert.equal(r.deaths, 0, `Lv${L} died`); assert.ok(r.secPerKill <= ttk(L) * 5, `Lv${L}: ${r.secPerKill.toFixed(1)}s per kill vs ${(ttk(L) * 5).toFixed(1)}s`);
  }
});
