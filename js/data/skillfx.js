// Hiệu ứng phụ của kỹ năng môn phái (ngoài sát thương): xem G.Status. Khóa = id kỹ năng.
// slow/root/freeze/silence/defDown/atkDown: gây lên mục tiêu (và quái bị diện rộng); burn/bleed: mult × sát thương trung bình mỗi giây;
// knock/pull: số ô đẩy / kéo; cleanse: giải hiệu ứng xấu của mình; reflect/dodge: cho chiêu cường hóa (buff).
(function () {
  const G = globalThis.Game, D = G.Data;
  const F = D.SkillFx = {
    thieulam_20: { reflect: 0.15 }, thieulam_30: { defDown: { pct: 0.2, t: 8 } }, thieulam_70: { cleanse: true }, thieulam_80: { knock: 2 },
    vodang_20: { slow: { pct: 0.3, t: 4 } }, vodang_40: { slow: { pct: 0.4, t: 5 } }, vodang_50: { pull: true }, vodang_70: { dodge: 0.2 },
    caibang_20: { knock: 2 }, caibang_30: { slow: { pct: 0.25, t: 4 } }, caibang_60: { atkDown: { pct: 0.15, t: 6 } }, caibang_80: { knock: 3 },
    nga_mi_20: { cleanse: true }, nga_mi_30: { dodge: 0.15 }, nga_mi_40: { cleanse: true }, nga_mi_50: { atkDown: { pct: 0.2, t: 6 } }, nga_mi_60: { cleanse: true }, nga_mi_80: { atkDown: { pct: 0.25, t: 8 }, root: { t: 3 } },
    duongmon_30: { root: { t: 3 } }, duongmon_40: { bleed: { mult: 0.4, t: 6 } }, duongmon_50: { defDown: { pct: 0.2, t: 8 } }, duongmon_60: { root: { t: 2.5 }, bleed: { mult: 0.45, t: 6 } },
    ngudoc_20: { atkDown: { pct: 0.15, t: 6 } }, ngudoc_50: { slow: { pct: 0.3, t: 5 } }, ngudoc_60: { atkDown: { pct: 0.25, t: 8 } }, ngudoc_70: { silence: { t: 4 } },
    minhgiao_20: { reflect: 0.2 }, minhgiao_30: { burn: { mult: 0.35, t: 5 } }, minhgiao_40: { burn: { mult: 0.4, t: 5 } }, minhgiao_50: { burn: { mult: 0.5, t: 6 } }, minhgiao_60: { burn: { mult: 0.6, t: 6 } }, minhgiao_70: { reflect: 0.15 }, minhgiao_80: { burn: { mult: 0.8, t: 8 } },
    hoason_20: { bleed: { mult: 0.3, t: 5 } }, hoason_40: { bleed: { mult: 0.35, t: 6 } }, hoason_60: { bleed: { mult: 0.5, t: 6 } }, hoason_70: { defDown: { pct: 0.3, t: 10 } }, hoason_80: { bleed: { mult: 0.45, t: 7 }, knock: 1 },
    conlon_10: { slow: { pct: 0.2, t: 3 } }, conlon_20: { freeze: { t: 1.5 } }, conlon_40: { freeze: { t: 1 }, slow: { pct: 0.4, t: 4 } }, conlon_50: { slow: { pct: 0.5, t: 5 } }, conlon_60: { freeze: { t: 2.5 } }, conlon_80: { freeze: { t: 2 }, slow: { pct: 0.4, t: 5 } },
    como_30: { cleanse: true }, como_40: { slow: { pct: 0.3, t: 4 } }, como_50: { atkDown: { pct: 0.2, t: 6 } }, como_60: { bleed: { mult: 0.4, t: 5 } }, como_70: { cleanse: true }, como_80: { silence: { t: 5 }, slow: { pct: 0.3, t: 5 } } };
  for (const [id, f] of Object.entries(F)) { const s = D.Skills[id]; if (!s) continue; s.fx = f; if (f.freeze) delete s.stun; if (f.burn) delete s.poison; }   // băng thay cho choáng, lửa thay cho độc
})();
