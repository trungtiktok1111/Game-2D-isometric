(function () {
  const G = globalThis.Game;
  const D = G.Dialogue = {};
  const say = (t, c) => { if (G.Chat && G.Chat.system) G.Chat.system(t, c); };
  const END = { label: 'Kết thúc đối thoại' };
  const MILES = {
    10: { luong: 1000, items: [['hp_potion', 10]] }, 20: { luong: 3000, items: [['mp_potion', 20], ['hp_potion', 20]] },
    30: { luong: 6000, items: [['ruong_dong_sat', 1]] }, 40: { luong: 10000, items: [['huyen_tinh', 10]] },
    50: { luong: 20000, items: [['ruong_hong_anh', 1]] }, 60: { luong: 40000, items: [['hp_potion', 30], ['ngua_xich_tho', 1]] },
    80: { luong: 80000, kimBinh: 20, items: [['ruong_hong_anh', 2]] }, 89: { luong: 150000, kimBinh: 50, items: [['ngua_bach_long', 1]] }, 99: { luong: 400000, kimBinh: 100, items: [['ruong_hong_anh', 5], ['huyen_tinh', 30]] },
  };
  D.MILESTONES = MILES;
  const TREES = {
    chuong_quay: { start: 'n0', nodes: { n0: { text: 'Khách quan muốn mua gì? Tiểu điếm hàng đủ cả!', options: [{ label: 'Xem cửa hàng', action: 'openShop' }, END] } } },
    ruong_chua_do: { start: 'n0', nodes: { n0: { text: 'Đồ gửi ở đây an toàn lắm. Chỉ lấy ra được tại các điểm Rương Chứa Đồ ở thôn, thành trì và môn phái thôi nhé.', options: [{ label: 'Mở rương chứa đồ', action: 'openChest' }, END] } } },
    thuong_nhan: { start: 'n0', nodes: { n0: { text: 'Chợ giao dịch mở cửa, mua bán tự do giữa hiệp khách.', options: [{ label: 'Mở chợ giao dịch', action: 'openMarket' }, { label: 'Đến Lục Thủy Cốc', action: 'travel:huongthuy' }, END] } } },
    quan_phoban: { start: 'n0', nodes: { n0: { text: 'U Minh Quật đầy yêu quái: 3 đợt quái rồi tới trùm, giới hạn 10 phút. Mỗi ngày được vào 3 lượt, cần đạt cấp 20. Phần thưởng: EXP, Ngân Lượng, Rương Hồng Ảnh, Huyền Tinh, Ngọc và có thể cả Trứng Thú Cưng. Ngươi đã sẵn sàng?', options: [{ label: 'Vào U Minh Quật', action: 'enterDungeon' }, END] } } },
    tho_ren: { start: 'n0', nodes: { n0: { text: 'Lò rèn của ta nổi tiếng khắp Lạc Hà Thành. Cường hóa trang bị, khảm ngọc, ghép ngọc — việc gì cũng làm được. Chỉ cần đủ Huyền Tinh và Ngân Lượng!', options: [{ label: 'Vào lò rèn', action: 'openForge' }, { label: 'Sửa trang bị (độ bền)', action: 'repairAll' }, END] } } },
    su_gia: { start: 'n0', nodes: { n0: { text: 'Chiến trường Tống - Kim đã mở. Ngươi có dám ra trận?', options: [{ label: 'Tham gia chiến trường', action: 'startSiege' }, END] } } },
    chuong_mon: { start: 'n0', nodes: { n0: { text: 'Mỗi môn phái một con đường. Chọn một phái để học tuyệt kỹ riêng (từ cấp 10). Đổi phái sau này tốn Ngân Lượng và mất kỹ năng cũ.', options: Object.keys(G.Data.Sects).map(id => ({ label: `${G.Data.Sects[id].name}: ${G.Data.Sects[id].desc}`, action: 'sect:' + id })).concat([END]) } } },
    le_quan: { start: 'n0', nodes: {
      n0: { text: 'Hiệp lộ tiến bộ, đạt đỉnh cao có thưởng! Lúc này không xông pha thì còn chờ đến bao giờ!', options: [10, 20, 30, 40, 50].map(l => ({ label: `Nhận phần thưởng đạt Lv${l}`, action: 'claim:' + l })).concat([{ label: 'Xem mốc cao hơn', next: 'n1' }, END]) },
      n1: { text: 'Các mốc cao dành cho đại hiệp thực thụ.', options: [60, 80, 89, 99].map(l => ({ label: `Nhận phần thưởng đạt Lv${l}`, action: 'claim:' + l })).concat([{ label: 'Trở về', next: 'n0' }, END]) },
    } },
  };
  const node = (npc, id, t) => ({ npc, id, text: t.text, options: t.options });
  let lastResult = null;
  // Quan Sư: danh sách nhiệm vụ thay đổi theo người chơi nên dựng nút hội thoại lúc mở.
  function questOption(p, id) {
    const Qs = G.Quests, st = Qs.status(p, id), q = G.Data.Quests[id], tag = q.daily ? '[Ngày] ' : '';
    if (st === 'ready') return { label: `${tag}Trả nhiệm vụ: ${q.name}`, action: 'q:turnin:' + id };
    if (st === 'active') return { label: `${tag}(Đang làm) ${q.name} — ${Qs.progress(p, id).filter(o => !o.done).map(o => `${o.label} ${o.cur}/${o.need}`).join('; ')}`, action: 'q:info:' + id };
    if (st === 'done') return { label: `${tag}${q.name} (hôm nay đã xong)`, action: 'q:info:' + id };
    return { label: `${tag}Nhận: ${q.name}${p.level < q.minLevel ? ` (cần Lv${q.minLevel})` : ''}`, action: 'q:accept:' + id };
  }
  // thực hiện hành động nhiệm vụ q:accept|turnin|info:id, trả nút kết quả (quay về nút `back`)
  function questAct(npcId, player, act, back) {
    const m = /^q:(accept|turnin|info):(\w+)$/.exec(act || ''); if (!m) return null;
    const Qs = G.Quests, q = G.Data.Quests[m[2]]; let msg;
    if (m[1] === 'info') msg = q.desc;
    else { const r = m[1] === 'accept' ? Qs.accept(player, m[2]) : Qs.turnIn(player, m[2]); msg = r.ok ? (m[1] === 'accept' ? `Ngươi đã nhận nhiệm vụ "${q.name}". ${q.desc}` : `Hoàn thành "${q.name}"! Nhận ${q.reward.exp} EXP và ${q.reward.luong} Ngân Lượng.`) : QMSG[r.reason] || 'Không làm được việc này.'; }
    lastResult = { npc: npcId, id: '_result', text: msg, options: [{ label: 'Trở về', next: back }, END], back }; return lastResult;
  }
  function questNode(p) {
    const Qs = G.Quests, ids = Qs.offered(p, 'quan_su'), options = [];
    for (const id of ids) options.push(questOption(p, id));
    const Pt = G.Party;
    if (Pt) for (const x of Pt.questList(p)) {
      const q = G.Data.PartyQuests[x.id], pr = Pt.questProgress(p);
      if (x.status === 'ready') options.push({ label: `[Tổ Đội] Trả nhiệm vụ: ${q.name}`, action: 'pq:turnin:' + x.id });
      else if (x.status === 'active') options.push({ label: `[Tổ Đội] (Đang làm) ${q.name} — ${pr.text}`, action: 'pq:info:' + x.id });
      else options.push({ label: `[Tổ Đội] Nhận: ${q.name}${p.level < q.minLevel ? ` (cần Lv${q.minLevel})` : ''}`, action: 'pq:accept:' + x.id });
    }
    options.push(END);
    return { npc: 'quan_su', id: '_quest', text: ids.length || (Pt && Pt.questList(p).length) ? 'Giang hồ nhiều việc cần người. Đại hiệp muốn nhận hay trả nhiệm vụ nào?' : 'Hiện chưa có nhiệm vụ mới. Hãy tu luyện thêm rồi quay lại.', options };
  }
  const QMSG = { level: 'Cấp của ngươi chưa đủ cho nhiệm vụ này.', sect: 'Cần gia nhập môn phái trước.', active: 'Ngươi đang làm nhiệm vụ này rồi.', doneToday: 'Hôm nay ngươi đã làm xong nhiệm vụ này, mai quay lại.', done: 'Ngươi đã hoàn thành nhiệm vụ này.', locked: 'Hãy hoàn thành nhiệm vụ trước đã.', bagFull: 'Hành trang đã đầy, hãy dọn bớt rồi quay lại.', notReady: 'Ngươi chưa hoàn thành đủ yêu cầu.', notActive: 'Ngươi chưa nhận nhiệm vụ này.', unknown: 'Không có nhiệm vụ này.' };
  const PQMSG = { size: 'Nhiệm vụ này cần có đồng đội: hãy lập tổ đội (nhấp tên người trong chat để mời, hoặc gõ /moi tên) rồi quay lại.', level: 'Cấp của ngươi chưa đủ cho nhiệm vụ tổ đội này.', active: 'Ngươi đang làm một nhiệm vụ tổ đội rồi, hãy hoàn thành trước.', doneToday: 'Hôm nay cả đội đã làm xong nhiệm vụ này, mai quay lại.', none: 'Ngươi chưa nhận nhiệm vụ tổ đội nào.', notReady: 'Cả đội chưa hoàn thành nhiệm vụ.', bagFull: 'Hành trang đã đầy, hãy dọn bớt rồi quay lại.' };
  // Chưởng Môn ngay trong sơn môn của phái mình: nhiệm vụ ngày, truyền công, bảo khố (không còn đổi phái ở đây cho khỏi bấm nhầm)
  const BLESS = { perLevel: 800, dur: 1800, atk: 0.12, def: 0.12 }, STORE = [['hp_potion', 20], ['mp_potion', 20]], STORE_RATE = 0.7;
  const hallSect = p => { const m = G.Map.current; return p && m && m.place === 'sect' && m.sectId && p.sect === m.sectId ? m.sectId : null; };
  const hallPrice = (id, n) => Math.floor(G.Data.Items[id].price * STORE_RATE) * n;
  function hallNode(p) {
    const sd = G.Data.Sects[p.sect], learned = sd.skills.filter(k => p.learnedSkills && p.learnedSkills[k]).length;
    const nextSk = sd.skills.map(k => G.Data.Skills[k]).find(k => !(p.learnedSkills && p.learnedSkills[k.id]));
    const hint = nextSk ? (p.level >= nextSk.tier ? ` Tuyệt kỹ "${nextSk.name}" ngươi đã đủ sức học, mở bảng Kỹ Năng (K).` : ` Tuyệt kỹ kế tiếp "${nextSk.name}" cần đạt cấp ${nextSk.tier}.`) : ' Ngươi đã thông hết võ học bản môn.';
    const options = [questOption(p, 'd_3')];
    options.push({ label: `Truyền công: Sư Môn Chân Khí (+${Math.round(BLESS.atk * 100)}% công/thủ ${BLESS.dur / 60} phút) — ${BLESS.perLevel * p.level} Ng.lượng`, action: 'hall:bless' });
    for (const [id, n] of STORE) options.push({ label: `Sư Môn Bảo Khố: ${G.Data.Items[id].name} x${n} — ${hallPrice(id, n)} Ng.lượng (giá môn phái)`, action: `hall:buy:${id}:${n}` });
    options.push(END);
    return { npc: 'chuong_mon', id: '_hall', text: `Đệ tử ${sd.name} về sơn môn rồi sao? Ngươi đã lĩnh hội ${learned}/${sd.skills.length} tuyệt kỹ.${hint}`, options };
  }
  function hallAct(p, act) {
    const G_ = G.Economy; let msg;
    if (act === 'hall:bless') {
      const cost = BLESS.perLevel * p.level;
      if (!G_.spend(p, 'luong', cost)) msg = `Ngân lượng của ngươi chưa đủ (cần ${cost}) để ta truyền công.`;
      else { p.buffs = p.buffs.filter(b => b.id !== 'sect_blessing'); p.buffs.push({ id: 'sect_blessing', icon: '🌟', name: 'Sư Môn Chân Khí', remaining: BLESS.dur, atk: BLESS.atk, def: BLESS.def }); msg = `Chân khí bản môn rót vào kinh mạch ngươi: công thủ tăng trong ${BLESS.dur / 60} phút.`; }
    } else {
      const m = /^hall:buy:(\w+):(\d+)$/.exec(act), id = m && m[1], n = m && +m[2];
      if (!m || !STORE.some(s => s[0] === id && s[1] === n)) return null;
      const cost = hallPrice(id, n), name = G.Data.Items[id].name;
      if (!G_.spend(p, 'luong', cost)) msg = `Ngân lượng của ngươi chưa đủ (cần ${cost}).`;
      else if (!G.Inventory.add(p, id, n)) { G_.earn(p, 'luong', cost); msg = 'Hành trang đã đầy, hãy dọn bớt rồi quay lại.'; }
      else msg = `Ngươi nhận ${name} x${n} từ bảo khố bản môn, giá ${cost} Ng.lượng.`;
    }
    lastResult = { npc: 'chuong_mon', id: '_result', text: msg, options: [{ label: 'Trở về', next: '_hall' }, END], back: '_hall' }; return lastResult;
  }
  D.open = function (npcId, player) { if (npcId === 'chuong_mon' && hallSect(player)) return hallNode(player); if (npcId === 'quan_su') return player ? questNode(player) : null; const t = TREES[npcId]; if (!t) return null; return node(npcId, t.start, t.nodes[t.start]); };
  D.choose = function (npcId, nodeId, idx, player) {
    if (npcId === 'chuong_mon' && hallSect(player)) {
      const cur = nodeId === '_result' ? lastResult : hallNode(player), o = cur && cur.options[idx]; if (!o) return null;
      if (o.next === '_hall') return hallNode(player);
      return o.action && o.action.startsWith('q:') ? questAct(npcId, player, o.action, '_hall') : o.action ? hallAct(player, o.action) : null;
    }
    if (npcId === 'quan_su') {
      const cur = nodeId === '_result' ? lastResult : questNode(player), o = cur && cur.options[idx]; if (!o) return null;
      if (o.next === '_quest') return questNode(player);
      const pm = o.action && /^pq:(accept|turnin|info):(\w+)$/.exec(o.action);
      if (pm) {
        const Pt = G.Party, pq = G.Data.PartyQuests[pm[2]]; let msg;
        if (pm[1] === 'info') msg = pq.desc;
        else { const r = pm[1] === 'accept' ? Pt.questAccept(player, pm[2]) : Pt.questTurnIn(player); msg = r.ok ? (pm[1] === 'accept' ? `Ngươi đã nhận nhiệm vụ tổ đội "${pq.name}". ${pq.desc}` : `Hoàn thành "${pq.name}"! Nhận ${r.reward.exp} EXP và ${r.reward.luong} Ngân Lượng, thưởng thêm theo số người trong tổ đội.`) : PQMSG[r.reason] || 'Không làm được việc này.'; }
        lastResult = { npc: npcId, id: '_result', text: msg, options: [{ label: 'Trở về', next: '_quest' }, END], back: '_quest' }; return lastResult;
      }
      return questAct(npcId, player, o.action, '_quest');
    }
    const tree = TREES[npcId]; if (!tree) return null;
    const cur = nodeId === '_result' ? lastResult : tree.nodes[nodeId]; if (!cur) return null;
    const o = cur.options[idx]; if (!o) return null;
    if (o.action) {
      const m = /^claim:(\d+)$/.exec(o.action);
      if (m) {
        const r = D.claimMilestone(player, +m[1]);
        const msg = r.ok ? `Chúc mừng! Ngươi nhận được phần thưởng mốc Lv${m[1]}.` : { level: 'Cấp độ của ngươi chưa đủ.', claimed: 'Ngươi đã nhận phần thưởng này rồi.', bagFull: 'Hành trang đã đầy, hãy dọn bớt rồi quay lại.' }[r.reason] || 'Không thể nhận.';
        const back = nodeId === '_result' ? lastResult.back : nodeId;
        lastResult = { npc: npcId, id: '_result', text: msg, options: [{ label: 'Trở về', next: back }, END], back };
        return lastResult;
      }
      const sm = /^sect:(\w+)$/.exec(o.action);
      if (sm) {
        const r = G.Sects.join(player, sm[1]), nm = G.Data.Sects[sm[1]].name;
        const msg = r.ok ? `Từ nay ngươi là đệ tử ${nm}! Mở bảng Kỹ Năng (K), tab Môn Phái để học tuyệt kỹ.` : { level: `Cấp của ngươi chưa đủ, cần đạt cấp ${G.Sects.MINLV} mới được nhập môn.`, already: `Ngươi đã là đệ tử ${nm} rồi.`, money: `Đổi môn phái cần ${G.Sects.CHANGE_COST} Ngân Lượng, ngươi chưa đủ.`, unknown: 'Môn phái này không tồn tại.' }[r.reason];
        const back = nodeId === '_result' ? lastResult.back : nodeId;
        lastResult = { npc: npcId, id: '_result', text: msg, options: [{ label: 'Trở về', next: back }, END], back }; return lastResult;
      }
      G.Events.emit('dialogueAction', { action: o.action, npc: npcId });
      return null;
    }
    if (o.next) return node(npcId, o.next, tree.nodes[o.next]);
    return null;
  };
  D.claimMilestone = function (p, level) {
    const m = MILES[level]; if (!m) return { ok: false, reason: 'unknown' };
    if (p.level < level) return { ok: false, reason: 'level' };
    if (p.milestonesClaimed.includes(level)) return { ok: false, reason: 'claimed' };
    const snap = JSON.stringify(p.inventory);
    for (const [id, q] of m.items) if (!G.Inventory.add(p, id, q)) { p.inventory = JSON.parse(snap); say('Túi đầy, chưa thể nhận thưởng mốc Lv' + level + '.', '#ffd24a'); return { ok: false, reason: 'bagFull' }; }
    G.Economy.earn(p, 'luong', m.luong); if (m.kimBinh) G.Economy.earn(p, 'kimBinh', m.kimBinh);
    p.milestonesClaimed.push(level); say(`Bạn nhận được phần thưởng mốc Lv${level}.`, '#ffd24a');
    return { ok: true, reward: m };
  };
  D.guideFor = function (level) {
    const g = G.Data.LevelGuide; return g.find(x => level >= x.from && level < x.to) || (level < g[0].from ? g[0] : g[g.length - 1]);
  };
})();
