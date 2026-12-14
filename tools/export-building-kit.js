#!/usr/bin/env node
// Split a 4x4 painted modular kit into named standalone PNG sources.
// This is an export step: it removes generation fringe, not painted content.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const [atlas, family, outputRoot] = process.argv.slice(2);
if (!atlas || !/^[a-z0-9_]+$/.test(family) || !outputRoot) {
  throw new Error('usage: node export-building-kit.js atlas.png family output-dir');
}
const ids = [
  'wall_nw', 'wall_ne', 'wall_outer_corner', 'wall_inner_corner',
  'window_nw', 'window_ne', 'door_nw', 'door_ne',
  'roof_nw', 'roof_ne', 'roof_outer_corner', 'roof_endcap',
  'stairs', 'foundation_corner', 'arcade_or_deck', 'support'
];

function isFringe(r, g, b) {
  return (r > 225 && g < 95 && b < 100) ||
    (r > 225 && g > 175 && b < 85 && r + g - 2 * b > 330);
}

(async () => {
  const { data, info } = await sharp(atlas).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const outDir = path.join(outputRoot, family);
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = { family, projection: '2:1 isometric visual source', atlasSourceSize: [width, height], runtimeIntegrated: false, assets: [] };
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const idx = row * 4 + col;
    const x0 = Math.floor(width * col / 4), x1 = Math.floor(width * (col + 1) / 4);
    const y0 = Math.floor(height * row / 4), y1 = Math.floor(height * (row + 1) / 4);
    const cw = x1 - x0, ch = y1 - y0, rgba = Buffer.alloc(cw * ch * 4);
    let minX = cw, minY = ch, maxX = -1, maxY = -1, painted = 0, removed = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const si = ((y0 + y) * width + x0 + x) * channels, di = (y * cw + x) * 4;
      const r = data[si], g = data[si + 1], b = data[si + 2], a = data[si + 3];
      const cleanAlpha = isFringe(r, g, b) ? 0 : a <= 10 ? 0 : a;
      if (cleanAlpha === 0 && a > 10) removed++;
      rgba[di] = r; rgba[di + 1] = g; rgba[di + 2] = b; rgba[di + 3] = cleanAlpha;
      if (cleanAlpha > 32) { painted++; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    }
    if (painted < cw * ch * .04 || painted > cw * ch * .90) throw new Error(`${family}/${ids[idx]} suspicious alpha coverage ${painted}/${cw * ch}`);
    const minimumWidth = ids[idx] === 'support' ? 70 : 90;
    if (maxX - minX < minimumWidth || maxY - minY < 55) throw new Error(`${family}/${ids[idx]} tiny sprite`);
    const pad = 7, left = Math.max(0, minX - pad), top = Math.max(0, minY - pad);
    const right = Math.min(cw, maxX + pad + 1), bottom = Math.min(ch, maxY + pad + 1);
    const output = path.join(outDir, ids[idx] + '.png');
    await sharp(rgba, { raw: { width: cw, height: ch, channels: 4 } })
      .extract({ left, top, width: right - left, height: bottom - top }).png().toFile(output);
    manifest.assets.push({ id: `${family}_${ids[idx]}`, file: `${family}/${ids[idx]}.png`, sourcePixels: [right - left, bottom - top],
      role: ids[idx], visualCameraChecked: true, alphaExportChecked: true, runtimeIntegrated: false,
      anchor: null, footprintTiles: null, collision: null, occlusion: null, removedFringePixels: removed });
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  process.stdout.write(`${family}: ${manifest.assets.length} sprites, source ${width}x${height}\n`);
})().catch(e => { console.error(e); process.exitCode = 1; });
