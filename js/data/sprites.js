(function () {
  const G = globalThis.Game;
  G.Data.Sprites = G.Data.Sprites || {};
  // Atlas chạy 8 hướng (hàng: Đ, ĐN, N, TN, T, TB, B, ĐB), 10 khung mỗi hàng. Sinh bởi tools/build_sprites.py.
  G.Data.Sprites.thieulam = {"file": "assets/sprites/thieulam_run.png", "frameW": 144, "frameH": 144, "cols": 10, "rows": 8, "footX": 72, "footY": 132, "drawScale": 0.5, "fps": 14, "idle": [6, 0, 9, 2, 5, 9, 5, 9]};
})();
