#!/usr/bin/env node
// Báo cáo cân bằng: người chơi điển hình đánh quái cùng cấp (dùng đúng mã game). `node tools/balance-report.js [phái]`
// `--calibrate`: đo lại sức đánh thực tế (trung vị các phái) và ghi lại bảng G.Balance.REF trong js/data/balance.js (lặp vài vòng cho hội tụ).
const path = require('path'), fs = require('fs');
const { duel } = require('../tests/sim/balance');
const file = path.join(__dirname, '..', 'js', 'data', 'balance.js'), mon = path.join(__dirname, '..', 'js', 'data', 'monsters.js');
const reload = () => { for (const f of [file, mon]) delete require.cache[require.resolve(f)]; require(file); require(mon); };
const LV = [1, 3, 5, 8, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90];
const med = a => { a = a.slice().sort((x, y) => x - y); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
function table(sect) {
  console.log('Lv  máu quái  sát thương | giây/con (mục tiêu) | %máu mất/con | thuốc/con | EXP/con | máu người');
  for (const L of LV) { const r = duel(L, { kills: 20, sect, seed: 11 }); console.log(String(L).padEnd(3), String(r.def.hp).padStart(8), String(r.def.dmg).padStart(7), '    |', r.secPerKill.toFixed(1).padStart(6), '(' + globalThis.Game.Balance.ttk(L).toFixed(1) + ')', '   |', (r.hpLostPct * 100).toFixed(1).padStart(8) + '%', '   |', (r.potions / r.kills).toFixed(2).padStart(6), '   |', String(r.def.exp).padStart(5), ' |', r.maxHp); }
}
if (process.argv.includes('--calibrate')) {
  const sects = Object.keys(require('../tests/load').loadGame().Data.Sects);
  for (let it = 0; it < (+process.env.ITERS || 5); it++) {
    const G = globalThis.Game, sec = {}, eff = {};   // sec[phái][cấp], eff[cấp] = các số đo
    for (const L of LV) { eff[L] = []; for (const s of sects) { const r = duel(L, { kills: 14, sect: s, seed: 11 }); (sec[s] = sec[s] || {})[L] = r.secPerKill; eff[L].push(r.def.hp / Math.max(0.5, r.secPerKill)); } }
    const rows = LV.map(L => { const p = duel(L, { kills: 1, sect: 'caibang', def: Object.assign({}, G.Data.Monsters[Object.keys(G.Data.Monsters)[0]], { hp: 1, dmg: 0 }) }).player, c = G.Balance.player(L); return [L, Math.round(Math.sqrt(med(eff[L]) * c.dps)), p.maxHp(), G.Inventory.bonus(p).def]; });
    const SECT = {}; for (const s of sects) { const ls = LV.filter(L => L >= 10), gm = Math.exp(ls.reduce((a, L) => a + Math.log(sec[s][L] / G.Balance.ttk(L)), 0) / ls.length); SECT[s] = Math.round(G.Balance.SECT[s] * Math.pow(gm, 0.6) * 100) / 100; }
    const mF = med(Object.values(SECT)); for (const s of sects) SECT[s] = Math.round(SECT[s] / mF * 100) / 100;   // chuẩn hóa: trung vị các phái = 1 (tránh trôi chung)
    const txt = '  B.REF = [  // [cấp, sát thương/giây hiệu dụng (trung vị 10 phái, đo trên quái thật), máu tối đa, phòng thủ]\n    ' + rows.map(r => `[${r.join(', ')}]`).join(', ').replace(/(\[[^\]]*\], ){5}/g, m => m + '\n    ') + ',\n  ];';
    let src = fs.readFileSync(file, 'utf8'); src = src.replace(/  B\.REF = \[[\s\S]*?\n  \];/, txt).replace(/  B\.SECT = \{[^}]*\};/, '  B.SECT = ' + JSON.stringify(SECT).replace(/"/g, '').replace(/:/g, ': ').replace(/,/g, ', ').replace('{', '{ ').replace('}', ' }') + ';'); fs.writeFileSync(file, src); reload();
    console.log('vòng', it + 1, 'phái:', JSON.stringify(SECT));
  }
}
table(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) || 'caibang');
