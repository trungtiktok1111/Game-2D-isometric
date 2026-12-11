(function () {
  // Quái vẽ bằng code (giả 3D): mỗi loài là một "kế hoạch thân" (quad, ape, serpent, worm, spider, scorpion, turtle, human, wisp, sword) + màu + chi tiết.
  // Đây là hình tạm để game chạy đủ 8 hướng x 4 khung; muốn thay bằng tranh vẽ tay thì làm theo README (assets/animals/<id>_run.webp + khai báo G.Data.PaintedAnimals).
  const G = globalThis.Game, C = G.CreatureArt = { CELL: 160, FRAMES: 4, FOOT_X: 80, FOOT_Y: 144, PLANS: ['quad', 'ape', 'serpent', 'worm', 'spider', 'scorpion', 'turtle', 'human', 'wisp', 'sword', 'bird', 'bat', 'insect', 'frog', 'crab', 'centipede', 'lizard', 'tree'] };
  const PI4 = Math.PI / 4;
  const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))), h = c => ('0' + f(c).toString(16)).slice(-2); return '#' + h(n >> 16) + h((n >> 8) & 255) + h(n & 255); };
  // ---- khung nhìn: hướng màn hình d (0=Đ,1=ĐN,2=N,…) -> hướng mặt đất; (u,v,z) -> điểm màn hình ----
  function view(d) {
    const phi = d * PI4, psi = Math.atan2(2 * Math.sin(phi), Math.cos(phi)), gx = Math.cos(psi), gy = Math.sin(psi);
    return { gx, gy, px: -gy, py: gx, pt: (u, v, z) => [u * gx + v * -gy, (u * gy + v * gx) * 0.5 - z], depth: (u, v, z) => (u * gy + v * gx) + z * 0.02, front: gy > -0.35 };
  }
  // ---- bộ vẽ: gom các mảnh rồi vẽ từ xa tới gần ----
  function Scene(ctx, V, outline) {
    const parts = [];
    const S = { ctx, V, outline: outline || '#1a1410' };
    // ellipsoid tâm (u,v,z), bán kính (a dọc thân, b ngang thân, c cao)
    S.blob = (u, v, z, a, b, c, col, o) => { o = o || {}; parts.push({ d: V.depth(u, v, z) + (o.bias || 0), f: () => {
      const A = [a * V.gx, a * V.gy * 0.5], B = [b * V.px, b * V.py * 0.5], Cz = [0, -c];
      const xx = A[0] * A[0] + B[0] * B[0] + Cz[0] * Cz[0], xy = A[0] * A[1] + B[0] * B[1] + Cz[0] * Cz[1], yy = A[1] * A[1] + B[1] * B[1] + Cz[1] * Cz[1];
      const tr = xx + yy, df = Math.sqrt(Math.max(0, (xx - yy) * (xx - yy) / 4 + xy * xy)), l1 = tr / 2 + df, l2 = Math.max(0.01, tr / 2 - df), rot = 0.5 * Math.atan2(2 * xy, xx - yy), [sx, sy] = V.pt(u, v, z);
      const r1 = Math.sqrt(l1), r2 = Math.sqrt(l2), g = ctx.createRadialGradient(sx - r1 * 0.3, sy - r2 * 0.4, 1, sx, sy, r1 * 1.05);
      g.addColorStop(0, mix(col, o.hi == null ? 0.28 : o.hi)); g.addColorStop(0.55, mix(col, 0)); g.addColorStop(1, mix(col, -0.38));
      ctx.beginPath(); ctx.ellipse(sx, sy, r1, r2, rot, 0, 6.2832); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = o.lw || 1.6; ctx.strokeStyle = o.line || S.outline; ctx.stroke();
    } }); };
    // đoạn thẳng có độ dày (chân, tay, đuôi, sừng) từ điểm 3D p tới q
    S.limb = (p, q, w, col, o) => { o = o || {}; parts.push({ d: V.depth((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2) + (o.bias || 0), f: () => {
      const a = V.pt(p[0], p[1], p[2]), b = V.pt(q[0], q[1], q[2]); ctx.lineCap = 'round';
      ctx.strokeStyle = o.line || S.outline; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = mix(col, 0); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = mix(col, 0.25); ctx.lineWidth = Math.max(1, w * 0.3); ctx.beginPath(); ctx.moveTo(a[0] - w * 0.15, a[1] - w * 0.15); ctx.lineTo(b[0] - w * 0.15, b[1] - w * 0.15); ctx.stroke();
    } }); };
    S.dot = (u, v, z, r, col, o) => { o = o || {}; parts.push({ d: V.depth(u, v, z) + (o.bias == null ? 0.5 : o.bias), f: () => { const [x, y] = V.pt(u, v, z); ctx.beginPath(); ctx.ellipse(x, y, r, o.ry || r, 0, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); } }); };
    S.poly = (pts, col, o) => { o = o || {}; const m = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]); parts.push({ d: V.depth(m[0], m[1], m[2]) + (o.bias || 0), f: () => {
      ctx.beginPath(); pts.forEach((p, i) => { const q = V.pt(p[0], p[1], p[2]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fillStyle = mix(col, 0); ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = S.outline; ctx.stroke(); } }); };
    S.flush = () => { parts.sort((p, q) => p.d - q.d); for (const p of parts) p.f(); };
    S.shadow = (a, b) => { ctx.beginPath(); ctx.ellipse(0, 0, a, b * 0.5, 0, 0, 6.2832); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill(); };
    return S;
  }
  const sw = (ph, k) => Math.sin(ph + k), lift = (ph, k) => Math.max(0, Math.cos(ph + k));
  const eyes = (S, u, z, sep, r, col) => { if (!S.V.front) return; for (const v of [-sep, sep]) S.dot(u, v, z, r, col || '#fff3a0', { bias: 2 }); };
  // ---- các kế hoạch thân ----
  const PLAN = {
    quad(S, L, ph) {
      const s = L.size || 1, bl = 34 * s * (L.len || 1), bh = 17 * s * (L.tall || 1), leg = 22 * s * (L.legs || 1), bob = Math.abs(Math.sin(ph)) * 2, z0 = leg + bh * 0.7 - bob, c = L.c, c2 = L.c2 || mix(c, 0.35);
      S.shadow(bl * 1.1, bl * 0.55);
      [[0.62, -1], [0.62, 1], [-0.62, -1], [-0.62, 1]].forEach(([k, side], i) => { const diag = (i === 0 || i === 3) ? 0 : Math.PI, x = bl * k + sw(ph, diag) * 9 * s, up = lift(ph, diag) * 5 * s; S.limb([bl * k * 0.9, side * bh * 0.7, z0 - bh * 0.2], [x, side * bh * 0.75, up], 7 * s * (L.thick || 1), side > 0 ? c : mix(c, -0.12)); });
      if (L.tail !== 'none') { const wag = Math.sin(ph * 2) * 4; if (L.tail === 'bushy') { S.blob(-bl - 12 * s, wag, z0 + 4 * s, 16 * s, 7 * s, 7 * s, c2); S.blob(-bl - 22 * s, wag * 1.6, z0 + 8 * s, 9 * s, 6 * s, 6 * s, L.tip || c2); } else S.limb([-bl * 0.9, 0, z0 + 2], [-bl - 16 * s, wag, z0 + (L.tail === 'up' ? 16 : 4) * s], 4 * s, c); }
      if (L.mane) S.blob(bl * 0.55, 0, z0 + bh * 0.6, 12 * s, bh * 0.75, bh * 0.7, L.mane);
      S.blob(0, 0, z0, bl, bh, bh, c);
      if (L.belly) S.blob(0, 0, z0 - bh * 0.35, bl * 0.8, bh * 0.8, bh * 0.6, L.belly, { bias: 0.1 });
      if (L.stripes) for (let i = -2; i <= 2; i++) S.poly([[i * bl * 0.3 - 2, -bh * 0.5, z0 + bh * 0.95], [i * bl * 0.3 + 2, -bh * 0.5, z0 + bh * 0.95], [i * bl * 0.3 + 3, bh * 0.5, z0 + bh * 0.95], [i * bl * 0.3 - 3, bh * 0.5, z0 + bh * 0.95]], L.stripes, { bias: 0.3 });
      if (L.spots) for (let i = 0; i < 7; i++) S.dot(-bl * 0.7 + i * bl * 0.23, ((i * 7) % 5 - 2) * bh * 0.25, z0 + bh * 0.9, 2.6 * s, L.spots, { bias: 0.3, ry: 1.6 * s });
      if (L.spikes) for (let i = -3; i <= 3; i++) S.poly([[i * bl * 0.28 - 3, 0, z0 + bh * 0.9], [i * bl * 0.28 + 3, 0, z0 + bh * 0.9], [i * bl * 0.28 - (L.spikeLean || 0), 0, z0 + bh * 0.9 + 11 * s]], L.spikes, { bias: 0.35 });
      // đầu
      const hx = bl * 0.95 + 6 * s, hz = z0 + bh * (L.head === 'horse' ? 1.2 : 0.55), hs = (L.headSize || 1) * s;
      S.limb([bl * 0.55, 0, z0 + bh * 0.2], [hx - 6 * s, 0, hz], 11 * s, c, { bias: 0.1 });
      S.blob(hx, 0, hz, 13 * hs, 11 * hs, 11 * hs, c, { bias: 0.4 });
      const sn = { canid: [9, 5, 5], boar: [10, 7, 6], cat: [5, 7, 6], goat: [9, 4.5, 5], horse: [15, 6, 6], sheep: [8, 5, 5], round: [4, 6, 6] }[L.head || 'canid'];
      S.blob(hx + 12 * hs, 0, hz - 3 * hs, sn[0] * hs, sn[1] * hs, sn[2] * hs, L.snout || c2, { bias: 0.5 });
      S.dot(hx + (12 + sn[0]) * hs, 0, hz - 2 * hs, 2.2 * hs, '#1a1010', { bias: 0.9 });
      if (L.tusks) for (const v of [-1, 1]) S.limb([hx + 14 * hs, v * 5 * hs, hz - 5 * hs], [hx + 20 * hs, v * 6 * hs, hz + 4 * hs], 3 * s, '#f2ead0', { bias: 0.8 });
      const ear = L.ears || 'point'; for (const v of [-1, 1]) { if (ear === 'long') S.blob(hx - 4 * hs, v * 9 * hs, hz + 9 * hs, 4 * hs, 3 * hs, 11 * hs, c2, { bias: 0.5 }); else if (ear === 'round') S.blob(hx - 3 * hs, v * 9 * hs, hz + 8 * hs, 4.5 * hs, 4.5 * hs, 4.5 * hs, c, { bias: 0.5 }); else if (ear === 'point') S.poly([[hx - 5 * hs, v * 5 * hs, hz + 8 * hs], [hx - 1 * hs, v * 9 * hs, hz + 9 * hs], [hx - 3 * hs, v * 8 * hs, hz + 17 * hs]], c, { bias: 0.5 }); }
      if (L.horns) for (const v of [-1, 1]) { const hc = L.hornCol || '#e8dcb0', b = [hx - 3 * hs, v * 5 * hs, hz + 9 * hs]; if (L.horns === 'curl') { S.limb(b, [hx - 8 * hs, v * 9 * hs, hz + 15 * hs], 4 * s, hc, { bias: 0.6 }); S.limb([hx - 8 * hs, v * 9 * hs, hz + 15 * hs], [hx - 2 * hs, v * 12 * hs, hz + 14 * hs], 3 * s, hc, { bias: 0.6 }); } else S.limb(b, [hx - 12 * hs, v * 6 * hs, hz + 25 * hs], 3.2 * s, hc, { bias: 0.6 }); }
      eyes(S, hx + 8 * hs, hz + 4 * hs, 6 * hs, 2 * hs, L.eye);
    },
    ape(S, L, ph) {
      const s = L.size || 1, c = L.c, face = L.c2 || '#d9b08c', bob = Math.abs(Math.sin(ph)) * 3, legH = 18 * s, tz = legH + 22 * s - bob;
      S.shadow(24 * s, 24 * s);
      for (const [side, dph] of [[-1, 0], [1, Math.PI]]) { S.limb([0, side * 7 * s, legH], [sw(ph, dph) * 7 * s, side * 8 * s, 0], 8 * s, c); S.limb([2 * s, side * 14 * s, tz + 14 * s], [sw(ph, dph + Math.PI) * 12 * s + 6 * s, side * 17 * s, tz - 18 * s], 6.5 * s, c); }
      if (L.tail) S.limb([-8 * s, 0, legH + 6 * s], [-26 * s, Math.sin(ph) * 5, legH + 22 * s], 3.5 * s, c);
      S.blob(0, 0, tz, 15 * s, 16 * s, 22 * s, c); S.blob(5 * s, 0, tz - 3 * s, 8 * s, 11 * s, 14 * s, L.belly || mix(c, 0.2), { bias: 0.2 });
      const hz = tz + 28 * s; S.blob(4 * s, 0, hz, 12 * s, 12 * s, 11 * s, c, { bias: 0.4 }); S.blob(10 * s, 0, hz - 1 * s, 7 * s, 9 * s, 8 * s, face, { bias: 0.6 });
      for (const v of [-1, 1]) S.blob(2 * s, v * 12 * s, hz, 3.5 * s, 3.5 * s, 4 * s, c, { bias: 0.5 });
      eyes(S, 14 * s, hz + 2 * s, 4 * s, 1.8 * s, L.eye || '#ffe070');
    },
    serpent(S, L, ph) {
      const s = L.size || 1, N = 18, len = 96 * s, r0 = 9.5 * s * (L.fat || 1), c = L.c, c2 = L.c2 || mix(c, 0.3);
      S.shadow(len * 0.45, 20 * s);
      for (let i = 0; i < N; i++) { const t = i / (N - 1), u = len * (t - 0.5), v = Math.sin(t * 7 - ph) * 11 * s * (0.35 + t), r = r0 * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.15) * 1.57 + 0.2)), head = t > 0.94;
        S.blob(u, v, r + 1, r * 1.1, r, r, i % 3 === 1 && L.band ? L.band : c, { bias: 0.02 * i, lw: 1.3 }); if (!head && i % 3 === 0) S.blob(u, v, r + 1, r * 0.5, r * 0.8, r * 0.9, c2, { bias: 0.02 * i + 0.01, hi: 0.1, lw: 0 }); }
      const hu = len * 0.52, hv = Math.sin(7 - ph) * 11 * s * 1.35; S.blob(hu + 5 * s, hv, r0 + 4 * s, 11 * s, 8.5 * s, 7 * s, c, { bias: 2 });
      if (L.hood) S.blob(hu - 3 * s, hv, r0 + 6 * s, 6 * s, 13 * s, 9 * s, L.hood, { bias: 1.8 });
      S.limb([hu + 14 * s, hv, r0 + 2 * s], [hu + 22 * s, hv + Math.sin(ph * 3) * 2, r0 + 2 * s], 1.8, '#d03040', { bias: 2 });
      eyes(S, hu + 10 * s, r0 + 7 * s, 5 * s, 1.8 * s, '#ffe040');
    },
    worm(S, L, ph) {
      const s = L.size || 1, N = 9, c = L.c, c2 = L.c2 || mix(c, 0.35); S.shadow(48 * s, 22 * s);
      for (let i = 0; i < N; i++) { const t = i / (N - 1), u = (t - 0.5) * 78 * s, hop = Math.max(0, Math.sin(ph * 2 - t * 4)) * 8 * s, r = (11 - 5 * Math.abs(t - 0.55)) * s; S.blob(u, Math.sin(t * 4 - ph) * 3 * s, r + hop, r * 1.15, r, r, i % 2 ? c : c2, { bias: 0.02 * i }); }
      for (const v of [-1, 1]) S.limb([46 * s, v * 5 * s, 9 * s], [58 * s, v * 12 * s, 11 * s], 4 * s, '#e8dcc0', { bias: 3 }); eyes(S, 46 * s, 14 * s, 4 * s, 1.8 * s, '#ff6040');
    },
    spider(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || mix(c, 0.3), z = 17 * s + Math.abs(Math.sin(ph * 2)) * 1.5; S.shadow(34 * s, 34 * s);
      for (let i = 0; i < 4; i++) for (const side of [-1, 1]) { const baseU = (i - 1.5) * 8 * s, dph = (i % 2 ? 0 : Math.PI) + (side > 0 ? 0 : Math.PI), kx = baseU + (i - 1.5) * 6 * s + sw(ph, dph) * 5 * s, fz = lift(ph, dph) * 4 * s;
        S.limb([baseU, side * 6 * s, z], [kx * 1.0, side * 24 * s, z + 14 * s], 3.4 * s, c); S.limb([kx, side * 24 * s, z + 14 * s], [baseU * 1.7 + sw(ph, dph) * 6 * s, side * 40 * s, fz], 2.8 * s, c); }
      S.blob(-14 * s, 0, z + 2 * s, 15 * s, 12 * s, 11 * s, c); if (L.mark) S.dot(-14 * s, 0, z + 12 * s, 4 * s, L.mark, { bias: 0.4, ry: 3 * s }); S.blob(8 * s, 0, z + 1 * s, 9 * s, 8 * s, 7 * s, c2, { bias: 0.3 });
      if (S.V.front) for (const [u, v, r] of [[15, -3, 1.9], [15, 3, 1.9], [13, -6, 1.4], [13, 6, 1.4]]) S.dot(u * s, v * s, z + 5 * s, r * s, '#ff3030', { bias: 2 });
    },
    scorpion(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || mix(c, 0.3), z = 10 * s; S.shadow(40 * s, 28 * s);
      for (let i = 0; i < 4; i++) for (const side of [-1, 1]) { const bu = (i - 1.5) * 8 * s, dph = (i % 2 ? 0 : Math.PI) + (side > 0 ? 0 : Math.PI); S.limb([bu, side * 6 * s, z + 3 * s], [bu + sw(ph, dph) * 4 * s, side * 22 * s, lift(ph, dph) * 3 * s], 3 * s, c2); }
      for (let i = 0; i < 5; i++) S.blob(-10 * s - i * 9 * s, 0, z + i * 2 * s, 8 * s, 7 * s - i * 0.4, 6 * s, c, { bias: -0.1 * i });
      S.blob(-10 * s - 5 * 9 * s, 0, z + 10 * s + 6 * s, 6 * s, 5 * s, 7 * s, c, { bias: -0.6 }); S.limb([-56 * s, 0, z + 14 * s], [-48 * s, 0, z + 24 * s], 3 * s, L.sting || '#ff5040', { bias: -0.7 });
      S.blob(0, 0, z + 3 * s, 16 * s, 13 * s, 8 * s, c, { bias: 0.2 });
      for (const side of [-1, 1]) { const w = Math.sin(ph * 2) * 2; S.limb([12 * s, side * 8 * s, z + 4 * s], [26 * s, side * 14 * s + w, z + 5 * s], 5 * s, c, { bias: 0.4 }); S.blob(31 * s, side * 15 * s + w, z + 5 * s, 8 * s, 5.5 * s, 4.5 * s, c2, { bias: 0.5 }); }
      eyes(S, 14 * s, z + 10 * s, 4 * s, 1.5 * s, '#ff6040');
    },
    turtle(S, L, ph) {
      const s = L.size || 1, c = L.c, sh = L.c2 || mix(c, -0.2), z = 17 * s + Math.abs(Math.sin(ph)) * 0.8; S.shadow(36 * s, 30 * s);
      [[0.55, -1], [0.55, 1], [-0.55, -1], [-0.55, 1]].forEach(([k, side], i) => { const dph = (i === 0 || i === 3) ? 0 : Math.PI; S.limb([k * 28 * s, side * 22 * s, z], [k * 30 * s + sw(ph, dph) * 4 * s, side * 26 * s, lift(ph, dph) * 2 * s], 11 * s, c); });
      S.limb([-26 * s, 0, z], [-38 * s, 0, z - 4 * s], 5 * s, c);
      S.blob(0, 0, z + 2 * s, 34 * s, 28 * s, 22 * s, sh, { hi: 0.2 });
      if (L.plates) for (const [u, v] of [[0, 0], [14, 0], [-14, 0], [0, 12], [0, -12], [12, 10], [12, -10], [-12, 10], [-12, -10]]) S.dot(u * s, v * s, z + 21 * s - Math.abs(u) * 0.15 * s, 3.4 * s, L.plates, { bias: 0.3, ry: 2.2 * s });
      S.limb([30 * s, 0, z + 2 * s], [46 * s, 0, z + 10 * s + Math.sin(ph) * 2], 9 * s, c, { bias: 0.1 }); S.blob(52 * s, 0, z + 12 * s + Math.sin(ph) * 2, 10 * s, 8 * s, 8 * s, c, { bias: 0.4 }); eyes(S, 57 * s, z + 15 * s, 5 * s, 1.7 * s, '#ffe070');
      if (L.moss) for (const [u, v] of [[-10, 8], [6, -10], [-18, -6]]) S.blob(u * s, v * s, z + 19 * s, 7 * s, 6 * s, 3 * s, L.moss, { bias: 0.35, lw: 0 });
    },
    human(S, L, ph) {
      const s = (L.size || 1) * (L.bulk || 1), h = L.size || 1, c = L.c, skin = L.skin || '#d8b08a', cloth2 = L.c2 || mix(c, -0.25), bob = Math.abs(Math.sin(ph)) * 2.5, legH = 22 * h, tz = legH + 17 * h - bob;
      S.shadow(20 * s, 20 * s);
      if (L.robe) S.blob(0, 0, legH * 0.9, 17 * s, 17 * s, legH, c); else for (const [side, dph] of [[-1, 0], [1, Math.PI]]) S.limb([0, side * 6 * s, legH], [sw(ph, dph) * 8 * h, side * 7 * s, lift(ph, dph) * 3], 8 * s, cloth2);
      for (const [side, dph] of [[-1, Math.PI], [1, 0]]) { const hand = [sw(ph, dph) * 9 * h + 5 * h, side * 17 * s, tz - 14 * h]; S.limb([0, side * 12 * s, tz + 9 * h], hand, 6.5 * s, L.robe ? c : skin); if (side === 1 && L.weapon) { const w = L.weapon, wc = L.wcol || '#c8d0d8'; if (w === 'blade') S.limb([hand[0], hand[1], hand[2]], [hand[0] + 24 * h, hand[1] + 6, hand[2] + 18 * h], 4 * h, wc, { bias: 0.8 }); else if (w === 'club') S.limb(hand, [hand[0] + 14 * h, hand[1], hand[2] + 20 * h], 7 * h, '#7a5030', { bias: 0.8 }); else if (w === 'spear') S.limb([hand[0] - 6 * h, hand[1], hand[2] - 8 * h], [hand[0] + 6 * h, hand[1], hand[2] + 46 * h], 2.8 * h, wc, { bias: 0.8 }); else if (w === 'dagger') S.limb(hand, [hand[0] + 12 * h, hand[1], hand[2] + 7 * h], 3.2 * h, wc, { bias: 0.8 }); } }
      S.blob(0, 0, tz, 12 * s, 16 * s, 19 * h, c);
      if (L.bandage) for (let i = -2; i <= 2; i++) S.poly([[-12 * s, -15 * s, tz + i * 6 * h], [12 * s, -15 * s, tz + i * 6 * h + 2], [12 * s, 15 * s, tz + i * 6 * h + 2], [-12 * s, 15 * s, tz + i * 6 * h]], L.bandage, { bias: 0.25 });
      if (L.belt) S.blob(0, 0, tz - 9 * h, 12.5 * s, 16.5 * s, 3 * h, L.belt, { bias: 0.15, lw: 1 });
      const hz = tz + 25 * h; S.blob(1 * s, 0, hz, 9.5 * s, 10 * s, 10 * h, skin, { bias: 0.5 });
      if (L.hat === 'straw') { S.blob(0, 0, hz + 7 * h, 18 * s, 18 * s, 4 * h, '#d8b858', { bias: 0.9 }); S.blob(0, 0, hz + 11 * h, 8 * s, 8 * s, 6 * h, '#e6c870', { bias: 0.95 }); }
      else if (L.hat === 'hood') S.blob(-1 * s, 0, hz + 1 * h, 11.5 * s, 12 * s, 12 * h, L.hatCol || cloth2, { bias: 0.9 });
      else if (L.hat === 'helm') { S.blob(0, 0, hz + 4 * h, 10.5 * s, 11 * s, 8 * h, L.hatCol || '#8890a0', { bias: 0.9 }); }
      else if (L.hair) S.blob(-3 * s, 0, hz + 3 * h, 9 * s, 10.5 * s, 9 * h, L.hair, { bias: 0.9, lw: 1 });
      if (L.horns) for (const v of [-1, 1]) S.limb([0, v * 7 * s, hz + 8 * h], [-3 * s, v * 12 * s, hz + 20 * h], 3.4 * h, '#e8dcb0', { bias: 1 });
      if (L.rocks) for (const [u, v, z, r] of [[-4, -17, tz + 8, 7], [-4, 17, tz + 10, 7], [6, 0, tz + 14, 6], [-6, 0, hz - 2, 5]]) S.blob(u * s, v * s, z, r * s, r * s, r * h, mix(L.c, 0.12), { bias: 0.7 });
      if (L.glow) S.dot(8 * s, 0, tz + 2 * h, 4 * s, L.glow, { bias: 0.9 });
      eyes(S, 9 * s, hz + 2 * h, 4.2 * s, 1.6 * s, L.eye || (L.glow || '#101010'));
    },
    wisp(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || '#ffe08a', hover = 32 * s + Math.sin(ph) * 4;
      S.shadow(20 * s, 20 * s);
      for (let i = 0; i < 5; i++) { const t = i / 4, a = ph * 1.5 + i * 1.3; S.blob(-14 * s * (1 + t) + Math.sin(a) * 4, Math.cos(a) * 9 * s, hover - 6 * s + t * 22 * s, 8 * s * (1 - t * 0.5), 7 * s * (1 - t * 0.4), 11 * s * (1 - t * 0.3), i % 2 ? c : c2, { bias: -0.2 * i, hi: 0.4 }); }
      S.blob(0, 0, hover, 17 * s, 15 * s, 19 * s, c, { hi: 0.4 }); S.blob(2 * s, 0, hover - 2 * s, 10 * s, 9 * s, 12 * s, c2, { bias: 0.2, hi: 0.3, lw: 0 }); eyes(S, 11 * s, hover + 4 * s, 5 * s, 2.6 * s, '#301000');
    },
    sword(S, L, ph) {
      const s = L.size || 1, c = L.c, hover = 40 * s + Math.sin(ph) * 5, tilt = Math.sin(ph * 0.5) * 6; S.shadow(14 * s, 14 * s);
      S.limb([0, 0, hover - 34 * s], [0, 0, hover + 34 * s + tilt * 0.2], 9 * s, c); S.limb([0, 0, hover - 36 * s], [0, 0, hover - 30 * s], 11 * s, L.c2 || '#e8e0f8', { bias: 0.3 });
      S.limb([0, -16 * s, hover - 24 * s], [0, 16 * s, hover - 24 * s], 5 * s, L.c2 || '#c8a8f8', { bias: 0.2 }); S.limb([0, 0, hover - 42 * s], [0, 0, hover - 58 * s], 6 * s, '#5a3a8a', { bias: 0.1 });
      S.dot(5 * s, 0, hover + 6 * s, 3 * s, L.eye || '#ff80ff', { bias: 2 }); for (const v of [-1, 1]) S.dot(0, v * 14 * s, hover - 24 * s, 2 * s, '#fff', { bias: 2 });
    },
    // chim: gà, cú, quạ, diều, hạc, phượng… (L.fly = bay lượn; L.owl = đầu tròn mắt to; L.neck, L.beak, L.crest, L.tailLen, L.wing)
    bird(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || mix(c, 0.3), fly = L.fly ? 1 : 0, legH = (L.legs || 1) * 13 * s, bl = 14 * s * (L.len || 1), bh = 10 * s * (L.fat || 1), bob = Math.abs(Math.sin(ph)) * (fly ? 5 : 2) * s;
      const z0 = fly ? 38 * s + Math.sin(ph) * 5 : legH + bh * 0.8 - bob, flap = Math.sin(ph) * (fly ? 1 : 0.35), ww = (L.wing || 1) * 24 * s;
      S.shadow(fly ? 24 * s : 14 * s, fly ? 20 * s : 10 * s);
      if (!fly) for (const [side, dph] of [[-1, 0], [1, Math.PI]]) { const f = [sw(ph, dph) * 5 * s, side * 4 * s, 0]; S.limb([0, side * 4 * s, z0 - bh * 0.4], [f[0], f[1], legH * 0.35], 2.6 * s, L.legCol || '#c89838'); S.limb([f[0], f[1], legH * 0.35], f, 2.4 * s, L.legCol || '#c89838'); S.limb(f, [f[0] + 6 * s, f[1], 0], 2.2 * s, L.legCol || '#c89838'); }
      const tl = (L.tailLen == null ? 1 : L.tailLen) * 18 * s; if (tl > 0) for (let i = -2; i <= 2; i++) S.limb([-bl * 0.8, i * 1.5 * s, z0], [-bl * 0.8 - tl, i * 4.5 * s, z0 + (L.tailUp || 0) * s + Math.sin(ph * 2 + i) * 1.5], 3.4 * s, i % 2 ? c2 : c, { bias: -0.2 });
      for (const side of [-1, 1]) { if (fly) { const wy = side * (bh + ww * (0.45 + 0.55 * Math.abs(flap))), wz = z0 + flap * ww * 0.8, rt = [3 * s, side * bh * 0.6, z0 + 2 * s]; S.poly([rt, [8 * s, wy * 0.55, (rt[2] + wz) / 2 + 3 * s], [-2 * s, wy, wz], [-12 * s * (L.wing || 1), wy * 0.7, wz - 3 * s], [-12 * s, side * bh * 0.8, z0 - 2 * s]], c2, { bias: 0.15 }); S.limb(rt, [-2 * s, wy, wz], 2.6 * s, c, { bias: 0.2 }); } else S.blob(-1 * s, side * bh * 0.95, z0 + 1 * s, 10 * s * (L.wing || 1), 2.4 * s, 6 * s, c2, { bias: 0.15 }); }
      S.blob(0, 0, z0, bl, bh, bh * (L.tall || 1), c); if (L.belly) S.blob(2 * s, 0, z0 - bh * 0.35, bl * 0.8, bh * 0.85, bh * 0.7, L.belly, { bias: 0.1 });
      const nk = (L.neck == null ? 1 : L.neck) * 12 * s, hx = bl * 0.8 + 4 * s, hz = z0 + bh * 0.5 + nk, hs = (L.owl ? 1.5 : 1) * (L.headSize || 1) * s;
      if (nk > 4 * s) S.limb([bl * 0.5, 0, z0 + bh * 0.3], [hx, 0, hz - 2 * s], 5.5 * s, L.neckCol || c, { bias: 0.15 }); S.blob(hx, 0, hz, 7 * hs, 6.5 * hs, 6.5 * hs, L.headCol || c, { bias: 0.4 });
      if (L.bald) S.blob(hx + 1 * s, 0, hz + 2 * s, 5 * s, 5 * s, 4 * s, L.bald, { bias: 0.45, lw: 0 });
      const bk = (L.beakLen || 1) * (L.owl ? 4 : 9) * s; if (L.owl) { for (const v of [-1, 1]) { S.blob(hx + 3 * hs, v * 4 * hs, hz + 1 * hs, 3 * hs, 3.6 * hs, 3.6 * hs, c2, { bias: 0.6 }); S.dot(hx + 6 * hs, v * 4 * hs, hz + 1 * hs, 2.4 * hs, L.eye || '#ffd820', { bias: 1.4 }); S.dot(hx + 6.5 * hs, v * 4 * hs, hz + 1 * hs, 1 * hs, '#101010', { bias: 1.5 }); } for (const v of [-1, 1]) S.poly([[hx - 2 * hs, v * 5 * hs, hz + 5 * hs], [hx - 3 * hs, v * 8 * hs, hz + 11 * hs], [hx + 1 * hs, v * 3 * hs, hz + 6 * hs]], c, { bias: 0.5 }); }
      S.poly([[hx + 6 * hs, -2.4 * s, hz - 1 * s], [hx + 6 * hs, 2.4 * s, hz - 1 * s], [hx + 6 * hs + bk, 0, hz - 2.5 * s - (L.hook || 0) * s]], L.beak || '#e8b030', { bias: 0.8 });
      if (L.crest) for (let i = 0; i < 3; i++) S.limb([hx - i * 2 * s, 0, hz + 5 * hs], [hx - i * 3.5 * s - 3 * s, 0, hz + 11 * hs + i * 2 * s], 2.8 * s, L.crest, { bias: 0.6 });
      if (!L.owl) eyes(S, hx + 4 * hs, hz + 2 * hs, 4.2 * hs, 1.5 * hs, L.eye || '#101010');
    },
    // dơi: thân nhỏ bay lượn, cánh màng lớn
    bat(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || mix(c, 0.25), z = 40 * s + Math.sin(ph) * 5, fl = Math.sin(ph), span = 40 * s; S.shadow(18 * s, 14 * s);
      for (const side of [-1, 1]) { const tip = [-6 * s, side * span * (0.55 + 0.45 * Math.abs(fl)), z + fl * 24 * s], mid = [2 * s, side * span * 0.55, z + fl * 14 * s + 5 * s]; S.poly([[4 * s, side * 5 * s, z + 4 * s], mid, tip, [-10 * s, side * span * 0.4, z + fl * 6 * s - 3 * s], [-16 * s, side * 6 * s, z - 6 * s]], c2, { bias: 0.1 }); S.limb([2 * s, side * 5 * s, z + 4 * s], mid, 2.4 * s, c, { bias: 0.15 }); S.limb(mid, tip, 2 * s, c, { bias: 0.15 }); }
      S.blob(-2 * s, 0, z, 11 * s, 7 * s, 8 * s, c); S.blob(10 * s, 0, z + 3 * s, 6.5 * s, 6 * s, 6 * s, c, { bias: 0.4 }); S.blob(14 * s, 0, z + 1 * s, 3 * s, 3.5 * s, 3 * s, L.snout || c2, { bias: 0.5 });
      for (const v of [-1, 1]) { S.poly([[8 * s, v * 3 * s, z + 7 * s], [6 * s, v * 6 * s, z + 16 * s], [11 * s, v * 5 * s, z + 8 * s]], c, { bias: 0.5 }); if (L.fang) S.limb([15 * s, v * 1.6 * s, z - 1 * s], [15 * s, v * 1.6 * s, z - 5 * s], 1.6 * s, '#fffbe8', { bias: 0.9 }); }
      eyes(S, 14 * s, z + 5 * s, 3 * s, 1.5 * s, L.eye || '#ff4040');
    },
    // côn trùng: kind = hopper | mantis | beetle | ant | dragonfly | butterfly | cicada
    insect(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || mix(c, 0.3), k = L.kind || 'beetle', fly = k === 'dragonfly' || k === 'butterfly', z = fly ? 34 * s + Math.sin(ph) * 4 : 12 * s + Math.abs(Math.sin(ph * 2)) * 1.2, fl = Math.sin(ph * 2);
      S.shadow(fly ? 16 * s : 20 * s, 14 * s);
      if (!fly && k !== 'mantis') for (let i = 0; i < 3; i++) for (const side of [-1, 1]) { const bu = (i - 1) * 7 * s, dph = (i % 2 ? 0 : Math.PI) + (side > 0 ? 0 : Math.PI), big = k === 'hopper' && i === 2, kn = [bu + sw(ph, dph) * 3 * s - (big ? 8 * s : 0), side * (14 + (big ? 3 : 0)) * s, z + (big ? 14 : 8) * s], ft = [bu + sw(ph, dph) * 5 * s - (big ? 4 * s : 0), side * 22 * s, 0]; S.limb([bu, side * 4 * s, z], kn, (big ? 4.2 : 2.6) * s, big ? c2 : c); S.limb(kn, ft, (big ? 2.6 : 2.2) * s, c); }
      if (k === 'mantis') { for (const i of [0, 1]) for (const side of [-1, 1]) { const dph = (i ? 0 : Math.PI) + (side > 0 ? 0 : Math.PI), bu = (i - 1) * 9 * s - 2 * s; S.limb([bu, side * 4 * s, z + 6 * s], [bu + sw(ph, dph) * 4 * s, side * 14 * s, z + 12 * s], 2.6 * s, c); S.limb([bu + sw(ph, dph) * 4 * s, side * 14 * s, z + 12 * s], [bu + sw(ph, dph) * 5 * s, side * 20 * s, 0], 2.2 * s, c); } }
      if (k === 'dragonfly') for (let i = 0; i < 7; i++) S.blob(-8 * s - i * 8 * s, 0, z + Math.sin(i * 0.4 + ph) * 1.5, 5.4 * s, 3.2 * s, 3.2 * s, i % 2 ? c2 : c, { bias: -0.1 * i });
      else if (k === 'butterfly') S.blob(-8 * s, 0, z, 9 * s, 2.6 * s, 2.6 * s, c, { bias: -0.1 });
      else if (k === 'mantis') { S.blob(-14 * s, 0, z + 6 * s, 16 * s, 5 * s, 5 * s, c, { bias: -0.1 }); S.limb([2 * s, 0, z + 8 * s], [10 * s, 0, z + 26 * s], 5 * s, c2, { bias: 0.1 }); }
      else S.blob(k === 'ant' ? -16 * s : -10 * s, 0, z + 3 * s, (k === 'ant' ? 13 : 12) * s, (k === 'hopper' ? 5 : 8.5) * s, (k === 'hopper' ? 5 : 7.5) * s, c, { bias: -0.05 });
      const tz = k === 'mantis' ? z + 28 * s : z + 3 * s, tu = k === 'mantis' ? 12 * s : 3 * s; if (k !== 'mantis') S.blob(tu, 0, tz, k === 'ant' ? 5.5 * s : 8 * s, 6 * s, 6 * s, c2, { bias: 0.1 });
      if (k === 'beetle') { S.blob(-4 * s, 0, z + 6 * s, 16 * s, 11 * s, 9 * s, c, { bias: 0.3, hi: 0.4 }); S.limb([-4 * s, 0, z + 14 * s], [-4 * s, 0, z - 1 * s], 1.2 * s, mix(c, -0.5), { bias: 0.35 }); }
      if (k === 'cicada') for (const side of [-1, 1]) S.blob(-6 * s, side * 6 * s, z + 8 * s, 15 * s, 4.5 * s, 3 * s, L.wing || '#dff0f0', { bias: 0.3 });
      if (fly) { const wn = k === 'butterfly' ? 1 : 0.6, wl = (k === 'butterfly' ? 22 : 24) * s; for (const [side, off] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { if (k === 'butterfly' && off) continue; const a = fl * wl * 0.55; S.poly([[1 * s - off * 8 * s, side * 2 * s, z + 2 * s], [10 * s * wn - off * 12 * s, side * wl * (0.8 + 0.2 * Math.abs(fl)), z + a + 6 * s], [-12 * s * wn - off * 10 * s, side * wl * (0.7 + 0.2 * Math.abs(fl)), z + a], [-6 * s, side * 3 * s, z + 1 * s]], off ? c2 : (L.wing || c2), { bias: 0.2 }); if (k === 'butterfly') S.dot(-1 * s, side * wl * 0.62, z + a + 3 * s, 4 * s, L.spot || c, { bias: 0.5 }); } }
      const hu = k === 'mantis' ? 18 * s : tu + 9 * s * (k === 'ant' ? 0.9 : 1), hz = k === 'mantis' ? tz + 6 * s : tz + 1 * s; S.blob(hu, 0, hz, 6 * s, 6.6 * s, 5.6 * s, c, { bias: 0.4 });
      if (k === 'mantis') for (const side of [-1, 1]) { const sc = [hu - 4 * s, side * 6 * s, tz - 6 * s]; S.limb([hu - 6 * s, side * 4 * s, tz + 2 * s], [hu + 12 * s, side * 6 * s, tz - 2 * s + Math.sin(ph) * 2 * s], 3 * s, c2, { bias: 0.5 }); S.limb([hu + 12 * s, side * 6 * s, tz - 2 * s], [hu + 20 * s, side * 4 * s, tz + 6 * s], 2.4 * s, L.blade || '#e8f0d8', { bias: 0.55 }); }
      if (k === 'beetle' && L.horn) S.limb([hu + 3 * s, 0, hz + 3 * s], [hu + 13 * s, 0, hz + 8 * s], 3.4 * s, mix(c, -0.3), { bias: 0.6 });
      for (const v of [-1, 1]) S.limb([hu + 4 * s, v * 2 * s, hz + 4 * s], [hu + 14 * s, v * 6 * s, hz + 10 * s + Math.sin(ph + v) * 2], 1.3 * s, '#2a2018', { bias: 0.6 });
      if (k === 'dragonfly' && L.proboscis) S.limb([hu + 5 * s, 0, hz - 1 * s], [hu + 16 * s, 0, hz - 4 * s], 1.6 * s, '#2a2018', { bias: 0.7 });
      eyes(S, hu + 4 * s, hz + 2 * s, 4.2 * s, k === 'dragonfly' ? 3 * s : 2 * s, L.eye || '#40e0a0');
    },
    // ếch/cóc: thân tròn, mắt lồi, chân sau gập (nhảy)
    frog(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || mix(c, 0.35), hop = Math.max(0, Math.sin(ph)) * 10 * s, zb = 8 * s + hop; S.shadow(22 * s, 20 * s);
      for (const side of [-1, 1]) { const th = [-10 * s, side * 19 * s, zb + 8 * s], ft = [-2 * s - Math.max(0, Math.sin(ph)) * 8 * s, side * 22 * s, hop * 0.4]; S.limb([-12 * s, side * 10 * s, zb], th, 7 * s, c); S.limb(th, ft, 4 * s, c, { bias: 0.1 }); S.limb(ft, [ft[0] + 8 * s, ft[1] + side * 4 * s, hop * 0.3], 2.6 * s, c2); S.limb([12 * s, side * 8 * s, zb + 2 * s], [18 * s, side * 12 * s, 0], 3.6 * s, c); S.limb([18 * s, side * 12 * s, 0], [23 * s, side * 15 * s, 0], 2.4 * s, c2); }
      S.blob(0, 0, zb + 3 * s, 20 * s, 15 * s, 12 * s, c); if (L.belly) S.blob(2 * s, 0, zb, 16 * s, 12 * s, 8 * s, L.belly, { bias: 0.1 });
      if (L.warts) for (let i = 0; i < 6; i++) S.dot((-12 + i * 4.5) * s, ((i * 5) % 7 - 3) * 3.2 * s, zb + 13 * s, 2.2 * s, L.warts, { bias: 0.3, ry: 1.5 * s }); if (L.stripe) S.poly([[-14 * s, -2 * s, zb + 13.5 * s], [-14 * s, 2 * s, zb + 13.5 * s], [14 * s, 2 * s, zb + 13.5 * s], [14 * s, -2 * s, zb + 13.5 * s]], L.stripe, { bias: 0.25 });
      S.blob(15 * s, 0, zb + 4 * s, 11 * s, 14 * s, 8 * s, c, { bias: 0.35 }); const sac = 1 + Math.sin(ph * 2) * 0.25; if (L.sac) S.blob(20 * s, 0, zb - 1 * s, 5 * s * sac, 7 * s * sac, 4 * s * sac, L.sac, { bias: 0.5 });
      for (const v of [-1, 1]) { S.blob(17 * s, v * 9 * s, zb + 12 * s, 4.4 * s, 4.4 * s, 4.4 * s, c2, { bias: 0.5 }); S.dot(20 * s, v * 9 * s, zb + 13 * s, 2.4 * s, L.eye || '#ffd830', { bias: 1.4 }); S.dot(21 * s, v * 9 * s, zb + 13 * s, 1.1 * s, '#101010', { bias: 1.5 }); }
    },
    // cua: thân dẹt, hai càng lớn, ba đôi chân bò ngang
    crab(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || mix(c, 0.3), z = 11 * s + Math.abs(Math.sin(ph * 2)) * 1; S.shadow(34 * s, 30 * s);
      for (let i = 0; i < 3; i++) for (const side of [-1, 1]) { const bu = (i - 1) * 8 * s, dph = (i % 2 ? 0 : Math.PI) + (side > 0 ? 0 : Math.PI), kn = [bu + sw(ph, dph) * 3 * s, side * 24 * s, z + 8 * s], ft = [bu * 1.2 + sw(ph, dph) * 5 * s, side * 34 * s, 0]; S.limb([bu, side * 12 * s, z], kn, 3.4 * s, c); S.limb(kn, ft, 2.8 * s, c2); }
      S.blob(0, 0, z + 2 * s, 17 * s, 25 * s, 9 * s, c, { hi: 0.35 }); if (L.mark) for (const v of [-1, 1]) S.dot(4 * s, v * 8 * s, z + 10 * s, 3.2 * s, L.mark, { bias: 0.3, ry: 2.2 * s });
      for (const side of [-1, 1]) { const w = Math.sin(ph * 2 + side) * 3 * s, el = [16 * s, side * 22 * s + w, z + 6 * s], hd = [28 * s, side * 24 * s + w, z + 8 * s]; S.limb([8 * s, side * 17 * s, z + 3 * s], el, 5.4 * s, c, { bias: 0.3 }); S.limb(el, hd, 5 * s, c, { bias: 0.35 }); S.blob(hd[0] + 4 * s, hd[1], hd[2], 9 * s, 7 * s, 5 * s, c2, { bias: 0.5 }); S.limb([hd[0] + 8 * s, hd[1] - side * 3 * s, hd[2] + 2 * s], [hd[0] + 16 * s, hd[1] - side * 7 * s, hd[2] + 5 * s], 3.4 * s, c2, { bias: 0.55 }); S.limb([hd[0] + 8 * s, hd[1] + side * 3 * s, hd[2] - 1 * s], [hd[0] + 16 * s, hd[1] + side * 7 * s, hd[2] - 2 * s], 3 * s, c2, { bias: 0.55 }); }
      for (const v of [-1, 1]) { S.limb([14 * s, v * 6 * s, z + 8 * s], [16 * s, v * 6 * s, z + 17 * s], 1.6 * s, '#3a2a20', { bias: 0.6 }); S.dot(16 * s, v * 6 * s, z + 18 * s, 2.4 * s, L.eye || '#101010', { bias: 1.4 }); }
    },
    // rết: thân nhiều đốt, mỗi đốt một đôi chân
    centipede(S, L, ph) {
      const s = L.size || 1, N = 13, c = L.c, c2 = L.c2 || mix(c, 0.3), len = 100 * s; S.shadow(len * 0.45, 18 * s);
      for (let i = 0; i < N; i++) { const t = i / (N - 1), u = len * (t - 0.5), v = Math.sin(t * 6 - ph * 1.2) * 8 * s, r = (7.4 - Math.abs(t - 0.4) * 5) * s; for (const side of [-1, 1]) { const dph = i * 0.9 + (side > 0 ? 0 : Math.PI); S.limb([u, v + side * r * 0.8, r + 2 * s], [u + sw(ph, dph) * 4 * s, v + side * (r + 10 * s), 0], 2 * s, L.legCol || '#e0a040', { bias: 0.02 * i }); } S.blob(u, v, r + 2 * s, r * 1.15, r * 1.05, r * 0.95, i % 2 ? c2 : c, { bias: 0.02 * i, lw: 1.3 }); }
      const hu = len * 0.55, hv = Math.sin(6 * 1.05 - ph * 1.2) * 8 * s; S.blob(hu, hv, 8 * s, 8 * s, 7.4 * s, 6.4 * s, L.head || c2, { bias: 2 });
      for (const v of [-1, 1]) { S.limb([hu + 6 * s, hv + v * 2 * s, 8 * s], [hu + 15 * s, hv + v * 8 * s, 10 * s + Math.sin(ph + v) * 3 * s], 1.6 * s, '#2a2018', { bias: 2 }); S.limb([hu + 7 * s, hv + v * 3 * s, 4 * s], [hu + 12 * s, hv + v * 1 * s, 3 * s], 2.6 * s, L.fang || '#fff0c0', { bias: 2.1 }); }
      eyes(S, hu + 6 * s, 11 * s, 3.4 * s, 1.5 * s, L.eye || '#ff4040');
    },
    // thằn lằn/cá sấu: thân dài sát đất, chân bò ngang, đuôi dài
    lizard(S, L, ph) {
      const s = L.size || 1, c = L.c, c2 = L.c2 || mix(c, 0.3), bl = 32 * s, z = 10 * s + Math.abs(Math.sin(ph * 2)) * 0.8; S.shadow(bl * 1.5, 18 * s);
      [[0.6, -1], [0.6, 1], [-0.55, -1], [-0.55, 1]].forEach(([k, side], i) => { const dph = (i === 0 || i === 3) ? 0 : Math.PI, kn = [bl * k + sw(ph, dph) * 5 * s, side * 17 * s, z + 3 * s], ft = [bl * k + sw(ph, dph) * 7 * s, side * 20 * s, 0]; S.limb([bl * k, side * 7 * s, z], kn, 4.6 * s, c); S.limb(kn, ft, 3.6 * s, c2); });
      for (let i = 1; i <= 7; i++) { const t = i / 7; S.blob(-bl - t * 52 * s * (L.tail || 1) * 0.8, Math.sin(ph * 1.6 - t * 3) * 7 * s * t, z - t * 2 * s, 12 * s * (1 - t * 0.8), 7.4 * s * (1 - t * 0.85), 6.4 * s * (1 - t * 0.85), c, { bias: -0.05 * i, lw: 1.3 }); }
      S.blob(0, 0, z, bl, 10 * s, 8 * s, c); if (L.belly) S.blob(0, 0, z - 3 * s, bl * 0.85, 8 * s, 5 * s, L.belly, { bias: 0.1 }); if (L.stripe) S.poly([[-bl * 0.8, -1.5 * s, z + 8 * s], [-bl * 0.8, 1.5 * s, z + 8 * s], [bl * 0.7, 1.5 * s, z + 8 * s], [bl * 0.7, -1.5 * s, z + 8 * s]], L.stripe, { bias: 0.25 });
      if (L.spikes) for (let i = -4; i <= 4; i++) S.poly([[i * bl * 0.2 - 3 * s, 0, z + 8 * s], [i * bl * 0.2 + 3 * s, 0, z + 8 * s], [i * bl * 0.2, 0, z + 8 * s + 9 * s]], L.spikes, { bias: 0.3 });
      const jaw = (L.jaw || 1) * 11 * s, hx = bl + 6 * s; S.blob(hx, 0, z + 1 * s, 9 * s, 8 * s, 6.5 * s, c, { bias: 0.4 }); S.blob(hx + 9 * s + jaw * 0.4, 0, z - 1 * s, 4 * s + jaw * 0.7, 5 * s, 4 * s, c2, { bias: 0.5 });
      for (const v of [-1, 1]) { S.blob(hx + 3 * s, v * 5 * s, z + 6 * s, 3 * s, 3 * s, 3 * s, c, { bias: 0.55 }); S.dot(hx + 4 * s, v * 5 * s, z + 7 * s, 1.5 * s, L.eye || '#ffd030', { bias: 1.4 }); }
      if (L.teeth) for (const v of [-1, 1]) for (let i = 0; i < 3; i++) S.poly([[hx + (10 + i * 3.5) * s, v * 3.8 * s, z - 3 * s], [hx + (12 + i * 3.5) * s, v * 3.8 * s, z - 3 * s], [hx + (11 + i * 3.5) * s, v * 3.8 * s, z - 6 * s]], '#fffbe8', { bias: 0.6 });
    },
    // cây thành tinh: thân gỗ, rễ làm chân, cành làm tay, tán lá trên đầu
    tree(S, L, ph) {
      const s = L.size || 1, c = L.c, bark = L.c2 || mix(c, -0.25), leaf = L.leaf || '#4a9a3a', legH = 16 * s, bob = Math.abs(Math.sin(ph)) * 2 * s, tz = legH + 26 * s - bob; S.shadow(26 * s, 26 * s);
      for (const [side, dph] of [[-1, 0], [1, Math.PI]]) { S.limb([0, side * 6 * s, legH], [sw(ph, dph) * 7 * s, side * 10 * s, 0], 8 * s, bark); S.limb([sw(ph, dph) * 7 * s, side * 10 * s, 1], [sw(ph, dph) * 7 * s + 7 * s, side * 15 * s, 0], 3.2 * s, bark); }
      for (const [side, dph] of [[-1, Math.PI], [1, 0]]) { const el = [sw(ph, dph) * 6 * s + 4 * s, side * 24 * s, tz - 2 * s], hd = [sw(ph, dph) * 8 * s + 10 * s, side * 30 * s, tz + 10 * s]; S.limb([0, side * 11 * s, tz + 14 * s], el, 6 * s, c); S.limb(el, hd, 4.6 * s, c); for (const [du, dz] of [[6, 6], [2, 11], [-3, 6]]) S.limb(hd, [hd[0] + du * s, hd[1] + side * 3 * s, hd[2] + dz * s], 2 * s, bark); S.blob(hd[0] + 1 * s, hd[1] + side * 2 * s, hd[2] + 9 * s, 4 * s, 4 * s, 3.4 * s, leaf, { bias: 0.4, lw: 1 }); }
      S.blob(0, 0, tz, 13 * s, 16 * s, 25 * s, c); for (const dz of [-14, 0, 12]) S.limb([6 * s, -8 * s, tz + dz * s], [6 * s, 8 * s, tz + (dz - 3) * s], 1.4 * s, bark, { bias: 0.3 });
      if (L.fruit) for (const [u, v, z] of [[8, -9, 12], [9, 8, 2], [8, 0, -10]]) S.dot(u * s, v * s, tz + z * s, 3.4 * s, L.fruit, { bias: 0.4 });
      const hz = tz + 30 * s; S.blob(2 * s, 0, hz, 12 * s, 11 * s, 11 * s, c, { bias: 0.4 });
      for (const [u, v, z, r] of [[-2, -8, 10, 10], [-2, 8, 10, 10], [0, 0, 16, 12], [-6, 0, 8, 9], [4, -4, 15, 8], [4, 4, 15, 8]]) S.blob(u * s, v * s, hz + z * s, r * s, r * s, r * 0.85 * s, leaf, { bias: 0.9 + z * 0.01, lw: 1.2 });
      eyes(S, 13 * s, hz + 2 * s, 4.4 * s, 2.2 * s, L.eye || '#ffe040'); if (S.V.front) S.dot(13 * s, 0, hz - 5 * s, 2.6 * s, '#2a1a10', { bias: 1.4, ry: 1.2 * s });
    },
  };
  // vẽ một ô: hướng d (0..7), khung f (0..3). Gốc toạ độ là chân (đã tịnh tiến sẵn).
  C.drawCell = function (ctx, look, d, f) {
    const V = view(d), S = Scene(ctx, V), ph = f / C.FRAMES * Math.PI * 2; ctx.save(); ctx.translate(C.FOOT_X, C.FOOT_Y - 12); ctx.scale(0.84, 0.84); ctx.lineJoin = 'round';
    PLAN[look.plan](S, look, ph); S.flush(); ctx.restore();
  };
  C.atlas = function (look) { const cv = document.createElement('canvas'); cv.width = C.CELL * C.FRAMES; cv.height = C.CELL * 8; const x = cv.getContext('2d'); for (let d = 0; d < 8; d++) for (let f = 0; f < C.FRAMES; f++) { x.save(); x.translate(f * C.CELL, d * C.CELL); x.beginPath(); x.rect(0, 0, C.CELL, C.CELL); x.clip(); C.drawCell(x, look, d, f); x.restore(); } return cv; };
})();
