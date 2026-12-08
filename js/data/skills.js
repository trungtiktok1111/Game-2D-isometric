(function () {
  const G = globalThis.Game;
  const names = {
    quyen: ['Quyền Sơ Cấp', 'Thái Tổ Trường Quyền', 'Phục Hổ Quyền', 'Hàng Long Chưởng', 'Kim Cương Thủ', 'Phật Quang Chưởng', 'Đại Lực Kim Cương'],
    con: ['Côn Pháp Cơ Bản', 'Quét Ngang Côn', 'Mê Tung Côn', 'Thiết Bổng Phá Không', 'Long Đằng Côn', 'Phong Ma Côn', 'Bá Vương Côn'],
    dao: ['Đao Pháp Nhập Môn', 'Phách Địa Đao', 'Truy Phong Đao', 'Liệt Sơn Đao', 'Huyết Ảnh Đao', 'Thiên Địa Đao', 'Trảm Long Đao'],
    chung: ['Điểm Huyệt Thủ', 'Khinh Công Phi Thân', 'Hộ Thể Chân Khí', 'Dưỡng Sinh Quyết', 'Tụ Khí Quyết', 'Tâm Pháp Vòng Sáng', 'Nội Công Tuyệt Đỉnh'],
  };
  const tiers = [0, 10, 20, 30, 40, 50, 60];
  const els = { quyen: 'kim', con: 'moc', dao: 'hoa', chung: 'thuy' };
  const icons = { quyen: ['👊', '🥊', '🐅', '🐉', '✊', '☸️', '💥'], con: ['🥢', '🪵', '🌪️', '⚡', '🐲', '🔱', '👑'], dao: ['🔪', '🗡️', '🌬️', '⛰️', '🩸', '☯️', '⚔️'], chung: ['👆', '🪽', '🛡️', '🍃', '🔮', '✨', '🌟'] };
  const S = {};
  for (const w of Object.keys(names)) tiers.forEach((tier, i) => {
    const id = `${w}_${tier}`;
    S[id] = { id, name: names[w][i], weapon: w, tier, maxRank: 5 + Math.floor(i / 2), mpCost: 5 + i * 6, cooldown: 1 + i * 0.7, dmgMult: 1.2 + i * 0.35, element: i % 2 ? els[w] : null, range: 2 + (i > 3 ? 2 : 0), icon: icons[w][i] };
  });
  G.Data.Skills = S;
  G.Data.SkillTiers = tiers;
  G.Data.SkillWeapons = { quyen: 'Quyền Pháp', con: 'Côn Pháp', dao: 'Thiếu Lâm Đao', chung: 'Thông dụng khác' };
})();
