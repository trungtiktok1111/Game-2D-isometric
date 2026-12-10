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
    ho_tuyet: { scale: .45, fps: 11 }
  };
  const images = {};
  A.has = id => !!data[id];
  A.isAnimalBoss = id => !!(data[id] && data[id].boss);
  A.load = function (id) {
    if (!A.has(id) || images[id] !== undefined || typeof Image === 'undefined') return;
    const img = new Image();
    images[id] = null;
    img.onload = () => { images[id] = img; };
    img.onerror = () => { images[id] = false; };
    img.src = `assets/animals/${data[id].file || id}_run.png`;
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
