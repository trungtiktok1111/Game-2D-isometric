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
    gau_den:  { scale: .47, fps: 8 }
  };
  const images = {};
  A.has = id => !!data[id];
  A.load = function (id) {
    if (!A.has(id) || images[id] !== undefined || typeof Image === 'undefined') return;
    const img = new Image();
    images[id] = null;
    img.onload = () => { images[id] = img; };
    img.onerror = () => { images[id] = false; };
    img.src = `assets/animals/${id}_run.png`;
  };
  A.drawRun = function (ctx, id, dir, time, phase) {
    if (!A.has(id)) return false;
    A.load(id);
    const img = images[id];
    if (!img) return false;
    const m = data[id];
    const frame = Math.floor((time + (phase || 0)) * m.fps) % FRAMES;
    const row = ((dir % 8) + 8) % 8;
    const k = m.scale;
    ctx.drawImage(img, frame * FRAME, row * FRAME, FRAME, FRAME,
      -FOOT_X * k, -FOOT_Y * k, FRAME * k, FRAME * k);
    return true;
  };
  // Tải sớm: khi gặp quái trên bản đồ, ảnh thường đã sẵn sàng.
  if (typeof Image !== 'undefined') Object.keys(data).forEach(A.load);
})();
