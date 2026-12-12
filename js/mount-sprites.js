(function () {
  const G = globalThis.Game, M = G.MountSprites = {};
  const CELL = 192, SCALE = .43, FPS = 14;
  const coats = ['ngua_xich_tho', 'ngua_bach_long'];
  const images = Object.create(null);
  const idleImages = Object.create(null);
  const official = new Set([
    'thieulam', 'vodang_nam', 'vodang_nu', 'caibang_nam', 'caibang_nu',
    'duongmon_nam', 'duongmon_nu', 'ngudoc_nam', 'ngudoc_nu',
    'minhgiao_nam', 'minhgiao_nu', 'conlon_nam', 'conlon_nu',
    'hoason_nam', 'hoason_nu', 'ngamy_nu', 'como_nu'
  ]);
  const hash = s => { let h = 7; for (const ch of s || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const mountId = e => {
    const item = e.equipment && e.equipment.mount;
    const id = typeof item === 'string' ? item : item && item.id;
    return coats.includes(id) ? id : e.isPlayer ? coats[0] : coats[hash(e.name) % coats.length];
  };
  function riderSkin(e, skin) {
    if (official.has(skin)) return skin;
    const outfit = e.look && e.look.outfit;
    if (official.has(outfit)) return outfit;
    const sect = e.sect || '';
    if (sect === 'thieulam') return 'thieulam';
    const gender = e.look && e.look.gender === 'nu' ? 'nu' : 'nam';
    const candidate = sect + '_' + gender;
    if (official.has(candidate)) return candidate;
    return 'caibang_nam';
  }
  const outfitKey = (skin, outfit) => skin === 'caibang_nam' && outfit === 'green' ? 'caibang_nam_green' : skin;
  const artKey = (skin, coat) => skin + (coat === 'ngua_bach_long' ? '_white' : '');

  M.loadIntegrated = function (skin, coat = coats[0]) {
    const key = artKey(skin, coat);
    if (!(official.has(skin) || skin === 'caibang_nam_green') ||
        images[key] !== undefined || typeof Image === 'undefined') return;
    images[key] = null;
    const image = new Image();
    image.onload = () => { images[key] = image; };
    image.onerror = () => { images[key] = false; };
    image.src = `assets/mounts/mounted_${key}.webp?v=integrated17b`;
  };
  M.integratedReady = (skin, coat = coats[0]) => !!images[artKey(skin, coat)];
  M._injectIntegrated = (skin, coat, image) => { images[artKey(skin, coat)] = image; };
  M.loadIdle = function (skin, coat = coats[0]) {
    const key = artKey(skin, coat);
    if (!(official.has(skin) || skin === 'caibang_nam_green') ||
        idleImages[key] !== undefined || typeof Image === 'undefined') return;
    idleImages[key] = null;
    const image = new Image();
    image.onload = () => { idleImages[key] = image; };
    image.onerror = () => { idleImages[key] = false; };
    image.src = `assets/mounts/mounted_${skin}_idle${coat === 'ngua_bach_long' ? '_white' : ''}.webp?v=idle17a`;
  };
  M.idleReady = (skin, coat = coats[0]) => !!idleImages[artKey(skin, coat)];
  M._injectIdle = (skin, coat, image) => { idleImages[artKey(skin, coat)] = image; };

  // One frame contains the complete painted rider, reins, saddle and horse.
  // Never draw a separate standing figure, procedural leg or horse layer.
  M.draw = function (ctx, e, skin, look, dir, st, t) {
    const coat = mountId(e);
    const key = outfitKey(riderSkin(e, skin), e.look && e.look.mountedOutfit);
    M.loadIntegrated(key, coat);
    M.loadIdle(key, coat);
    const moving = st.name === 'walk' && e.path && e.path.length > 0;
    const image = moving ? images[artKey(key, coat)] : idleImages[artKey(key, coat)];
    if (image) {
      const phase = moving ? Math.floor(t * FPS) % 8 : 0;
      const row = ((dir % 8) + 8) % 8;
      ctx.drawImage(image, phase * CELL, row * CELL, CELL, CELL,
        -96 * SCALE, -178 * SCALE, CELL * SCALE, CELL * SCALE);
    }
    return true;
  };
})();
