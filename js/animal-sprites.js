(function () {
  // 8 hướng x 4 khung chạy. Hướng khớp Anim.dirOf: E, SE, S, SW, W, NW, N, NE.
  // Tất cả atlas có ô 160x160 và cùng điểm neo chân (80, 144).
  const A = globalThis.Game.AnimalSprites = {};
  const FRAME = 160, FRAMES = 4, FOOT_X = 80, FOOT_Y = 144;
  const data = {
    soi_xam:  { scale: .40, fps: 10 },
    soi_den:  { scale: .42, fps: 10 },
    hoa_lang: { scale: .44, fps: 10 },
    gau_meo:  { scale: .43, fps: 9 },
    ran_doc:  { scale: .37, fps: 10 },
    hac_ho:   { scale: .45, fps: 11 },
    bo_cap:   { scale: .38, fps: 9 },
    gau_den:  { scale: .47, fps: 8 },
    nhim_gai: { scale: .35, fps: 9 },
    linh_duong: { scale: .43, fps: 9 },
    thach_quy: { scale: .40, fps: 7 },
    bach_vien: { scale: .45, fps: 8 },
    bang_bao: { scale: .43, fps: 11 },
    sa_bao: { scale: .42, fps: 11 },
    viem_tich: { scale: .44, fps: 10 },
    viem_long: { scale: .50, fps: 10 },
    thach_quy_vuong: { scale: .48, fps: 7, boss: true },
    mang_xa: { scale: .42, fps: 9 },
    sa_xa: { scale: .42, fps: 9 },
    hoa_xa: { scale: .42, fps: 10 },
    heo_trang: { scale: .43, fps: 9 },
    ho_tuyet: { scale: .45, fps: 11 },
    // Painted humanoid enemies and bosses replace the old vector-style fallback.
    son_tac: { scale: .52, fps: 10, format: 'webp' },
    moc_nhan: { scale: .52, fps: 8, format: 'webp' },
    thich_khach: { scale: .52, fps: 11, format: 'webp' },
    bang_nhan: { scale: .52, fps: 9, format: 'webp' },
    xac_uop: { scale: .51, fps: 8, format: 'webp' },
    sa_tac: { scale: .52, fps: 10, format: 'webp' },
    dung_nham: { scale: .55, fps: 8, format: 'webp' },
    ma_tuong: { scale: .53, fps: 9, format: 'webp' },
    hac_phong: { scale: .47, fps: 9, format: 'webp', boss: true },
    thanh_thanh: { scale: .47, fps: 10, format: 'webp', boss: true },
    tuyet_son: { scale: .48, fps: 8, format: 'webp', boss: true },
    sa_vuong: { scale: .48, fps: 9, format: 'webp', boss: true },
    long_de: { scale: .50, fps: 10, format: 'webp', boss: true },
    // Two additional painted enemies for each outdoor combat zone.
    linh_ho_rung: { scale: .45, fps: 11, format: 'webp' },
    nhen_doc: { scale: .44, fps: 10, format: 'webp' },
    ngua_hoang: { scale: .49, fps: 11, format: 'webp' },
    thao_nguyen_cuu: { scale: .46, fps: 10, format: 'webp' },
    son_quy: { scale: .55, fps: 8, format: 'webp' },
    kiem_linh: { scale: .52, fps: 10, format: 'webp' },
    bang_ho: { scale: .45, fps: 11, format: 'webp' },
    tuyet_yeu: { scale: .49, fps: 10, format: 'webp' },
    sa_trung: { scale: .44, fps: 9, format: 'webp' },
    linh_mieu_sa_mac: { scale: .46, fps: 11, format: 'webp' },
    hoa_bien: { scale: .46, fps: 11, format: 'webp' },
    hoa_vien: { scale: .50, fps: 10, format: 'webp' }
  };
  // Quái mới của bãi săn: dùng tranh của một loài có sẵn, đổi màu một lần khi tải (xoay màu, độ đậm, độ sáng)
  for (const f of (globalThis.Game.Data.FieldMonsterDefs || [])) if (data[f.art.base]) data[f.id] = Object.assign({}, data[f.art.base], { variant: f.art });
  const images = {};
  A.has = id => !!data[id];
  A.isAnimalBoss = id => !!(data[id] && data[id].boss);
  A.load = function (id) {
    if (!A.has(id) || images[id] !== undefined || typeof Image === 'undefined') return;
    const img = new Image(), v = data[id].variant, src = v ? data[v.base] : data[id], name = v ? v.base : (data[id].file || id);
    images[id] = null;
    img.onload = () => {
      if (!v) { images[id] = img; return; }
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d');
      x.filter = `hue-rotate(${v.hue}deg) saturate(${v.sat}) brightness(${v.bri})`; x.drawImage(img, 0, 0); images[id] = c;
    };
    img.onerror = () => { images[id] = false; };
    img.src = `assets/animals/${name}_run.${src.format || 'png'}`;
  };
  A.drawPose = function (ctx, id, dir, pose, time, phase) {
    if (!A.has(id)) return false;
    A.load(id);
    const img = images[id];
    if (!img) return false;
    const m = data[id];
    const frame = pose.name === 'walk' ? Math.floor((time + (phase || 0)) * m.fps) % FRAMES
      : (pose.name === 'attack' || pose.name === 'cast' ? 2 : 0);
    const row = ((dir % 8) + 8) % 8;
    const k = m.scale;
    ctx.drawImage(img, frame * FRAME, row * FRAME, FRAME, FRAME,
      -FOOT_X * k, -FOOT_Y * k, FRAME * k, FRAME * k);
    return true;
  };
  A.drawRun = (ctx, id, dir, time, phase) => A.drawPose(ctx, id, dir, { name: 'walk' }, time, phase);
  // Chỉ tải loài của bản đồ hiện tại; các vùng cấp cao không tải vào đầu game.
  A.preloadMap = function (map) {
    if (!map) return;
    for (const sp of map.monsterSpawns || []) A.load(sp.monster);
    if (map.boss) A.load(map.boss);
  };
})();
