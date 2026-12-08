(function () {
  const G = globalThis.Game;
  const S = G.Save = { KEY: 'vltk_demo_save_v1' };
  const FIELDS = ['name', 'level', 'exp', 'hp', 'mp', 'stamina', 'skillPoints', 'learnedSkills', 'skillBar', 'inventory', 'equipment', 'wallet', 'guild', 'rank', 'faction', 'milestonesClaimed', 'sect', 'pet', 'stats', 'ach', 'quests', 'pk', 'mapId', 'mounted'];
  const store = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
  S.serialize = function (p) {
    const o = { v: 1 }; for (const k of FIELDS) o[k] = p[k]; o.tile = { x: p.tile.x, y: p.tile.y };
    return JSON.stringify(o);
  };
  S.save = function (p, storage) {
    try { const s = storage || store(); if (!s) return false; s.setItem(S.KEY, S.serialize(p)); return true; } catch (e) { return false; }
  };
  S.clear = function (storage) { try { (storage || store()).removeItem(S.KEY); } catch (e) { /* storage unavailable */ } };
  S.load = function (storage) {
    try {
      const s = storage || store(); if (!s) return null;
      const raw = s.getItem(S.KEY); if (!raw) return null;
      const o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || o.v !== 1 || !Number.isInteger(o.level) || o.level < 1 || o.level > G.Const.MAXLV) return null;
      const d = new G.Entities.Player();
      if (!Array.isArray(o.inventory) || o.inventory.length !== G.Const.BAG) o.inventory = d.inventory;
      if (!Array.isArray(o.skillBar) || o.skillBar.length !== 9) o.skillBar = d.skillBar;
      if (!o.equipment || typeof o.equipment !== 'object') o.equipment = d.equipment;
      for (const k of G.Entities.SLOTS) if (!(k in o.equipment)) o.equipment[k] = null;
      for (const k of Object.keys(o.equipment)) G.Forge.clean(o.equipment[k]);
      for (const s of o.inventory) G.Forge.clean(s);
      if (!o.wallet || typeof o.wallet !== 'object') o.wallet = d.wallet;
      for (const k of ['luong', 'xu', 'kimBinh']) if (!(o.wallet[k] >= 0)) o.wallet[k] = 0;
      if (o.sect && !G.Data.Sects[o.sect]) o.sect = null;
      o.quests = G.Quests.sanitize(o.quests); o.pet = G.Pets.clean(o.pet); Object.assign(o, G.Achievements.sanitize(o));
      if (!G.Data.Maps[o.mapId]) { o.mapId = 'duongchau'; o.tile = G.Data.Maps.duongchau.spawn; }
      if (!o.tile || !G.Data.Maps[o.mapId] || !(o.tile.x >= 0)) o.tile = G.Data.Maps[o.mapId].spawn;
      const clean = {}; for (const k of FIELDS.concat('tile')) if (o[k] !== undefined) clean[k] = o[k];
      return new G.Entities.Player(clean);
    } catch (e) { return null; }
  };
  S.startAutosave = function (getPlayer, everySec) {
    if (typeof setInterval === 'undefined') return null;
    return setInterval(() => { const p = getPlayer(); if (p) S.save(p); }, (everySec || 10) * 1000);
  };
})();
