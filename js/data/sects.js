(function () {
  // 10 môn phái (đủ 10 họ nhân vật), mỗi phái 5 kỹ năng riêng (Lv10..50). Kỹ năng được nhập vào Data.Skills với cờ `sect`.
  const G = globalThis.Game, D = G.Data;
  const tiers = [10, 20, 30, 40, 50];
  // k(tên, vũ khí/ kiểu hoạt ảnh, icon, hiệu ứng, hệ số riêng)
  const K = (name, weapon, icon, fx) => Object.assign({ name, weapon, icon }, fx || {});
  const SECTS = {
    thieulam: { name: 'Thiếu Lâm', color: '#e8a317', element: 'kim', desc: 'Võ học cương mãnh: thân thể rắn chắc, quyền chưởng quét cả đám đông.', passive: { hpPct: 0.15 }, skills: [
      K('La Hán Quyền', 'quyen', '👊'), K('Kim Chung Tráo', 'chung', '🔔', { buffFx: { def: 0.3, dur: 40 } }), K('Long Trảo Thủ', 'quyen', '🐉', { stun: 2 }),
      K('Phật Quang Phổ Chiếu', 'quyen', '☸️', { aoe: 2 }), K('Bàn Nhược Chưởng', 'quyen', '💥', { bonus: 0.5 })] },
    vodang: { name: 'Võ Đang', color: '#4a90e2', element: 'tho', desc: 'Lấy nhu thắng cương: kiếm pháp biến hóa, tăng sức công cho bản thân.', passive: { dmgPct: 0.08 }, skills: [
      K('Thái Cực Kiếm', 'dao', '☯️'), K('Lưỡng Nghi Kiếm Pháp', 'dao', '🌓', { aoe: 1.5 }), K('Thuần Dương Vô Cực', 'chung', '☀️', { buffFx: { atk: 0.25, dur: 40 } }),
      K('Thiên Địa Vô Cực', 'dao', '⚔️', { bonus: 0.4 }), K('Thái Cực Quyết', 'dao', '🌀', { aoe: 2.5, stun: 1 })] },
    caibang: { name: 'Cái Bang', color: '#9a7a3a', element: 'moc', desc: 'Côn pháp quái dị, đòn độc và choáng, chịu đòn giỏi.', passive: { hpPct: 0.08, dmgPct: 0.05 }, skills: [
      K('Đả Cẩu Bổng', 'con', '🥢'), K('Thiên Hạ Vô Cẩu', 'con', '🐕', { stun: 1.5 }), K('Túy Quyền Bổng', 'con', '🍶', { poison: { mult: 0.45, t: 6 } }),
      K('Phản Ứng Bổng', 'con', '🪵', { aoe: 2 }), K('Đả Cẩu Bổng Tuyệt', 'con', '🐲', { poison: { mult: 0.6, t: 8 }, bonus: 0.3 })] },
    nga_mi: { name: 'Nga Mi', color: '#e87fb4', element: 'thuy', desc: 'Nội lực dồi dào: hồi máu, tăng công thủ, kiếm trận diện rộng.', passive: { mpPct: 0.2 }, skills: [
      K('Phật Quang Kiếm', 'dao', '🌸'), K('Từ Bi Hộ Thể', 'chung', '💗', { heal: 0.3 }), K('Tụ Linh Quyết', 'chung', '✨', { buffFx: { atk: 0.2, def: 0.2, dur: 40 } }),
      K('Phổ Độ Chúng Sinh', 'chung', '🪷', { heal: 0.6 }), K('Nga Mi Kiếm Trận', 'dao', '🗡️', { aoe: 2 })] },
    duongmon: { name: 'Đường Môn', color: '#44b86a', element: 'hoa', desc: 'Ám khí tẩm độc: sát thương cao, độc phát từ từ.', passive: { dmgPct: 0.1 }, skills: [
      K('Mãn Thiên Hoa Vũ', 'dao', '🌺'), K('Độc Sa Chưởng', 'quyen', '☠️', { poison: { mult: 0.4, t: 6 } }), K('Phi Đao Liên Hoàn', 'dao', '🔪', { aoe: 2 }),
      K('Huyết Ảnh Châm', 'dao', '🩸', { poison: { mult: 0.55, t: 8 }, stun: 1 }), K('Đường Môn Tuyệt Kỹ', 'dao', '💣', { bonus: 0.7 })] },
    ngudoc: { name: 'Ngũ Độc', color: '#7ac943', element: 'moc', desc: 'Dùng độc làm vũ khí: đòn nào cũng thấm độc, bào mòn kẻ địch từng giây.', passive: { dmgPct: 0.06, hpPct: 0.06 }, skills: [
      K('Xà Độc Châm', 'dao', '🐍', { poison: { mult: 0.35, t: 6 } }), K('Ngũ Độc Chưởng', 'quyen', '🕷️', { poison: { mult: 0.45, t: 7 } }), K('Thiềm Công', 'chung', '🐸', { buffFx: { atk: 0.28, dur: 40 } }),
      K('Vạn Độc Phệ Tâm', 'dao', '🦂', { poison: { mult: 0.55, t: 8 }, stun: 1 }), K('Ngũ Độc Thần Công', 'dao', '☠️', { poison: { mult: 0.7, t: 9 }, bonus: 0.35 })] },
    minhgiao: { name: 'Minh Giáo', color: '#e0452b', element: 'hoa', desc: 'Thánh hỏa thiêu rụi mọi thứ: sát thương diện rộng, tự tăng công thủ.', passive: { dmgPct: 0.1 }, skills: [
      K('Thánh Hỏa Chưởng', 'quyen', '🔥'), K('Càn Khôn Đại Na Di', 'chung', '🌀', { buffFx: { atk: 0.2, def: 0.25, dur: 40 } }), K('Minh Tôn Hỏa Diễm', 'dao', '🕯️', { aoe: 2 }),
      K('Thánh Hỏa Quang', 'dao', '☀️', { aoe: 2.5, bonus: 0.25 }), K('Thiên Hỏa Liệu Nguyên', 'dao', '🌋', { aoe: 3, bonus: 0.5 })] },
    hoason: { name: 'Hoa Sơn', color: '#c9b037', element: 'kim', desc: 'Kiếm tông thượng thừa: kiếm chiêu sắc bén, bạo phát sát thương cao.', passive: { dmgPct: 0.12 }, skills: [
      K('Hoa Sơn Kiếm Pháp', 'dao', '🗡️'), K('Phá Kiếm Thức', 'dao', '⚡', { bonus: 0.35 }), K('Tử Hà Thần Công', 'chung', '🌅', { buffFx: { atk: 0.3, dur: 40 } }),
      K('Hỗn Nguyên Kiếm', 'dao', '🌪️', { aoe: 2 }), K('Hoa Sơn Luận Kiếm', 'dao', '🏔️', { stun: 1.5, bonus: 0.6 })] },
    conlon: { name: 'Côn Lôn', color: '#6fc3e8', element: 'thuy', desc: 'Băng tuyết Côn Lôn: đóng băng đối thủ, giữ vững thủ thế.', passive: { mpPct: 0.12, dmgPct: 0.04 }, skills: [
      K('Côn Lôn Kiếm Pháp', 'dao', '❄️'), K('Băng Phách Kiếm', 'dao', '🧊', { stun: 1.5 }), K('Tuyết Sơn Hộ Thể', 'chung', '⛄', { buffFx: { def: 0.35, dur: 40 } }),
      K('Hàn Băng Tuyệt', 'dao', '🌨️', { aoe: 2, stun: 1 }), K('Thiên Sơn Tuyết Kiếm', 'dao', '🗻', { aoe: 2.5, bonus: 0.4 })] },
    como: { name: 'Cổ Mộ', color: '#b9a3e3', element: 'tho', desc: 'Võ học ẩn mình trong mộ cổ: nội lực thâm hậu, vừa công vừa tự hồi phục.', passive: { mpPct: 0.15, dmgPct: 0.05 }, skills: [
      K('Ngọc Nữ Kiếm Pháp', 'dao', '🌙'), K('Ngọc Nữ Tâm Kinh', 'chung', '📜', { buffFx: { atk: 0.2, def: 0.2, dur: 40 } }), K('Tiểu Vô Tương Công', 'chung', '🍃', { heal: 0.35 }),
      K('Mỹ Nữ Quyền Pháp', 'quyen', '🌸', { stun: 1.5 }), K('Cổ Mộ Tuyệt Học', 'dao', '⚰️', { aoe: 2, bonus: 0.45 })] },
  };
  const out = {};
  for (const [id, s] of Object.entries(SECTS)) {
    const ids = [];
    s.skills.forEach((k, i) => {
      const sid = `${id}_${tiers[i]}`, base = 1.2 + (i + 1) * 0.35;
      const sk = { id: sid, name: k.name, weapon: k.weapon, tier: tiers[i], sect: id, maxRank: 5 + Math.floor((i + 1) / 2), mpCost: 8 + i * 7, cooldown: 1.2 + i * 0.8, dmgMult: +(base * 1.1 + (k.bonus || 0)).toFixed(2), element: s.element, range: 3 + (i > 2 ? 1 : 0), icon: k.icon };
      for (const f of ['stun', 'aoe', 'poison', 'heal', 'buffFx']) if (k[f] !== undefined) sk[f] = k[f];
      if (k.weapon === 'chung') { sk.cooldown = 8 + i * 2; sk.element = null; }
      D.Skills[sid] = sk; ids.push(sid);
    });
    out[id] = { id, name: s.name, color: s.color, element: s.element, desc: s.desc, passive: s.passive, skills: ids };
  }
  D.Sects = out;
})();
