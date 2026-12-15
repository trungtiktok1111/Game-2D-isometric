(function () {
  const G = globalThis.Game;
  const A = G.ArtIcons = {};
  const file = (id) => `assets/ui/items/${id}.webp`;
  const skillFile = (id) => `assets/ui/skills/${id}.webp`;
  const exact = {
    // thắt lưng / hộ uyển / ngọc bội (tools/accessory_icons.py)
    dai_vai: file('dai_vai'),
    dai_da: file('dai_da'),
    dai_dong: file('dai_dong'),
    dai_ngoc: file('dai_ngoc'),
    dai_kim_long: file('dai_kim_long'),
    ho_uyen_vai: file('ho_uyen_vai'),
    ho_uyen_da: file('ho_uyen_da'),
    ho_uyen_sat: file('ho_uyen_sat'),
    ho_uyen_bac: file('ho_uyen_bac'),
    ho_uyen_long: file('ho_uyen_long'),
    boi_go: file('boi_go'),
    boi_thach: file('boi_thach'),
    boi_bich: file('boi_bich'),
    boi_huyet: file('boi_huyet'),
    boi_thien_tam: file('boi_thien_tam'),
    mu_vai: file('mu_vai'), ao_vai: file('ao_vai'), giay_co: file('giay_co'),
    non_truc: file('non_truc'), mu_sat: file('mu_sat'),
    khoi_dong: file('khoi_dong'), khoi_huyen_thiet: file('khoi_huyen_thiet'),
    quan_ngoc: file('quan_ngoc'), quan_long_van: file('quan_long_van'),
    khoi_hac_thiet: file('khoi_hac_thiet'), khoi_cuu_thien: file('khoi_cuu_thien'),
    phuong_quan: file('phuong_quan'),
    ao_da: file('ao_da'), ao_tran_phai: file('ao_tran_phai'),
    ao_giap: file('ao_giap'), giap_huyen_thiet: file('giap_huyen_thiet'),
    phi_van_bao: file('phi_van_bao'), bao_long_van: file('bao_long_van'),
    giap_hac_long: file('giap_hac_long'), giap_cuu_thien: file('giap_cuu_thien'),
    van_tieu_bao: file('van_tieu_bao'),
    giay_vai_gai: file('giay_vai_gai'), hai_tran_phai: file('hai_tran_phai'),
    giay_van_ly: file('giay_van_ly'), hai_phi_van: file('hai_phi_van'),
    hai_huyen_thiet: file('hai_huyen_thiet'), hai_dap_tuyet: file('hai_dap_tuyet'),
    hai_long_van: file('hai_long_van'), hai_than_hanh: file('hai_than_hanh'),
    hai_cuu_thien: file('hai_cuu_thien'), hai_dang_van: file('hai_dang_van'),
    day_chuyen_ngoc: file('day_chuyen_ngoc'), day_ho_phach: file('day_ho_phach'),
    chuoi_chau_ngoc: file('chuoi_chau_ngoc'), long_nha_boi: file('long_nha_boi'),
    thien_tinh_boi: file('thien_tinh_boi'), nhan_dong: file('nhan_dong'),
    nhan_bac: file('nhan_bac'), nhan_vang: file('nhan_vang'),
    nhan_ngoc_bich: file('nhan_ngoc_bich'), nhan_long_mach: file('nhan_long_mach'),
    quyen_0: file('quyen_0'),
    quyen_10: skillFile('quyen_10'), quyen_20: skillFile('quyen_20'),
    quyen_30: skillFile('quyen_30'), quyen_40: skillFile('quyen_40'),
    quyen_50: skillFile('quyen_50'), quyen_60: skillFile('quyen_60'),
    con_0: skillFile('con_0'), con_10: skillFile('con_10'),
    con_20: skillFile('con_20'), con_30: skillFile('con_30'),
    con_40: skillFile('con_40'), con_50: skillFile('con_50'),
    con_60: skillFile('con_60'),
    dao_0: skillFile('dao_0'), dao_10: skillFile('dao_10'),
    dao_20: skillFile('dao_20'), dao_30: skillFile('dao_30'),
    dao_40: skillFile('dao_40'), dao_50: skillFile('dao_50'),
    dao_60: skillFile('dao_60'),
    chung_0: skillFile('chung_0'), chung_10: skillFile('chung_10'),
    chung_20: skillFile('chung_20'), chung_30: skillFile('chung_30'),
    chung_40: skillFile('chung_40'), chung_50: skillFile('chung_50'),
    chung_60: skillFile('chung_60'),
    con_go: file('con_go'),
    dao_go: file('dao_go'),
    dao_pha_quan: file('dao_pha_quan'),
    gang_ho_trao: file('gang_ho_trao'),
    gang_huyen_bang: file('gang_huyen_bang'),
    gang_kim_long: file('gang_kim_long'),
    gang_thiet: file('gang_thiet'),
    gang_vai: file('gang_vai'),
    lua_hong_lien: file('lua_hong_lien'),
    lua_ngan_ha: file('lua_ngan_ha'),
    lua_thien_tam: file('lua_thien_tam'),
    lua_thuy_van: file('lua_thuy_van'),
    lua_trang: file('lua_trang'),
    no_go_mun: file('no_go_mun'),
    no_pha_thien: file('no_pha_thien'),
    no_than_co: file('no_than_co'),
    no_thiet_boi: file('no_thiet_boi'),
    no_tre: file('no_tre'),
    phidao_han_tinh: file('phidao_han_tinh'),
    phidao_hoa_van: file('phidao_hoa_van'),
    phidao_sat: file('phidao_sat'),
    phidao_thanh_phong: file('phidao_thanh_phong'),
    phidao_truy_nguyet: file('phidao_truy_nguyet'),
    song_luu_ly: file('song_luu_ly'),
    song_nhat_nguyet: file('song_nhat_nguyet'),
    song_truc: file('song_truc'),
    song_tu_dien: file('song_tu_dien'),
    song_uyen_uong: file('song_uyen_uong'),
    tieu_bich_lan: file('tieu_bich_lan'),
    tieu_mai_hoa: file('tieu_mai_hoa'),
    tieu_sat: file('tieu_sat'),
    tieu_that_tinh: file('tieu_that_tinh'),
    tieu_xich_diem: file('tieu_xich_diem'),
    kiem_go: file('kiem_go'), kiem_kim: file('kiem_kim'),
    dao_moc: file('dao_moc'), kiem_thuy: file('kiem_thuy'),
    con_hoa: file('con_hoa'), dao_tho: file('dao_tho'),
    kiem_thai_cuc: file('kiem_thai_cuc'), dao_tuyet_phach: file('dao_tuyet_phach'),
    con_cuu_thien: file('con_cuu_thien'), kiem_do_long: file('kiem_do_long'),
    ruong_dong_sat: file('ruong_dong_sat'), ruong_hong_anh: file('ruong_hong_anh'),
    hoi_thanh_phu: file('hoi_thanh_phu'), thong_thien_lenh: file('thong_thien_lenh'),
    manh_sach_ren: file('manh_sach_ren'), the_giao_dich: file('the_giao_dich'),
    ngoc_lo_hoan_lau: file('ngoc_lo_hoan_lau'), trung_thu_cung: file('trung_thu_cung')
  };
  // Existing hand-painted UI atlas. These are category illustrations, not item-specific art.
  const atlas = {
    hp_potion: [3, 0], mp_potion: [0, 1],
    ngua_xich_tho: [2, 0], ngua_bach_long: [2, 0]
  };
  const SKILLART = { thieulam_quyen_10: 'thieulam_10', thieulam_ht_15: 'thieulam_20', thieulam_quyen_20: 'thieulam_30', thieulam_ht_30a: 'thieulam_40', thieulam_quyen_50: 'thieulam_50', vodang_kiem_10: 'vodang_10', vodang_kiem_20: 'vodang_20', vodang_ht_15: 'vodang_30', vodang_kiem_50: 'vodang_40', vodang_chuong_10: 'vodang_50', caibang_bong_10: 'caibang_10', caibang_bong_20: 'caibang_20', caibang_ht_15: 'caibang_30', caibang_bong_35: 'caibang_40', caibang_chuong_50: 'caibang_50', nga_mi_kiem_10: 'nga_mi_10', nga_mi_ht_15: 'nga_mi_20', nga_mi_ht_30b: 'nga_mi_30', nga_mi_ht_60a: 'nga_mi_40', nga_mi_kiem_50: 'nga_mi_50', duongmon_phitieu_35: 'duongmon_10', duongmon_ht_30a: 'duongmon_20', duongmon_phidao_35: 'duongmon_30', duongmon_phitieu_50: 'duongmon_40', duongmon_no_10: 'duongmon_50', ngudoc_dao_10: 'ngudoc_10', ngudoc_chuong_20: 'ngudoc_20', ngudoc_ht_45: 'ngudoc_30', ngudoc_ht_60b: 'ngudoc_40', ngudoc_chuong_70: 'ngudoc_50', minhgiao_chuong_10: 'minhgiao_10', minhgiao_ht_15: 'minhgiao_20', minhgiao_chuong_50: 'minhgiao_30', minhgiao_chuong_35: 'minhgiao_40', minhgiao_dao_10: 'minhgiao_50', hoason_kiem_10: 'hoason_10', hoason_kiem_35: 'hoason_20', hoason_ht_15: 'hoason_30', hoason_kiemkhi_10: 'hoason_40', hoason_kiemkhi_70: 'hoason_50', conlon_kiem_10: 'conlon_10', conlon_kiem_35: 'conlon_20', conlon_ht_60b: 'conlon_30', conlon_dao_20: 'conlon_40', conlon_dao_50: 'conlon_50', como_song_10: 'como_10', como_ht_15: 'como_20', como_ht_45: 'como_30', como_lua_10: 'como_40', como_ht_80: 'como_50' };
  A.SKILLART = SKILLART;
  A.source = entry => {
    if (!entry) return undefined;
    // 50 bức tranh chiêu môn phái (assets/ui/skills/<phái>_<10..50>) gán theo chủ đề cho chiêu lộ tuyến tương ứng; chiêu chưa có tranh dùng biểu tượng
    if (entry.sect) return SKILLART[entry.id] ? skillFile(SKILLART[entry.id]) : undefined;
    const gem = /^ngoc_(do|lam|luc|tim|vang)_[123]$/.exec(entry.id);
    if (gem) return gem[1] === 'lam' ? 'top:0,1' : file('ngoc_' + gem[1]);
    return exact[entry.id] ||
      (entry.id === 'huyen_tinh' ? 'top:0,1' : atlas[entry.id] && 'atlas:' + atlas[entry.id].join(','));
  };
  A.apply = (node, entry) => {
    const source = A.source(entry);
    if (!source) return node;
    node.textContent = '';
    node.classList.add('painted-icon');
    if (source.startsWith('atlas:') || source.startsWith('top:')) {
      const top = source.startsWith('top:');
      const [x, y] = source.slice(top ? 4 : 6).split(',').map(Number);
      const n = top ? 2 : 4;
      node.style.backgroundImage = `url("assets/ui/${top ? 'top' : 'menu'}-icons.webp")`;
      node.style.backgroundSize = `${n * 100}% ${n * 100}%`;
      node.style.backgroundPosition = `${x * 100 / (n - 1)}% ${y * 100 / (n - 1)}%`;
    } else {
      node.style.backgroundImage = `url("${source}")`;
      node.style.backgroundSize = 'contain';
      node.style.backgroundPosition = 'center';
    }
    return node;
  };
  const cache = {};
  A.draw = (ctx, entry, x, y, size) => {
    const source = A.source(entry); if (!source) return false;
    const top = source.startsWith('top:');
    const path = top ? 'assets/ui/top-icons.webp' : source.startsWith('atlas:') ? 'assets/ui/menu-icons.webp' : source;
    const image = cache[path] || (cache[path] = new Image());
    if (!image.src) image.src = path;
    if (!image.complete || !image.naturalWidth) return false;
    if (top || source.startsWith('atlas:')) {
      const n = top ? 2 : 4;
      const [col, row] = source.slice(top ? 4 : 6).split(',').map(Number);
      ctx.drawImage(image, col * image.width / n, row * image.height / n,
        image.width / n, image.height / n, x - size / 2, y - size / 2, size, size);
    } else ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
    return true;
  };
})();
