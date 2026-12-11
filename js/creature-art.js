(function () {
  // Quái vẽ bằng code (giả 3D): mỗi loài là một "kế hoạch thân" (quad, ape, serpent, worm, spider, scorpion, turtle, human, wisp, sword) + màu + chi tiết.
  // Đây là hình tạm để game chạy đủ 8 hướng x 4 khung; muốn thay bằng tranh vẽ tay thì làm theo README (assets/animals/<id>_run.webp + khai báo G.Data.PaintedAnimals).
  const G = globalThis.Game, C = G.CreatureArt = { CELL: 160, FRAMES: 4, FOOT_X: 80, FOOT_Y: 144, PLANS: ['quad', 'ape', 'serpent', 'worm', 'spider', 'scorpion', 'turtle', 'human', 'wisp', 'sword'] };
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
  };
  // vẽ một ô: hướng d (0..7), khung f (0..3). Gốc toạ độ là chân (đã tịnh tiến sẵn).
  C.drawCell = function (ctx, look, d, f) {
    const V = view(d), S = Scene(ctx, V), ph = f / C.FRAMES * Math.PI * 2; ctx.save(); ctx.translate(C.FOOT_X, C.FOOT_Y - 12); ctx.scale(0.84, 0.84); ctx.lineJoin = 'round';
    PLAN[look.plan](S, look, ph); S.flush(); ctx.restore();
  };
  C.atlas = function (look) { const cv = document.createElement('canvas'); cv.width = C.CELL * C.FRAMES; cv.height = C.CELL * 8; const x = cv.getContext('2d'); for (let d = 0; d < 8; d++) for (let f = 0; f < C.FRAMES; f++) { x.save(); x.translate(f * C.CELL, d * C.CELL); x.beginPath(); x.rect(0, 0, C.CELL, C.CELL); x.clip(); C.drawCell(x, look, d, f); x.restore(); } return cv; };
})();
