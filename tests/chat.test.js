const { test, assert } = require('./harness');
const { loadGame } = require('./load');
const G = loadGame();
const C = G.Chat;
test('six channels with labels', () => { assert.deepEqual(C.CHANNELS.map(c => c.id), ['tonghop', 'mat', 'ten', 'banghoi', 'monphai', 'khac']); assert.equal(C.CHANNELS[0].label, 'Tổng Hợp'); });
test('cap 200 messages, oldest dropped', () => {
  C.reset(); for (let i = 1; i <= 250; i++) C.post('tonghop', 'X', 'm' + i);
  const m = C.get('tonghop'); assert.equal(m.length, 200); assert.equal(m[0].text, 'm51'); assert.equal(m[199].text, 'm250');
});
test('guild channel is separate from general', () => {
  C.reset(); C.post('banghoi', 'A', 'hello bang'); assert.equal(C.get('banghoi').length, 1); assert.equal(C.get('tonghop').length, 0);
});
test('system messages land in tonghop and flagged', () => { C.reset(); C.system('Thông báo'); const m = C.get('tonghop')[0]; assert.equal(m.system, true); });
test('unknown channel falls back to khac without throwing', () => { C.reset(); C.post('zzz', 'A', 'x'); assert.equal(C.get('khac').length, 1); });
test('chat event fires per post', () => { let n = 0; const f = () => n++; G.Events.on('chat', f); C.post('tonghop', 'A', 'x'); G.Events.off('chat', f); assert.equal(n, 1); });
test('tick produces bot chatter and never throws', () => {
  C.reset(); G.Guild.spawnBots(22, 'duongchau'); for (let i = 0; i < 200; i++) C.tick(3);
  assert.ok(C.get('tonghop').length >= 1); assert.ok(C.get('tonghop').length <= 200);
});

