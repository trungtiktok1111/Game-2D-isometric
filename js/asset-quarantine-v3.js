// Asset-review policy only: no networking, credentials, publishing, map mutation or art replacement.
(function () {
  const G = globalThis.Game, ME = G.MapEdit;
  const fullCatalog = ME.catalog, place = ME.place, copy = ME.copy, plan = ME.plan;
  ME.reviewStatus = kind => (G.Data.AssetReviewV3 || {})[kind] || 'NOT_CHECKED';
  ME.isQuarantined = kind => ME.reviewStatus(kind) === 'C';
  ME.fullCatalog = m => fullCatalog.call(ME, m);
  ME.catalog = m => ME.fullCatalog(m).filter(c => !ME.isQuarantined(c.kind));
  ME.availableCatalog = ME.catalog;
  ME.place = function (m, kind, ...args) {
    if (ME.isQuarantined(kind)) return { ok: false, reason: 'quarantined' };
    return place.call(ME, m, kind, ...args);
  };
  ME.plan = function (m, id, opt) {
    const o = ME.get(m, id), positions = plan.call(ME, m, id, opt);
    return o && ME.isQuarantined(o.kind) ? positions.map(p => ({ ...p, ok: false })) : positions;
  };
  ME.copy = function (m, id, opt) {
    const o = ME.get(m, id);
    if (o && ME.isQuarantined(o.kind)) return { placed: 0, skipped: 0, reason: 'quarantined' };
    return copy.call(ME, m, id, opt);
  };
})();
