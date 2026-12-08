(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const C = G.Chat = {};
  C.CHANNELS = [{ id: 'tonghop', label: 'Tổng Hợp' }, { id: 'mat', label: 'Mật' }, { id: 'ten', label: 'Tên' }, { id: 'banghoi', label: 'Bang hội' }, { id: 'monphai', label: 'Môn phái' }, { id: 'khac', label: 'Khác' }];
  const COLORS = { tonghop: '#e8e8e8', mat: '#ff8aff', ten: '#9ad0ff', banghoi: '#7be07b', monphai: '#ffcf5a', khac: '#9ad0ff' };
  const MAX = 200; let store = {}; let timer = 0; C.botNames = null;
  C.reset = () => { store = {}; for (const c of C.CHANNELS) store[c.id] = []; };
  C.reset();
  C.get = id => store[id] || [];
  C.post = function (channel, sender, text, opts) {
    if (!store[channel]) channel = 'khac';
    const m = Object.assign({ channel, sender, text, color: COLORS[channel], system: false, t: Date.now() }, opts || {});
    const a = store[channel]; a.push(m); while (a.length > MAX) a.shift();
    G.Events.emit('chat', m); return m;
  };
  C.system = (text, color) => C.post('tonghop', null, text, { system: true, color: color || '#ff4a3a' });
  const SALE = ['Rao bán Huyền Tinh giá rẻ, ai cần ib!', 'Tìm party cày Hương Thủy Động lv 10-20', 'Ai đi Mạc Bắc Thảo Nguyên đánh boss không?', 'Thu mua Kim Sang Dược số lượng lớn', 'Bán Thái Cực Kiếm, giá thương lượng', 'Có ai lên Dương Châu chợ không?', 'gấu mèo đông quá mn ơi', 'Đổi Kim Bính lấy Ngân lượng, ib nhé', 'Môn phái nào còn nhận đệ tử vậy?'];
  const GUILD = ['LÊN MẠC BẮC THẢO NGUYÊN CHỦ', 'Anh em tập hợp ở Dương Châu nhé!', 'Tối nay 8h đánh boss, ai rảnh nhớ vào', 'Bang mình còn chỗ cho người mới', 'Hôm nay công thành, mọi người nhớ mang thuốc'];
  const SCHOOL = ['Có ai cần luyện công cùng không', 'Sư huynh ơi chỉ em chiêu mới với', 'Môn phái mình vừa lên kỹ năng 40 rồi'];
  const names = () => C.botNames && C.botNames.length ? C.botNames : G.Guild.NAMES;
  C.tick = function (dt) {
    timer -= dt; if (timer > 0) return; timer = 2 + U.rand() * 3;
    const who = U.pick(names()), r = U.rand();
    if (r < 0.55) C.post('tonghop', who, U.pick(SALE));
    else if (r < 0.75) C.post('banghoi', who, U.pick(GUILD));
    else if (r < 0.85) C.post('monphai', who, U.pick(SCHOOL));
    else if (r < 0.93) C.system(`${who} đã kích hoạt Thẻ Thăng Cấp.`, '#ff4a3a');
    else C.post('mat', who, 'Bạn ơi, cho mình hỏi chút được không?');
  };
})();
