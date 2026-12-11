(function () {
  // Horse and rider share one 8-direction coordinate system and a common hoof pivot.
  const G = globalThis.Game, M = G.MountSprites = {};
  const CELL = 192, FOOT_X = 96, FOOT_Y = 178, SCALE = .43, FPS = 11, SEATED_FPS = 14;
  const coats = ['ngua_xich_tho', 'ngua_bach_long'];
  const images = {};
  const seated = {};
  const seatedFiles = { rust: 'caibang_nam_rust_gallop_v2', green: 'caibang_nam_green_seated' };
  const hash = s => { let h = 7; for (const ch of s || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const mountId = e => {
    const item = e.equipment && e.equipment.mount;
    const id = typeof item === 'string' ? item : item && item.id;
    return coats.includes(id) ? id : e.isPlayer ? coats[0] : coats[hash(e.name) % coats.length];
  };
  M.load = function (id) {
    if (images[id] !== undefined || typeof Image === 'undefined') return;
    images[id] = null;
    const im = new Image();
    im.onload = () => { images[id] = im; };
    im.onerror = () => { images[id] = false; };
    im.src = `assets/mounts/${id}_run.webp`;
  };
  M.preload = () => coats.forEach(M.load);
  M.ready = id => !!images[id];
  M._inject = (id, image) => { images[id] = image; }; // render test
  M.loadSeated = function (variant) {
    if (!seatedFiles[variant] || seated[variant] !== undefined || typeof Image === 'undefined') return;
    seated[variant] = null;
    const im = new Image();
    im.onload = () => { seated[variant] = im; };
    im.onerror = () => { seated[variant] = false; };
    im.src = `assets/mounts/${seatedFiles[variant]}.webp?v=gallop8v2`;
  };
  M._injectSeated = (variant, image) => { seated[variant] = image; }; // render test

  function leg(ctx, seatX, dir, look, bob, near) {
    const front = dir === 2 || dir === 6;
    const side = dir === 0 || dir === 1 || dir === 7 ? 1 : -1;
    const sign = front ? (near ? 1 : -1) : side;
    const x0 = seatX + (front ? sign * 5 : (near ? sign * 3 : -sign * 2));
    const kneeX = x0 + sign * (front ? 7 : 11), footX = kneeX - sign * (front ? 0 : 4);
    const y0 = -37 + bob, kneeY = -27 + bob, footY = -16 + bob;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(30,20,16,.65)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke();
    ctx.strokeStyle = look.robe || '#4a4150'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(kneeX, kneeY); ctx.stroke();
    ctx.strokeStyle = look.boots || '#30251d'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke();
    ctx.fillStyle = look.boots || '#30251d';
    ctx.beginPath(); ctx.ellipse(footX + sign * 2, footY + 1, 4.4, 2.5, sign * .2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Caller has translated to the actor's ground point, with no mirror transform.
  // Only the rider torso is taken from an idle outfit sprite; legs are bent at
  // the saddle rather than displaying the original full standing pose.
  M.draw = function (ctx, e, skin, look, dir, st, t, view) {
    const id = mountId(e);
    const moving = st.name === 'walk' && e.path && e.path.length > 0;
    const frame = moving ? Math.floor(t * FPS) % 4 : 2;
    const row = ((dir % 8) + 8) % 8;
    // Complete painted horse-and-rider frames. The legs straddle the saddle
    // in the artwork itself; no standing torso, clip, or generated limb joins.
    if (skin === 'caibang_nam' && id === 'ngua_xich_tho') {
      const variant = e.look && e.look.mountedOutfit === 'green' ? 'green' : 'rust';
      M.loadSeated(variant);
      const painted = seated[variant];
      if (painted) {
        const paintedFrame = moving ? Math.floor(t * SEATED_FPS) % 8 : 0;
        ctx.drawImage(painted, paintedFrame * CELL, row * CELL, CELL, CELL,
          -FOOT_X * SCALE, -FOOT_Y * SCALE, CELL * SCALE, CELL * SCALE);
        return true;
      }
    }
    M.load(id);
    const im = images[id];
    if (!im) return false;
    const seatX = [-7, -4, 0, 4, 7, 4, 0, -4][row];
    const bob = moving ? [-.8, .6, -.4, .8][frame] : Math.sin(t * 2) * .35;
    ctx.save();
    leg(ctx, seatX, row, look, bob, false);
    ctx.drawImage(im, frame * CELL, row * CELL, CELL, CELL,
      -FOOT_X * SCALE, -FOOT_Y * SCALE, CELL * SCALE, CELL * SCALE);
    if (skin) {
      ctx.save();
      ctx.translate(seatX, -9 + bob);
      ctx.beginPath(); ctx.rect(-42, -92, 84, 65); ctx.clip();
      const pose = G.Sprites.pose({ name: 'idle', p: 0 }, row, t, skin);
      G.Sprites.draw(ctx, skin, row, pose, { lift: 0 });
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(seatX, -23 + bob); ctx.scale(view.flip, 1);
      G.Figure.human(ctx, Object.assign({}, look, { mounted: true, weapon: 'none' }), view,
        { name: 'idle', p: 0 }, t);
      ctx.restore();
    }
    leg(ctx, seatX, row, look, bob, true);
    ctx.restore();
    return true;
  };
  M.preload();
  M.loadSeated('rust');
  M.loadSeated('green');
})();
