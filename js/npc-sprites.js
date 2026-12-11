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
  for (const id of Object.keys(ART)) {
    const im = new Image(); im.src = 'assets/npcs/' + id + '.webp'; image[id] = im;
  }
  // Every NPC atlas uses E, SE, S, SW, W, NW, N, NE.
  G.NpcSprites = {
    has(id) { return !!ART[id]; },
    draw(ctx, id, dir) {
      const im = image[id], crop = ART[id];
      if (!im || !im.complete || !im.naturalWidth) return false;
      const cell = im.naturalWidth / 8, top = crop[0], height = crop[1] - top;
      const facing = (dir + 8) % 8;
      ctx.drawImage(im, facing * cell, top, cell, height,
        -29, -65, 58, 65);
      return true;
    }
  };
})();
