(function () {
  // Màn hình online: kết nối → đăng nhập/đăng ký → chọn nhân vật (tối đa 3) → vào thế giới. Không có "tiếp tục / chơi mới": mọi thứ nằm trên tài khoản.
  const G = globalThis.Game, N = G.Net;
  const UI = G.LoginUI = {};
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  UI.ERR = {
    bad_credentials: 'Sai tên tài khoản hoặc mật khẩu.', locked: 'Nhập sai nhiều lần, tài khoản tạm khóa. Hãy thử lại sau 1 phút.', exists: 'Tên tài khoản này đã có người dùng.',
    invalid: 'Tài khoản: 3–16 ký tự a–z, 0–9, _ . Mật khẩu: 6–64 ký tự.', too_many: 'Đăng ký quá nhiều từ địa chỉ này, hãy thử lại sau.', rate: 'Bạn thao tác quá nhanh.',
    invalid_name: 'Tên nhân vật không hợp lệ.', invalid_look: 'Ngoại hình không hợp lệ.', invalid_faction: 'Phe không hợp lệ.', name_taken: 'Tên này đã có người dùng, hãy chọn tên khác.', slots_full: 'Tài khoản đã đủ 3 nhân vật.',
    confirm: 'Tên gõ xác nhận chưa đúng.', in_world: 'Nhân vật đang trong game.', already_in_world: 'Nhân vật này đang trong game.', not_found: 'Không tìm thấy nhân vật.',
    offline: 'Mất kết nối máy chủ.', closed: 'Mất kết nối máy chủ.', timeout: 'Máy chủ không trả lời.', server_error: 'Máy chủ gặp lỗi, hãy thử lại.',
  };
  UI.KICK = { login_elsewhere: 'Tài khoản của bạn vừa đăng nhập ở nơi khác.', cheating: 'Bạn bị ngắt kết nối vì di chuyển bất thường.', idle: 'Bạn bị ngắt kết nối vì không hoạt động.', flood: 'Bạn bị ngắt kết nối vì gửi quá nhiều yêu cầu.' };
  const why = e => UI.ERR[e] || 'Có lỗi xảy ra (' + e + ').';
  const FAC = { Tong: 'Tống', Kim: 'Kim' };

  UI.run = function (url, onEnter) {
    const wrap = el('div', '', document.body); wrap.id = 'login'; const box = el('div', 'cbox', wrap);
    const screen = (title, fn) => { box.textContent = ''; el('h2', '', box, title); fn(box); };
    const input = (parent, label, type, ph) => { const l = el('label', '', parent, label), i = el('input', '', l); i.type = type || 'text'; if (ph) i.placeholder = ph; i.addEventListener('keydown', e => e.stopPropagation()); return i; };

    function connecting() {
      screen('Võ Lâm Online', b => el('div', 'cmsg lmsg', b, 'Đang kết nối máy chủ…'));
      N.connect(url, ok => {
        if (!ok) return failed();
        const t = N.getToken(); if (!t) return authForm();
        N.request('resume', { token: t }, r => { if (r.ok) charList(); else { N.setToken(null); authForm(); } });
      });
    }
    function failed() {
      screen('Võ Lâm Online', b => { el('div', 'cmsg lmsg', b, 'Không kết nối được máy chủ.'); const bt = el('button', 'gbtn cbig', b, 'Thử lại'); bt.id = 'lretry'; bt.onclick = connecting; });
    }
    function authForm(msg) {
      screen('Đăng nhập', b => {
        const form = el('div', 'cform', b), u = input(form, 'Tài khoản', 'text'), pw = input(form, 'Mật khẩu', 'password'); u.id = 'luser'; pw.id = 'lpass'; u.autocomplete = 'username'; pw.autocomplete = 'current-password'; u.maxLength = 16; pw.maxLength = 64;
        const m = el('div', 'cmsg lmsg', form, msg || ''); const row = el('div', 'btnrow', form);
        const go = type => () => { if (!u.value || !pw.value) { m.textContent = 'Hãy nhập tài khoản và mật khẩu.'; return; } lock(true); m.textContent = ''; N.request(type, { user: u.value, pass: pw.value }, r => { lock(false); if (!r.ok) { m.textContent = why(r.err); return; } N.setToken(r.token); charList(); }); };
        const bl = el('button', 'gbtn cbig', row, 'Đăng nhập'), br = el('button', 'gbtn cbig', row, 'Đăng ký mới'); bl.id = 'llogin'; br.id = 'lreg'; bl.onclick = go('login'); br.onclick = go('register');
        const lock = v => { bl.disabled = br.disabled = v; }; pw.addEventListener('keydown', e => { if (e.key === 'Enter') bl.click(); }); u.addEventListener('keydown', e => { if (e.key === 'Enter') pw.focus(); });
        el('div', 'clab', form, 'Chưa có tài khoản? Nhập tên và mật khẩu mong muốn rồi bấm "Đăng ký mới".'); setTimeout(() => u.focus(), 50);
      });
    }
    function charList(msg) {
      N.request('chars', {}, r => {
        if (!r.ok) { if (r.err === 'auth') { N.setToken(null); return authForm(); } return authForm(why(r.err)); }
        screen('Chọn nhân vật', b => {
          const m = el('div', 'cmsg lmsg', b, msg || ''), list = el('div', 'lchars', b);
          for (const c of r.chars) {
            const row = el('div', 'lchar', list); el('span', 'lname', row, c.name); el('span', 'llv', row, 'Lv ' + c.level + ' · ' + (FAC[c.faction] || c.faction));
            const enter = el('button', 'gbtn lenter', row, 'Vào game'); enter.onclick = () => { enter.disabled = true; N.request('enter', { char: c.id }, e => { if (!e.ok) { charList(why(e.err)); return; } wrap.remove(); onEnter(e, c); }); };
            const del = el('button', 'gbtn sm ldel', row, 'Xóa'); del.onclick = () => confirmDelete(c);
          }
          for (let i = r.chars.length; i < 3; i++) { const row = el('div', 'lchar empty', list); el('span', 'lname', row, '— chỗ trống —'); const mk = el('button', 'gbtn lnew', row, 'Tạo nhân vật'); mk.onclick = createChar; }
          const out = el('button', 'gbtn', b, 'Đăng xuất'); out.id = 'llogout'; out.onclick = () => { N.request('logout', {}, () => {}); N.setToken(null); authForm(); };
        });
      });
    }
    function confirmDelete(c) {
      screen('Xóa nhân vật', b => {
        el('div', 'clab', b, 'Gõ đúng tên «' + c.name + '» để xác nhận xóa vĩnh viễn.'); const i = input(b, '', 'text'); const m = el('div', 'cmsg lmsg', b, ''); const row = el('div', 'btnrow', b);
        el('button', 'gbtn', row, 'Quay lại').onclick = () => charList();
        el('button', 'gbtn', row, 'Xóa vĩnh viễn').onclick = () => N.request('deleteChar', { char: c.id, name: i.value }, r => { if (r.ok) charList('Đã xóa nhân vật.'); else m.textContent = why(r.err); });
      });
    }
    function createChar() {
      wrap.style.display = 'none';
      G.CreateUI.show(p => N.request('createChar', { name: p.name, look: p.look, faction: p.faction }, r => { wrap.style.display = ''; charList(r.ok ? '' : why(r.err)); }), () => { wrap.style.display = ''; charList(); });
    }
    connecting();
    return wrap;
  };

  // Mất kết nối giữa chừng: chặn màn hình và cho tải lại (mã phiên cũ sẽ tự đăng nhập lại nếu còn hiệu lực).
  UI.disconnected = function (reason) {
    if (document.getElementById('discon')) return; const w = el('div', '', document.body); w.id = 'discon'; const b = el('div', 'cbox', w);
    el('h2', '', b, 'Mất kết nối'); el('div', 'cmsg lmsg', b, UI.KICK[reason] || 'Kết nối tới máy chủ đã bị ngắt.'); const bt = el('button', 'gbtn cbig', b, 'Tải lại trang'); bt.onclick = () => location.reload();
  };
})();