// ---- chat thật: lệnh, kênh, bot trả lời theo ngữ cảnh ----
const E = G.Entities;
const arena = (o = {}) => {
  G.Map.load('huongthuy'); C.reset(); C.pending = []; C.lastWhisper = null;
  const me = new E.Player({ name: 'HiepKhach', level: o.level || 12 }); if (o.guild) { me.guild = o.guild; me.rank = 'Bang Chúng'; } if (o.sect) me.sect = o.sect;
  const bots = G.Guild.spawnBots(22, 'huongthuy'); bots[0].name = 'TieuPham'; bots[0].guild = 'Thiên Địa Hội'; bots[1].name = 'LaoMap'; bots[1].guild = 'Thiên Địa Hội';
  C.bind(me, bots, 'huongthuy'); return { me, bots };
};
const run = (sec = 6) => { for (let i = 0; i < sec * 4; i++) C.tick(0.25); };
test('chat: /w sends a private message, the named bot answers a moment later in the whisper tab', () => {
  const { me } = arena(); C.send(me, 'tonghop', '/w TieuPham chào bạn');
  const mine = C.get('mat'); assert.equal(mine.length, 1); assert.equal(mine[0].sender, me.name); assert.equal(mine[0].to, 'TieuPham'); assert.equal(C.get('tonghop').filter(m => !m.system).length, 0, 'whisper is not public');
  run(); const rep = C.get('mat').filter(m => m.sender === 'TieuPham'); assert.ok(rep.length >= 1, 'a reply'); assert.ok(rep[0].text.length > 3);
});
test('chat: typing "name text" in the whisper tab works too, and names match case-insensitively', () => {
  const { me } = arena(); C.send(me, 'mat', 'tieupham giúp mình với'); assert.equal(C.get('mat')[0].to, 'TieuPham'); run(); assert.ok(C.get('mat').some(m => m.sender === 'TieuPham'));
});
test('chat: whispering someone who is not around says so instead of vanishing', () => {
  const { me } = arena(); C.send(me, 'tonghop', '/w KhongCoAi alo'); assert.equal(C.get('mat').length, 0);
  const sys = C.get('tonghop').filter(m => m.system); assert.ok(sys.some(m => /KhongCoAi/.test(m.text) && /Không tìm thấy/.test(m.text)));
});
test('chat: /r answers the last person who whispered you; with nobody it explains', () => {
  const { me } = arena(); C.send(me, 'tonghop', '/r hi'); assert.ok(C.get('tonghop').some(m => m.system && /nhắn riêng/.test(m.text)));
  C.pending = []; C.get('tonghop').length = 0;
  C.post('mat', 'LaoMap', 'Bạn ơi cho mình hỏi chút', { to: me.name }); assert.equal(C.lastWhisper, 'LaoMap');
  C.send(me, 'tonghop', '/r được chứ'); assert.equal(C.get('mat').slice(-1)[0].to, 'LaoMap'); run(); assert.ok(C.get('mat').filter(m => m.sender === 'LaoMap').length >= 2, 'LaoMap answered');
});
test('chat: guild channel needs a guild; members of that guild answer', () => {
  const a = arena(); C.send(a.me, 'banghoi', 'có ai không'); assert.equal(C.get('banghoi').length, 0); assert.ok(C.get('tonghop').some(m => m.system && /bang hội/.test(m.text)));
  const b = arena({ guild: 'Thiên Địa Hội' }); C.send(b.me, 'banghoi', 'chào cả bang'); assert.equal(C.get('banghoi')[0].sender, b.me.name); run();
  const rep = C.get('banghoi').filter(m => m.sender !== b.me.name); assert.ok(rep.length >= 1); assert.ok(rep.every(m => b.bots.find(x => x.name === m.sender).guild === 'Thiên Địa Hội'));
});
test('chat: sect channel needs a sect; the answer talks about the sect', () => {
  const a = arena(); C.send(a.me, 'monphai', 'sư huynh'); assert.equal(C.get('monphai').length, 0); assert.ok(C.get('tonghop').some(m => m.system && /môn phái/.test(m.text)));
  const id = Object.keys(G.Data.Sects)[0], b = arena({ sect: id }); C.send(b.me, 'monphai', 'chào sư huynh'); assert.equal(C.get('monphai').length, 1); run(); assert.ok(C.get('monphai').length >= 2);
});
test('chat: @mention in public chat gets an answer that also lands in the name tab; messages naming you are mirrored there', () => {
  const { me } = arena(); C.send(me, 'tonghop', '@TieuPham ê'); run(); assert.ok(C.get('tonghop').some(m => m.sender === 'TieuPham'));
  assert.ok(C.get('ten').some(m => m.sender === 'TieuPham'), 'reply in the name tab');
  C.reset(); C.post('tonghop', 'LaoMap', `${me.name} ơi đi boss không`); assert.equal(C.get('ten').length, 1); assert.equal(C.get('tonghop').length, 1);
});
test('chat: replies depend on what you said (boss, where to level, party, trade, greeting)', () => {
  const ask = (text, level = 12) => { const { me } = arena({ level }); C.send(me, 'mat', 'TieuPham ' + text); run(); return C.get('mat').filter(m => m.sender === 'TieuPham').map(m => m.text).join(' '); };
  assert.ok(/boss|trùm/i.test(ask('boss ở đâu vậy')), 'boss');
  const g = G.Dialogue.guideFor(45), hint = ask('nên đi cày ở đâu', 45); assert.ok(g.maps.some(n => hint.includes(n)), 'level hint names a map for the asker level: ' + hint);
  assert.ok(/party|đội|đi cùng|đi chung/i.test(ask('lập party đi')), 'party');
  assert.ok(/chợ|giá|mua|bán/i.test(ask('bán huyền tinh giá bao nhiêu')), 'trade');
  assert.ok(/chào/i.test(ask('chào')), 'greeting');
});
test('chat: ambient bot chatter respects who you are (no guild talk without a guild, no sect talk without a sect)', () => {
  const a = arena(); for (let i = 0; i < 400; i++) C.tick(3); assert.equal(C.get('banghoi').length, 0); assert.equal(C.get('monphai').length, 0); assert.ok(C.get('tonghop').length > 3);
  const id = Object.keys(G.Data.Sects)[0], b = arena({ guild: 'Thiên Địa Hội', sect: id }); for (let i = 0; i < 400; i++) C.tick(3);
  assert.ok(C.get('banghoi').length > 0 && C.get('banghoi').every(m => b.bots.find(x => x.name === m.sender) && b.bots.find(x => x.name === m.sender).guild === 'Thiên Địa Hội'));
  assert.ok(C.get('monphai').length > 0 && C.get('monphai').some(m => m.text.includes(G.Data.Sects[id].name)));
});
test('chat: /help lists the commands', () => { const { me } = arena(); C.send(me, 'tonghop', '/help'); const t = C.get('tonghop').filter(m => m.system).map(m => m.text).join(' '); assert.ok(/\/w/.test(t) && /\/r/.test(t)); });
test('chat: empty text, huge text and odd characters never throw', () => { const { me } = arena(); for (const t of ['', '   ', '/', '/w', '/w x', '/zzz', 'x'.repeat(500), '<img src=x onerror=1>', '😀'.repeat(60)]) for (const ch of ['tonghop', 'mat', 'ten', 'banghoi', 'monphai', 'khac']) C.send(me, ch, t); run(2); });
