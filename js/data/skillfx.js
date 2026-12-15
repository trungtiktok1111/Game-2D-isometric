// Hiệu ứng phụ của kỹ năng (ngoài sát thương), khai báo ngay trong js/data/sects.js (trường fx): xem G.Status.
// slow/root/freeze/silence/defDown/atkDown: gây lên mục tiêu (và quái bị diện rộng); burn/bleed: mult × sát thương trung bình mỗi giây;
// knock/pull: số ô đẩy / kéo; cleanse: giải hiệu ứng xấu của mình; reflect/dodge: cho chiêu cường hóa (buff).
(function () {
  const G = globalThis.Game, D = G.Data;
  D.SkillFx = {};
  for (const s of Object.values(D.Skills)) { const f = s.fx; if (!f) continue; D.SkillFx[s.id] = f; if (f.freeze) delete s.stun; if (f.burn) delete s.poison; }   // băng thay cho choáng, lửa thay cho độc
})();
