# Sơn Hà Xã Tắc — terrain ground prototypes v1

This is a **draft material study**, not 62 finished map tilesets. It contains
fourteen independently painted surface materials converted to a common 2:1 grid.
The 62 listed places are mapped to a material family in `manifest.json`; a
place-specific structure, ecology, shoreline, cliff or ruin still needs its
own artwork and gameplay data. No existing game asset has been replaced.

## Actual files

- Eight walkable material families: `desert_sand`, `snowfield`, `coastal_sand`,
  `marsh_soil`, `ruin_stone`, `meadow_grass`, `city_paving`, `alpine_granite`.
- Six blocked surface families: `frozen_lake`, `deep_sea`, `marsh_water`,
  `river_water`, `desert_rubble`, `ravine_rock`.
- Four compatible texture variants per family: 56 RGBA source PNGs at 384×192
  and 56 RGBA runtime PNGs at 64×32.
- The files have a diamond silhouette on transparent canvas. Their square
  ground-coordinate source textures were given matching opposite edges; the
  4×4 boards in `terrain-family-seam-review.png` are a visual repeat check.
- These are **flat surface tiles**. Collision and walkability are declared in
  data (`walkable`); they are not encoded in their pixel alpha. A blocked
  surface is a whole tile, not a coast or shoreline transition.

## Known limits

- This pass has **no** beach/riverbank/ice edge, road, transition mask,
  cliff face, height step, foliage, bridge, gate, ruins, town building or sect hall.
  Thus it is **not** a finished terrain set for any one of the 62 locations.
- Fine seams and repeated painting motifs remain visible in some 4×4 previews;
  they require visual approval at gameplay zoom and further edge editing.
- The existing map renderer does not load this manifest yet. This pack alone
  does not change any playable map.
- No claim of 1000-player capacity or level-design correctness follows from
  ground textures. Paths, collisions, occlusion and network load need separate
  implementation and tests.

## Exact location coverage

The `locations` array lists all 62 names, the selected ground family and the
specific classes of additional assets required. Within a biome, locations may
share basic earth/snow material; their landmarks and ecology must remain
individual. The `additional_assets_required` values are production gaps,
**not** completed files.

The generator is `tools/build-terrain-families.py`. It reads the fourteen painted
source images in `source/`, projects them into periodic ground coordinates and exports both
sizes. Once this art direction is approved, create the missing classes as
standalone asset IDs and integrate them in the map renderer.

Rebuild with `python3 tools/build-terrain-families.py` from a checkout with
Pillow and NumPy installed. Generated originals are retained separately from
the normalized masters; neither is substituted for another biome.
