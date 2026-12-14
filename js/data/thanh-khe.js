(function () {
  // Thanh Khê Trấn 288×288 — trấn chợ chân núi Nga Mi, khí hậu ôn hòa: suối Thanh Khê 4 ô chảy bắc–nam xuyên giữa trấn,
  // phố chợ lát đá ở bờ tây (một hàng sạp nhìn ra phố, nhà phố hai tầng phía sau), xóm nghề ở bờ đông, ao sen và đình trà bên suối.
  // Ra Thanh Thành ở tây, Đế Đô ở nam (địa đồ: trấn nằm đông bắc Đế Đô), Tịnh Liên Am ở đông. Chỉ nhà mái ngói, tre trúc, chè, dâu; không đá núi, không cây vùng khác.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data, Maps = D.Maps;
  if (!K || !Maps.lang_truc_lam) return;
  const M = PL.MAT, ok = K.ok, N = 288, ID = 'lang_truc_lam', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'tran', theme: 'grass', seed: 7403, base: M.grass }), rs = PL.rngf(7403 + 7919);
  const SAFE = { x0: 92, y0: 74, x1: 206, y1: 214 }, ST = { x0: 140, x1: 145 }, MAIN = [144, 148], PQ = { x0: 112, y0: 128, x1: 139, y1: 164 };
  const band = y => { const c = y >= 46 && y <= 242 ? 150 : 150 + Math.round(10 * (1 - Math.cos((y < 46 ? 46 - y : y - 242) / 26))); return [c - 2, c + 1]; };   // suối: thẳng trong trấn, uốn khúc ngoài đồng
  const ZN = { A: 'Đồi chè', B: 'Vườn trúc tây', C: 'Bãi dâu nam', D: 'Khe liễu đông', E: 'Rừng tre bắc', F: 'Rừng mộc hương', G: 'Rừng tre già', H: 'Lối lên Nga Mi' };
  const zoneOf = (x, y) => {
    if (x >= SAFE.x0 && x <= SAFE.x1 && y >= SAFE.y0 && y <= SAFE.y1) return 'c';
    const dx = Math.max(SAFE.x0 - x, x - SAFE.x1, 0), dy = Math.max(SAFE.y0 - y, y - SAFE.y1, 0), far = Math.max(dx, dy) > 40;
    if (dy >= dx) return y < SAFE.y0 ? (far ? 'E' : 'A') : (far ? 'G' : 'C'); return x < SAFE.x0 ? (far ? 'F' : 'B') : (far ? 'H' : 'D');
  };
  const P = K.plan(N, zoneOf), { fill, road, at } = P;
  for (let y = 0; y < N; y++) { const [a, b] = band(y); fill(a, y, b, y, 'w'); }
  fill(ST.x1 + 1, SAFE.y0, 147, SAFE.y1, 'h'); fill(152, SAFE.y0, 154, SAFE.y1, 'h');   // bờ đất hai bên suối trong trấn
  fill(157, 124, 171, 137, 'w');                                                      // ao sen bờ đông
  road(0, MAIN[0], N - 1, MAIN[1]); road(118, SAFE.y1, 121, N - 1); road(ST.x0, 28, ST.x1, SAFE.y0);   // đường cái tây–đông, đường nam về Đế Đô, lối bắc lên đồi chè
  for (const y of [SAFE.y0, 96, 190, SAFE.y1 - 2]) road(SAFE.x0, y, SAFE.x1, y + 2); for (const x of [SAFE.x0, SAFE.x1 - 2, 109]) road(x, SAFE.y0, x + 2, SAFE.y1);   // vành trấn, hai ngõ ngang, ngõ cạnh sân
  road(46, 28, 252, 30); road(46, 258, 252, 260); road(46, 28, 48, 260); road(250, 28, 252, 260);   // đường vòng ngoài qua các bãi săn
  P.stone(PQ.x0, PQ.y0, PQ.x1, PQ.y1); P.stone(ST.x0, SAFE.y0, ST.x1, SAFE.y1);
  K.paint(p, P);
  const br = K.bridges(p, P, band, 0, N - 1);
  // --- bờ tây: phố chợ. Mỗi khối: dải sạp sát phố (quầy nhìn ra phố), lối sau sạp, rồi các dãy nhà quay ra lối
  const MK = ok(['m21_sap_tra', 'm21_sap_dau', 'm21_sap_do_ngot', 'm21_sap_long_den', 'm20_sap_bat_dia', 'm21_quan_mi', 'm20_sap_do_an']);
  const W = [[77, 95], [99, 127], [165, 189], [193, 211]], stallsAt = (y0, y1, kinds) => { for (let y = y0; y <= y1; y++) for (let x = 134; x <= 139; x++) { p.ground[y][x] = M.grass; p.occ[y][x] = 0; } const s = K.stalls(p, kinds, 139, y0 + 1, y1 - 1); for (let y = y0; y <= y1; y++) for (let x = 134; x <= 139; x++) if (p.occ[y][x] === 0) p.occ[y][x] = 2; return s; };
  let mi = 0; const mk = () => MK.slice(mi).concat(MK.slice(0, mi++));
  K.block(p, [112, 77, 133, 95], 'R', { rows: [ok(['pc_01'])] }); stallsAt(77, 95, mk());
  K.block(p, [95, 99, 133, 120], 'R', { rows: [ok(['pc_01']), ok(['m22_nha_khach'])] }); K.block(p, [118, 121, 133, 127], 'L', { rows: [ok(['m21_khach_diem'])], edge: true }); stallsAt(99, 120, mk());   // khách điếm quay mặt ra sân bến
  K.block(p, [112, 165, 133, 189], 'R', { rows: [ok(['pc_01']), ok(['m22_nha_khach'])] }); stallsAt(165, 189, ok(['m20_sap_tra_kho', 'm21_sap_tra']));   // dãy hiệu thuốc
  K.block(p, [112, 193, 133, 211], 'R', { rows: [ok(['m22_nha_khach']), ok(['pc_01'])] }); stallsAt(193, 211, mk());
  for (const [y0, y1] of [[77, 95], [165, 189], [193, 211]]) K.block(p, [95, y0, 108, y1], 'R', { rows: [ok(['pc_01', 'm22_nha_khach'])], edge: true });   // dãy sát ngõ cạnh sân
  for (const [y0, y1] of [[128, 143], [149, 164]]) K.block(p, [95, y0, 108, y1], 'R', { rows: [ok(['m22_nha_khach', 'pc_01'])], edge: true });
  // --- sân bến: giếng, đèn đá, NPC dịch vụ; tạp hóa (nhà phố lớn) và lò rèn quanh sân
  for (const [k, x, y] of [['kt1_gieng_da', 124, 134], ['m22_den_da', PQ.x0 + 1, PQ.y0 + 1], ['m22_den_da', PQ.x1 - 1, PQ.y0 + 1], ['m22_den_da', PQ.x0 + 1, PQ.y1 - 1], ['m22_den_da', PQ.x1 - 1, PQ.y1 - 1]]) K.spot(p, k, x, y);
  // --- bờ đông: xóm nghề (xưởng đèn, xưởng ép dầu, lò), cửa quay ra vành đông; ao sen với đình trà và chòi tre
  K.block(p, [155, 77, 203, 95], 'R', { rows: [ok(['m21_xuong_den']), ok(['m21_xuong_ep'])], gap: 5 });
  K.block(p, [155, 99, 203, 121], 'R', { rows: [ok(['m21_xuong_ep', 'm21_xuong_den']), ok(['m22_nha_khach'])], gap: 5 });
  K.block(p, [176, 124, 203, 143], 'R', { rows: [ok(['m22_nha_khach'])] });
  K.block(p, [155, 149, 203, 189], 'R', { rows: [ok(['m20_lo_gom', 'm21_xuong_den']), ok(['m21_xuong_ep']), ok(['m22_nha_khach'])], gap: 5 });
  K.block(p, [155, 193, 203, 211], 'R', { rows: [ok(['m21_xuong_den', 'm22_nha_khach'])], gap: 5 });
  for (let y = 122; y <= 143; y++) for (let x = 155; x <= 175; x++) if (at(x, y) !== 'w' && p.occ[y][x] === 2 && at(x, y) === 'c') p.occ[y][x] = 0;
  K.spot(p, 'm21_dinh_nghi', 162, 139); K.spot(p, 'rt_choi_tre', 172, 127);
  for (let i = 0; i < 18; i++) K.raw(p, 'm23_luc_binh', 158 + Math.floor(rs() * 13), 125 + Math.floor(rs() * 12), { fp: 0 });
  p.npc('chuong_quay', 136, 160); p.npc('thuong_nhan', 136, 131); p.npc('tho_ren', 152, 157); p.npc('ruong_chua_do', 120, 140);
  // --- vùng săn
  const ZONE = {
    A: { lv: [1, 2], trees: ok(['m22_hoa_cuc', 'dq_bo_co_hoa_dai']), dens: 0.004 },
    B: { lv: [2, 3], trees: ok(['kt2_bui_truc', 'm20_khom_truc', 'm22_khom_truc', 'rt_bui_truc']), dens: 0.05 },
    C: { lv: [3, 4], trees: ok(['m20_cay_dau', 'm21_cay_dau_qua', 'dq_bo_co_hoa_dai']), dens: 0.05 },
    D: { lv: [4, 5], trees: ok(['kt2_cay_lieu', 'm21_cay_lieu', 'dq_cum_lau_say', 'm23_lau_say']), dens: 0.03 },
    E: { lv: [5, 6], trees: ok(['dq_bui_tre', 'dq_bui_tre', 'kt2_bui_truc']), dens: 0.07 },
    F: { lv: [6, 7], trees: ok(['m20_moc_huong', 'kt2_cay_moc_lan', 'm22_bach_qua', 'dq_cay_da']), dens: 0.05 },
    G: { lv: [7, 8], trees: ok(['dq_bui_tre', 'm20_khom_truc', 'dq_cay_da']), dens: 0.07 },
    H: { lv: [8, 9], trees: ok(['m22_bach_qua', 'm22_khom_truc', 'kt2_cay_moc_lan', 'm20_moc_huong']), dens: 0.05 },
  };
  // đồi chè: nương 9×5 ô, chè trồng theo luống ngang cách luống, bờ đất 1 ô; bãi quái ở ngã tư giữa các nương
  const TEA = ok(['m20_hang_che'])[0], groups = [];
  if (TEA) for (let by = 4; by < N - 9; by += 18) for (let bx = 4; bx < N - 9; bx += 34) {
    for (let py = 0; py < 2; py++) for (let px = 0; px < 3; px++) { const x = bx + px * 10, y = by + py * 6; let inside = true;
      for (let j = y - 1; j <= y + 5 && inside; j++) for (let i = x - 1; i <= x + 9; i++) { const bund = j === y - 1 || j === y + 5 || i === x - 1 || i === x + 9; if (at(i, j) !== 'A' || (bund ? p.occ[j][i] === 1 : p.occ[j][i] !== 0)) { inside = false; break; } }
      if (!inside) continue;
      for (let j = y; j < y + 5; j += 2) for (let i = x; i < x + 9; i++) p.put(TEA, i, j, false);
      for (let j = y + 1; j < y + 5; j += 2) for (let i = x; i < x + 9; i++) p.occ[j][i] = 2;
      for (let i = x - 1; i <= x + 9; i++) for (const j of [y - 1, y + 5]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; }
      for (let j = y - 1; j <= y + 5; j++) for (const i of [x - 1, x + 9]) { p.ground[j][i] = M.dirt; p.occ[j][i] = 2; } }
    const gx = bx + 31, gy = by + 15; if (!P.near(gx, gy, 3, c => c !== 'A')) { for (let j = gy - 3; j <= gy + 3; j++) for (let i = gx - 3; i <= gx + 3; i++) if (p.occ[j][i] === 0) p.occ[j][i] = 2; groups.push({ x: gx, y: gy, z: 'A' }); }
  }
  K.lattice(p, P, ZONE, groups, { skip: ['A'], extra: [[20, 12, 270, 70, 14]] });
  K.plant(p, P, ZONE, { buf: ok(['dq_bui_tre', 'kt2_bui_truc', 'm20_khom_truc', 'dq_cay_da', 'kt2_cay_moc_lan']), town: ok(['kt2_cay_lieu', 'm21_cay_dau_qua', 'kt2_cay_moc_lan']), townDens: 0.02, avoid: br });
  K.edge(p);
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(3, 146, 'thanhthanh', back('thanhthanh').toX ?? 8, back('thanhthanh').toY ?? 6);
  p.portal(120, N - 4, 'duongchau', back('duongchau').toX ?? 39, back('duongchau').toY ?? 6);
  p.portal(N - 4, 146, 'son_mon_nga_mi', back('son_mon_nga_mi').toX ?? 305, back('son_mon_nga_mi').toY ?? 133);
  p.spawn = { x: 126, y: 152 };
  const m = p.finish({ safe: false, town: true, safeZone: SAFE, monsterSpawns: K.spawns(groups, ZONE, SAFE, rs), spawn: p.spawn, wildRing: 74, plan: 'thanh-khe-20261214', layout: 'pho-suoi',
    zones: K.zones(P, ZONE, ZN), plaza: PQ, market: { x0: ST.x0, x1: ST.x1, y0: SAFE.y0 + 3, y1: SAFE.y1 - 3 } });
  K.retarget(m, { duongchau: [120, N - 9], thanhthanh: [8, 146], son_mon_nga_mi: [N - 9, 146] });
})();
