#!/usr/bin/env node
// node tests/sim/run.js [giờ=6] [cấp dừng=60] [seed=1]
const { createSim } = require('./sim');
const hours = +process.argv[2] || 6, stopLv = +process.argv[3] || 60, seed = +process.argv[4] || 1;
const sim = createSim({ seed, verbose: true }), { stat, p, G } = sim; const t0 = Date.now();
sim.run(hours * 3600, stopLv);
const fmt = s => { s = Math.round(s); return `${Math.floor(s / 3600)}h${String(Math.floor(s / 60) % 60).padStart(2, '0')}m`; };
console.log(`\n=== kết quả (seed ${seed}, chạy ${((Date.now() - t0) / 1000).toFixed(1)}s thật) ===`);
console.log(`thời gian chơi mô phỏng ${fmt(stat.time)} | cấp ${p.level} | chết ${stat.deaths} | giết ${stat.kills} | thuốc HP còn ${G.Inventory.count(p, 'hp_potion')} | phó bản ${stat.dungeons} (hỏng ${stat.dungeonFails}) | việc vặt ${stat.errands}`);
console.log('mốc cấp:', Object.entries(stat.levelAt).filter(([l]) => l % 5 === 0).map(([l, t]) => `Lv${l}@${fmt(t)}`).join('  '));
console.log('nhiệm vụ xong:', Object.entries(stat.questAt).map(([q, t]) => `${q}@${fmt(t)}`).join('  ') || '(không)');
console.log('boss:', JSON.stringify(stat.bossKills), '| giết theo bản đồ:', JSON.stringify(stat.byMap));
console.log('trang bị đã mặc/mua:', Object.entries(stat.gearAt).map(([i, t]) => `${i}@${fmt(t)}`).join('  '));
console.log('mặc:', Object.entries(p.equipment).filter(([, e]) => e).map(([s, e]) => `${s}=${e.id}`).join(' '));
if (stat.stuck.length) console.log('KẸT:', JSON.stringify(stat.stuck, null, 0));
console.log('chết:', stat.notes.slice(0, 15).join(' | '));
