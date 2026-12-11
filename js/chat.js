(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const C = G.Chat = {};
  C.CHANNELS = [{ id: 'tonghop', label: 'Tổng Hợp' }, { id: 'mat', label: 'Mật' }, { id: 'ten', label: 'Tên' }, { id: 'banghoi', label: 'Bang hội' }, { id: 'monphai', label: 'Môn phái' }, { id: 'khac', label: 'Khác' }];
  const COLORS = { tonghop: '#e8e8e8', mat: '#ff8aff', ten: '#9ad0ff', banghoi: '#7be07b', monphai: '#ffcf5a', khac: '#9ad0ff' };
  const MAX = 200; let store = {}; let timer = 0; C.botNames = null; C.me = null; C.bots = []; C.mapId = null; C.pending = []; C.lastWhisper = null;
  C.reset = () => { store = {}; for (const c of C.CHANNELS) store[c.id] = []; C.pending = []; C.lastWhisper = null; };
  C.reset();
  C.get = id => store[id] || [];
  C.post = function (channel, sender, text, opts) {
    if (!store[channel]) channel = 'khac';
    const m = Object.assign({ channel, sender, text, color: COLORS[channel], system: false, t: Date.now() }, opts || {});
    const a = store[channel]; a.push(m); while (a.length > MAX) a.shift();
    G.Events.emit('chat', m);
    // tin nhắn nhắc đến tên bạn được chép sang tab Tên
    if (!(opts && opts.noMirror) && channel !== 'ten' && C.me && sender && sender !== C.me.name && text && text.toLowerCase().includes(C.me.name.toLowerCase())) C.post('ten', sender, text, { noMirror: true, mirrored: true });
    if (channel === 'mat' && C.me && opts && opts.to === C.me.name && sender && sender !== C.me.name) C.lastWhisper = sender;
    return m;
  };
  C.system = (text, color, opts) => C.post('tonghop', null, text, Object.assign({ system: true, color: color || '#ff4a3a' }, opts || {}));
  const SALE = ['Rao bán Huyền Tinh giá rẻ, ai cần ib!', 'Tìm party cày Lục Thủy Cốc lv 10-20', 'Ai đi Thương Lãng Thảo Nguyên đánh boss không?', 'Thu mua Kim Sang Dược số lượng lớn', 'Bán Thái Cực Kiếm, giá thương lượng', 'Có ai lên Lạc Hà Thành chợ không?', 'gấu mèo đông quá mn ơi', 'Đổi Kim Bính lấy Ngân lượng, ib nhé', 'Môn phái nào còn nhận đệ tử vậy?'];
  const GUILD = ['LÊN MẠC BẮC THẢO NGUYÊN CHỦ', 'Anh em tập hợp ở Lạc Hà Thành nhé!', 'Tối nay 8h đánh boss, ai rảnh nhớ vào', 'Bang mình còn chỗ cho người mới', 'Hôm nay công thành, mọi người nhớ mang thuốc'];
  const SCHOOL = ['Có ai cần luyện công cùng không', 'Sư huynh ơi chỉ em chiêu mới với', 'Môn phái mình vừa lên kỹ năng 40 rồi'];
  const names = () => C.botNames && C.botNames.length ? C.botNames : G.Guild.NAMES;
  // ---- ngữ cảnh: người chơi + bot trong bản đồ hiện tại ----
  C.bind = (me, bots, mapId) => { C.me = me; C.bots = bots || []; C.mapId = mapId || null; C.botNames = C.bots.map(b => b.name); };
  const later = (sec, fn) => C.pending.push({ t: sec, fn });
  const botByName = n => { n = (n || '').toLowerCase(); if (!n) return null; return C.bots.find(b => b.name.toLowerCase() === n) || (() => { const m = C.bots.filter(b => b.name.toLowerCase().startsWith(n)); return m.length === 1 ? m[0] : null; })(); };
  const sectName = p => p && p.sect && G.Data.Sects && G.Data.Sects[p.sect] ? G.Data.Sects[p.sect].name : null;
  const bossName = () => { const m = G.Data.Maps[C.mapId]; if (m && m.boss) return G.Data.Bosses[m.boss].name + ' ở ' + m.name; const b = Object.values(G.Data.Maps).find(x => x.boss); return b ? G.Data.Bosses[b.boss].name + ' ở ' + b.name : 'trùm thế giới'; };
  const hintFor = lv => { const g = G.Dialogue && G.Dialogue.guideFor ? G.Dialogue.guideFor(lv) : null; return g ? `Cấp ${lv} nên thử ${U.pick(g.maps)} (hợp cấp ${g.from}-${g.to}).` : 'Cứ đánh quái hợp cấp là được.'; };
  // luật trả lời theo từ khóa trong câu bạn nói; luật đầu tiên khớp thì dùng
  const RULES = [
    [/boss|trùm|hắc phong|lão yêu|kiếm chủ/, (b, me) => `Boss hả? ${bossName()}. Nhớ mang đủ thuốc, chết là phải đánh lại đó.`],
    [/đâu|nên đi|cày|lên cấp|level|cấp mấy|leo/, (b, me) => hintFor(me.level)],
    [/party|đội|nhóm|đi cùng|đi chung|rủ/, (b) => U.pick([`Ok, đi chung nhé! Mình Lv${b.level}.`, `Được luôn, mình đang rảnh nên đi chung. Lv${b.level} có sao không?`, 'Đội còn chỗ, vào đi bạn!'])],
    [/bán|mua|giá|chợ|trao đổi|thu/, () => U.pick(['Lên Chợ giao dịch xem giá nhé, cuối tuần hay lên giá.', 'Huyền Tinh dạo này giá ổn, bán ở chợ lời hơn bán cho Chưởng Quầy.', 'Mình cũng đang tìm mua, ib giá đi.'])],
    [/bang|tuyển|gia nhập/, () => U.pick(['Gặp bảng Bang hội (phím G) để gia nhập, vào bang có thưởng đó.', 'Bang mình đang tuyển, vào bang nhận lương ngày nữa.'])],
    [/giúp|help|hướng dẫn|làm sao|làm thế nào|cách/, (b, me) => `Cứ hỏi đi. ${hintFor(me.level)}`],
    [/cảm ơn|thanks|thank|tks|cám ơn/, () => U.pick(['Không có gì đâu!', 'Giang hồ giúp nhau mà.', 'Hì, có gì cứ hỏi nhé.'])],
    [/chào|hello|\bhi\b|alo|xin chào|hey/, (b, me) => U.pick([`Chào ${me.name}!`, `Chào đại hiệp, hôm nay đi đâu đây?`, 'Chào bạn, mình đây!'])],
  ];
  const FALLBACK = ['Ừ, mình cũng nghĩ vậy.', 'Hehe, đang cày quái, lát nói chuyện nhé.', 'Bạn đang ở cấp mấy rồi?', 'Haha được đó.', 'Ai đi boss không?'];
  C.replyText = function (bot, text, me, flavor) {
    const t = (text || '').toLowerCase();
    for (const [re, fn] of RULES) if (re.test(t)) return fn(bot, me);
    if (flavor === 'monphai') return U.pick([`Phái ${sectName(me)} cố lên nhé!`, `Sư huynh ${sectName(me)} ơi, luyện công chăm vào.`]);
    if (flavor === 'banghoi') return U.pick([`Bang ${me.guild} muôn năm!`, 'Anh em cùng cố gắng nhé.', 'Tối nay có ai đánh boss không?']);
    return U.pick(FALLBACK);
  };
  const sys = t => C.system(t, '#ffd24a', { notice: true }); // hiện ngay ở tab đang mở
  function whisper(me, target, text) {
    const bot = botByName(target);
    if (!bot) { sys(`Không tìm thấy hiệp khách «${target}» trong bản đồ này.`); return { ok: false, reason: 'notfound' }; }
    if (!text) { sys('Hãy gõ nội dung: /w tên nội dung'); return { ok: false, reason: 'empty' }; }
    C.post('mat', me.name, text, { to: bot.name });
    later(1 + U.rand() * 2, () => C.post('mat', bot.name, C.replyText(bot, text, me), { to: me.name }));
    return { ok: true, kind: 'whisper' };
  }
  const HELP = ['Lệnh chat: /w tên nội dung — nhắn riêng; /r nội dung — trả lời người vừa nhắn;', '@tên nội dung — nhắc tên người trong bản đồ; /moi tên — mời vào tổ đội; /roi — rời tổ đội; /help — xem lại bảng này.', 'Kênh Bang hội cần gia nhập bang (phím G); kênh Môn phái cần gia nhập môn phái.'];
  function party(me, what, arg) {
    const Pt = G.Party; if (!Pt) return { ok: false, reason: 'noparty' };
    if (what === 'leave') { if (Pt.size(me) < 2) { sys('Bạn chưa có tổ đội.'); return { ok: false, reason: 'none' }; } Pt.leave(me); return { ok: true, kind: 'party' }; }
    if (!arg) { sys('Cú pháp: /moi tên — mời người trong bản đồ vào tổ đội.'); return { ok: false, reason: 'syntax' }; }
    const r = Pt.invite(me, arg); if (!r.ok) { sys(Pt.WHY[r.reason] || 'Không mời được.'); return { ok: false, reason: r.reason }; } return { ok: true, kind: 'party' };
  }
  C.send = function (me, channel, raw) {
    const text = String(raw == null ? '' : raw).trim().slice(0, 120); if (!text || !me) return { ok: false, reason: 'empty' };
    if (C.live) { const r = C.live(me, channel, text); if (r) return r; } // online: tin đi qua máy chủ
    let m;
    if ((m = /^\/(w|t|whisper)\s+(\S+)\s*(.*)$/i.exec(text))) return whisper(me, m[2], m[3].trim());
    if (/^\/(w|t|whisper)\b/i.test(text)) { sys('Cú pháp: /w tên nội dung'); return { ok: false, reason: 'syntax' }; }
    if ((m = /^\/r(?:\s+(.*))?$/i.exec(text))) { if (!C.lastWhisper) { sys('Chưa có ai nhắn riêng cho bạn.'); return { ok: false, reason: 'nobody' }; } return whisper(me, C.lastWhisper, (m[1] || '').trim()); }
    if ((m = /^\/(moi|invite)\b\s*(\S*)/i.exec(text))) return party(me, 'invite', m[2]);
    if (/^\/(roi|leave)\b/i.test(text)) return party(me, 'leave');
    if (/^\/help\b/i.test(text)) { HELP.forEach(sys); return { ok: true, kind: 'help' }; }
    if (text[0] === '/') { sys('Lệnh không đúng. Gõ /help để xem các lệnh.'); return { ok: false, reason: 'unknown' }; }
    if (channel === 'mat') { // tab Mật: "tên nội dung"
      const sp = /^(\S+)\s+(.+)$/.exec(text); if (!sp || !botByName(sp[1])) { sys(sp ? `Không tìm thấy hiệp khách «${sp[1]}» trong bản đồ này.` : 'Tab Mật: gõ "tên nội dung" hoặc /w tên nội dung.'); return { ok: false, reason: 'notfound' }; }
      return whisper(me, sp[1], sp[2]);
    }
    if (channel === 'banghoi') {
      if (!me.guild) { sys('Bạn chưa gia nhập bang hội. Mở Bang hội (phím G) để gia nhập.'); return { ok: false, reason: 'noguild' }; }
      C.post('banghoi', me.name, text);
      const mem = C.bots.filter(b => b.guild === me.guild); const n = Math.min(mem.length, 1 + (U.chance(0.4) ? 1 : 0));
      for (let i = 0; i < n; i++) { const b = mem[U.randInt(0, mem.length - 1)]; later(1 + U.rand() * 3 + i, () => C.post('banghoi', b.name, C.replyText(b, text, me, 'banghoi'))); }
      return { ok: true, kind: 'guild' };
    }
    if (channel === 'monphai') {
      if (!sectName(me)) { sys('Bạn chưa gia nhập môn phái. Gặp Chưởng Môn ở Lạc Hà Thành (từ cấp 10).'); return { ok: false, reason: 'nosect' }; }
      C.post('monphai', me.name, text);
      if (C.bots.length) { const b = U.pick(C.bots); later(1.5 + U.rand() * 2, () => C.post('monphai', b.name, C.replyText(b, text, me, 'monphai'))); }
      return { ok: true, kind: 'sect' };
    }
    if (channel === 'khac') { C.post('khac', me.name, text); return { ok: true, kind: 'other' }; }
    // tonghop / ten: có thể @tên; không thì một người ngẫu nhiên trả lời (50%)
    const at = /@(\S+)/.exec(text), target = at ? botByName(at[1]) : null;
    C.post(channel === 'ten' ? 'ten' : 'tonghop', me.name, text, { noMirror: true }); if (channel === 'ten') C.post('tonghop', me.name, text, { noMirror: true });
    const who = target || (C.bots.length && U.chance(0.5) ? U.pick(C.bots) : null);
    if (who) later(1.2 + U.rand() * 2, () => { const r = (target ? `${me.name}, ` : '') + C.replyText(who, text, me); C.post('tonghop', who.name, r); if (target) C.post('ten', who.name, r, { noMirror: true }); });
    return { ok: true, kind: 'public' };
  };
  C.tick = function (dt) {
    if (C.live) return; // online: không giả lập người nói chuyện
    for (const q of C.pending) q.t -= dt;
    const due = C.pending.filter(q => q.t <= 0); if (due.length) { C.pending = C.pending.filter(q => q.t > 0); for (const q of due) q.fn(); }
    timer -= dt; if (timer > 0) return; timer = 2 + U.rand() * 3;
    const me = C.me, who = U.pick(names()), r = U.rand();
    const guildBots = me && me.guild ? C.bots.filter(b => b.guild === me.guild) : [], sn = sectName(me);
    if (r < 0.50) C.post('tonghop', who, U.pick(SALE));
    else if (r < 0.70) { if (guildBots.length) C.post('banghoi', U.pick(guildBots).name, U.pick(GUILD)); else C.post('tonghop', who, U.pick(SALE)); }
    else if (r < 0.80) { if (sn) C.post('monphai', who, U.pick(SCHOOL).replace('Môn phái mình', 'Phái ' + sn)); else C.post('tonghop', who, U.pick(SALE)); }
    else if (r < 0.86) C.system(`${who} đã kích hoạt Thẻ Thăng Cấp.`, '#ff4a3a');
    else if (r < 0.93) { if (me) C.post('tonghop', who, `${me.name} ơi, ${U.pick(['đi cày chung không?', 'có đi boss không bạn?', 'bạn mạnh quá, cho mình học hỏi với!'])}`); else C.post('tonghop', who, U.pick(SALE)); }
    else { C.post('mat', who, 'Bạn ơi, cho mình hỏi chút được không?', me ? { to: me.name } : {}); }
  };
})();
