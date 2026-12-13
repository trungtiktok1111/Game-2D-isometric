(function () {
  const G = globalThis.Game;
  // Each atlas is eight equal-width turntable views. The source crop removes
  // empty margins so every NPC is drawn at the same height and foot anchor.
  const ART = {
    quan_su: [0, 256], tho_ren: [0, 256], quan_phoban: [0, 256],
    chuong_mon: [0, 256], chuong_quay: [0, 256], le_quan: [0, 256],
    su_gia: [0, 256], thuong_nhan: [0, 256]
  };
  const image = {};
  // The atlas geometry changed from legacy 2172×724 to 1024×256. A versioned
  // URL prevents an old cached sheet being cropped with the new cell geometry.
  const atlasVersion = 'npc-8views-20261211';
  for (const id of Object.keys(ART)) {
    const im = new Image(); im.src = 'assets/npcs/' + id + '.webp?v=' + atlasVersion; image[id] = im;
  }
  // Every NPC atlas uses E, SE, S, SW, W, NW, N, NE.
  G.NpcSprites = {
    has(id) { return !!ART[id]; },
    draw(ctx, id, dir) {
      const im = image[id], crop = ART[id];
      if (!im || !im.complete || im.naturalWidth !== 1024 || im.naturalHeight !== 256) return false;
      const cell = im.naturalWidth / 8, top = crop[0], height = crop[1] - top;
      const facing = (dir + 8) % 8;
      // Giữ nguyên tỉ lệ ô ảnh (cao 65px, rộng 65·cell/height); trước đây ép vào 58×65 nên người bị kéo ngang gần gấp đôi.
      const dh = 65, dw = dh * cell / height;
      ctx.drawImage(im, facing * cell, top, cell, height,
        -dw / 2, -dh, dw, dh);
      return true;
    }
  };
})();
