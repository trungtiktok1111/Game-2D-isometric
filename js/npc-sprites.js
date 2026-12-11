(function () {
  const G = globalThis.Game;
  // Each atlas is eight equal-width turntable views. The source crop removes
  // empty margins so every NPC is drawn at the same height and foot anchor.
  const ART = {
    quan_su: [0, 256], tho_ren: [150, 585], quan_phoban: [30, 680],
    chuong_mon: [45, 675], chuong_quay: [12, 695], le_quan: [90, 595],
    su_gia: [27, 695], thuong_nhan: [125, 590]
  };
  const image = {};
  for (const id of Object.keys(ART)) {
    const im = new Image(); im.src = 'assets/npcs/' + id + '.webp'; image[id] = im;
  }
  // Atlas order: W, SW, S, SE, E, NE (rear quarter), N, NW.
  const view = [4, 3, 2, 1, 0, 7, 6, 5];
  G.NpcSprites = {
    has(id) { return !!ART[id]; },
    draw(ctx, id, dir) {
      const im = image[id], crop = ART[id];
      if (!im || !im.complete || !im.naturalWidth) return false;
      const cell = im.naturalWidth / 8, top = crop[0], height = crop[1] - top;
      const facing = id === 'quan_su' ? (dir + 8) % 8 : view[(dir + 8) % 8];
      ctx.drawImage(im, facing * cell, top, cell, height,
        -29, -65, 58, 65);
      return true;
    }
  };
})();
