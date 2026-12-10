// Kiểm tra nhanh bằng mô phỏng (chạy trong tiến trình riêng để không làm bẩn trạng thái các test khác). In ra JSON.
const { createSim } = require('./sim');
const out = {};
{ // 1) đầu game: 25 phút chơi phải lên được cấp 10 và xong chuỗi nhiệm vụ đầu mà không chết liên tục
  const sim = createSim({ seed: 1, skipDungeon: true }); sim.run(25 * 60, 12);
  out.early = { level: sim.p.level, deaths: sim.stat.deaths, quests: sim.p.quests.done.slice(0, 4), minutes: Math.round(sim.stat.time / 60) };
}
{ // 2) phó bản: nhân vật cấp 24 hạ hết 3 đợt + trùm trong thời gian cho phép (trước đây tự động đánh không bao giờ tới chỗ trùm)
  const sim = createSim({ seed: 2, cfg: { goal: 'dungeon' } }), { G, p, S } = sim; p.level = 24; p.hp = p.maxHp(); G.Inventory.add(p, 'hp_potion', 40); let res = null;
  for (let i = 0; i < 4000 && !res; i++) { sim.tick(0.2); const st = G.Dungeon.state; if (st && (st.phase === 'clear' || st.phase === 'fail')) res = { phase: st.phase, sec: Math.round(st.t) }; }
  out.dungeon = res || { phase: 'none' };
}
console.log(JSON.stringify(out));
